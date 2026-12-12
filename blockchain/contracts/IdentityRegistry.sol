// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./SellKaroAccess.sol";

/**
 * @title IdentityRegistry
 * @notice Stores non-PII credential commitments and verification lifecycles
 *         (Unverified, Pending, Active, Revoked) for SellKaro sellers, freelancers, and reviewers.
 */
contract IdentityRegistry is SellKaroAccess {
    enum CredentialStatus {
        Unverified,
        Pending,
        Active,
        Revoked
    }

    struct CredentialRecord {
        string credentialId;
        bytes32 commitment;
        CredentialStatus status;
        uint64 issuedAt;
        uint64 expiresAt;
        bool exists;
    }

    mapping(bytes32 => CredentialRecord) private _credentials;

    error CredentialAlreadyExists(string credentialId);
    error CredentialNotFound(string credentialId);
    error InvalidCredentialStatus(CredentialStatus current, CredentialStatus expected);
    error CredentialAlreadyRevoked(string credentialId);
    error InvalidExpiry(uint64 expiresAt);

    event CredentialRegistered(
        bytes32 indexed credentialKey,
        string credentialId,
        bytes32 commitment,
        CredentialStatus status,
        uint64 issuedAt,
        uint64 expiresAt
    );

    event CredentialStatusChanged(
        bytes32 indexed credentialKey,
        string credentialId,
        CredentialStatus oldStatus,
        CredentialStatus newStatus,
        address indexed actor,
        string reasonCode
    );

    event CredentialRenewed(
        bytes32 indexed credentialKey,
        string credentialId,
        bytes32 newCommitment,
        uint64 newExpiresAt,
        address indexed actor
    );

    constructor(address initialOwner) SellKaroAccess(initialOwner) {}

    /**
     * @notice Anchors a new off-chain identity/KYC commitment on-chain.
     * @param credentialId Human-readable credential ID (e.g. "SK-ID-2204").
     * @param commitment Non-PII SHA-256 / Keccak-256 commitment of off-chain KYC record.
     * @param expiresAt Unix timestamp when credential expires (0 = no expiration).
     * @param startActive True if pre-verified in demo/sandbox; false to queue as Pending.
     */
    function registerCredential(
        string calldata credentialId,
        bytes32 commitment,
        uint64 expiresAt,
        bool startActive
    ) external onlyOperator whenNotPaused {
        bytes32 key = _keyOf(credentialId);
        _requireNonZeroHash(commitment);
        if (_credentials[key].exists) revert CredentialAlreadyExists(credentialId);
        if (expiresAt != 0 && expiresAt <= block.timestamp) revert InvalidExpiry(expiresAt);

        CredentialStatus status = startActive ? CredentialStatus.Active : CredentialStatus.Pending;
        uint64 nowTs = uint64(block.timestamp);

        _credentials[key] = CredentialRecord({
            credentialId: credentialId,
            commitment: commitment,
            status: status,
            issuedAt: nowTs,
            expiresAt: expiresAt,
            exists: true
        });

        emit CredentialRegistered(key, credentialId, commitment, status, nowTs, expiresAt);
    }

    /**
     * @notice Human reviewer approves a Pending credential, transitioning it to Active.
     */
    function approveCredential(string calldata credentialId) external onlyReviewer whenNotPaused {
        bytes32 key = _keyOf(credentialId);
        CredentialRecord storage rec = _credentials[key];
        if (!rec.exists) revert CredentialNotFound(credentialId);
        if (rec.status != CredentialStatus.Pending) {
            revert InvalidCredentialStatus(rec.status, CredentialStatus.Pending);
        }
        if (rec.expiresAt != 0 && block.timestamp >= rec.expiresAt) {
            revert InvalidExpiry(rec.expiresAt);
        }

        rec.status = CredentialStatus.Active;
        emit CredentialStatusChanged(
            key,
            credentialId,
            CredentialStatus.Pending,
            CredentialStatus.Active,
            msg.sender,
            "APPROVED"
        );
    }

    /**
     * @notice Human reviewer revokes an existing Pending or Active credential.
     */
    function revokeCredential(
        string calldata credentialId,
        string calldata reasonCode
    ) external onlyReviewer whenNotPaused {
        bytes32 key = _keyOf(credentialId);
        CredentialRecord storage rec = _credentials[key];
        if (!rec.exists) revert CredentialNotFound(credentialId);
        if (rec.status == CredentialStatus.Revoked) revert CredentialAlreadyRevoked(credentialId);

        CredentialStatus oldStatus = rec.status;
        rec.status = CredentialStatus.Revoked;

        emit CredentialStatusChanged(
            key,
            credentialId,
            oldStatus,
            CredentialStatus.Revoked,
            msg.sender,
            reasonCode
        );
    }

    /**
     * @notice Updates commitment and expiry for a non-revoked credential.
     */
    function renewCredential(
        string calldata credentialId,
        bytes32 newCommitment,
        uint64 newExpiresAt
    ) external onlyOperator whenNotPaused {
        bytes32 key = _keyOf(credentialId);
        _requireNonZeroHash(newCommitment);
        CredentialRecord storage rec = _credentials[key];
        if (!rec.exists) revert CredentialNotFound(credentialId);
        if (rec.status == CredentialStatus.Revoked) revert CredentialAlreadyRevoked(credentialId);
        if (newExpiresAt != 0 && newExpiresAt <= block.timestamp) revert InvalidExpiry(newExpiresAt);

        rec.commitment = newCommitment;
        rec.issuedAt = uint64(block.timestamp);
        rec.expiresAt = newExpiresAt;

        emit CredentialRenewed(key, credentialId, newCommitment, newExpiresAt, msg.sender);
    }

    function getCredential(string calldata credentialId) external view returns (CredentialRecord memory) {
        bytes32 key = _keyOf(credentialId);
        return _credentials[key];
    }

    /**
     * @notice Returns true only if the credential exists, is Active, and has not expired.
     */
    function isCredentialActive(string calldata credentialId) external view returns (bool) {
        bytes32 key = _keyOf(credentialId);
        CredentialRecord storage rec = _credentials[key];
        if (!rec.exists || rec.status != CredentialStatus.Active) {
            return false;
        }
        if (rec.expiresAt != 0 && block.timestamp >= rec.expiresAt) {
            return false;
        }
        return true;
    }
}
