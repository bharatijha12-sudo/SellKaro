// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./SellKaroAccess.sol";

interface IIdentityRegistry {
    function isCredentialActive(string calldata credentialId) external view returns (bool);
}

/**
 * @title ProductRegistry
 * @notice Anchors SHA-256 / Keccak-256 hashes of SellKaro Condition Reports on-chain,
 *         enforces active seller credentials via IdentityRegistry, and tracks report
 *         versioning (superseding) and human reviewer approvals/revocations.
 */
contract ProductRegistry is SellKaroAccess {
    enum ReportStatus {
        Active,
        HumanReview,
        Superseded,
        Revoked
    }

    struct ReportRecord {
        string reportId;
        string listingId;
        string sellerCredentialId;
        string version;
        bytes32 reportHash;
        ReportStatus status;
        uint64 anchoredAt;
        string supersededBy;
        bool exists;
    }

    IIdentityRegistry public immutable identityRegistry;
    mapping(bytes32 => ReportRecord) private _reports;

    error SellerCredentialNotActive(string sellerCredentialId);
    error ReportAlreadyExists(string reportId);
    error ReportNotFound(string reportId);
    error InvalidReportStatus(ReportStatus current, ReportStatus expected);
    error ReportCannotBeSuperseded(string reportId, ReportStatus current);
    error ReportAlreadyRevoked(string reportId);

    event ReportRegistered(
        bytes32 indexed reportKey,
        string reportId,
        string listingId,
        string sellerCredentialId,
        string version,
        bytes32 reportHash,
        ReportStatus status,
        uint64 anchoredAt
    );

    event ReportStatusChanged(
        bytes32 indexed reportKey,
        string reportId,
        ReportStatus oldStatus,
        ReportStatus newStatus,
        address indexed actor,
        string reasonCode
    );

    event ReportSuperseded(
        bytes32 indexed oldReportKey,
        bytes32 indexed newReportKey,
        string oldReportId,
        string newReportId
    );

    constructor(address initialOwner, address identityRegistryAddress) SellKaroAccess(initialOwner) {
        if (identityRegistryAddress == address(0)) revert ZeroAddress();
        identityRegistry = IIdentityRegistry(identityRegistryAddress);
    }

    /**
     * @notice Anchors a new condition report hash after confirming the seller credential is Active.
     */
    function registerReport(
        string calldata reportId,
        string calldata listingId,
        string calldata sellerCredentialId,
        string calldata version,
        bytes32 reportHash,
        bool requiresHumanReview
    ) external onlyOperator whenNotPaused {
        bytes32 reportKey = _keyOf(reportId);
        _keyOf(listingId);
        _keyOf(sellerCredentialId);
        _keyOf(version);
        _requireNonZeroHash(reportHash);

        if (_reports[reportKey].exists) revert ReportAlreadyExists(reportId);
        if (!identityRegistry.isCredentialActive(sellerCredentialId)) {
            revert SellerCredentialNotActive(sellerCredentialId);
        }

        ReportStatus status = requiresHumanReview ? ReportStatus.HumanReview : ReportStatus.Active;
        uint64 nowTs = uint64(block.timestamp);

        _reports[reportKey] = ReportRecord({
            reportId: reportId,
            listingId: listingId,
            sellerCredentialId: sellerCredentialId,
            version: version,
            reportHash: reportHash,
            status: status,
            anchoredAt: nowTs,
            supersededBy: "",
            exists: true
        });

        emit ReportRegistered(
            reportKey,
            reportId,
            listingId,
            sellerCredentialId,
            version,
            reportHash,
            status,
            nowTs
        );
    }

    /**
     * @notice Human reviewer approves an uncertain AI-flagged report (HumanReview -> Active).
     */
    function approveHumanReview(string calldata reportId) external onlyReviewer whenNotPaused {
        bytes32 reportKey = _keyOf(reportId);
        ReportRecord storage rec = _reports[reportKey];
        if (!rec.exists) revert ReportNotFound(reportId);
        if (rec.status != ReportStatus.HumanReview) {
            revert InvalidReportStatus(rec.status, ReportStatus.HumanReview);
        }

        rec.status = ReportStatus.Active;
        emit ReportStatusChanged(
            reportKey,
            reportId,
            ReportStatus.HumanReview,
            ReportStatus.Active,
            msg.sender,
            "HUMAN_REVIEW_APPROVED"
        );
    }

    /**
     * @notice Creates a new report version and marks the prior report as Superseded.
     *         Requires the seller's credential to remain Active in IdentityRegistry.
     */
    function supersedeReport(
        string calldata oldReportId,
        string calldata newReportId,
        string calldata newVersion,
        bytes32 newReportHash,
        bool requiresHumanReview
    ) external onlyOperator whenNotPaused {
        bytes32 oldKey = _keyOf(oldReportId);
        bytes32 newKey = _keyOf(newReportId);
        _keyOf(newVersion);
        _requireNonZeroHash(newReportHash);

        ReportRecord storage oldRec = _reports[oldKey];
        if (!oldRec.exists) revert ReportNotFound(oldReportId);
        if (oldRec.status != ReportStatus.Active && oldRec.status != ReportStatus.HumanReview) {
            revert ReportCannotBeSuperseded(oldReportId, oldRec.status);
        }
        if (_reports[newKey].exists) revert ReportAlreadyExists(newReportId);

        if (!identityRegistry.isCredentialActive(oldRec.sellerCredentialId)) {
            revert SellerCredentialNotActive(oldRec.sellerCredentialId);
        }

        _markSuperseded(oldKey, oldRec, oldReportId, newReportId);

        ReportStatus newStatus = requiresHumanReview ? ReportStatus.HumanReview : ReportStatus.Active;
        uint64 nowTs = uint64(block.timestamp);

        _reports[newKey] = ReportRecord({
            reportId: newReportId,
            listingId: oldRec.listingId,
            sellerCredentialId: oldRec.sellerCredentialId,
            version: newVersion,
            reportHash: newReportHash,
            status: newStatus,
            anchoredAt: nowTs,
            supersededBy: "",
            exists: true
        });

        emit ReportRegistered(
            newKey,
            newReportId,
            oldRec.listingId,
            oldRec.sellerCredentialId,
            newVersion,
            newReportHash,
            newStatus,
            nowTs
        );
        emit ReportSuperseded(oldKey, newKey, oldReportId, newReportId);
    }

    function _markSuperseded(
        bytes32 oldKey,
        ReportRecord storage oldRec,
        string calldata oldReportId,
        string calldata newReportId
    ) private {
        ReportStatus previousStatus = oldRec.status;
        oldRec.status = ReportStatus.Superseded;
        oldRec.supersededBy = newReportId;

        emit ReportStatusChanged(
            oldKey,
            oldReportId,
            previousStatus,
            ReportStatus.Superseded,
            msg.sender,
            "SUPERSEDED"
        );
    }

    /**
     * @notice Human reviewer revokes a report (e.g., tampered payload or policy violation).
     */
    function revokeReport(
        string calldata reportId,
        string calldata reasonCode
    ) external onlyReviewer whenNotPaused {
        bytes32 reportKey = _keyOf(reportId);
        ReportRecord storage rec = _reports[reportKey];
        if (!rec.exists) revert ReportNotFound(reportId);
        if (rec.status == ReportStatus.Revoked) revert ReportAlreadyRevoked(reportId);

        ReportStatus oldStatus = rec.status;
        rec.status = ReportStatus.Revoked;

        emit ReportStatusChanged(
            reportKey,
            reportId,
            oldStatus,
            ReportStatus.Revoked,
            msg.sender,
            reasonCode
        );
    }

    function getReport(string calldata reportId) external view returns (ReportRecord memory) {
        bytes32 reportKey = _keyOf(reportId);
        return _reports[reportKey];
    }

    /**
     * @notice Compares a retrieved off-chain payload hash against the registered on-chain hash.
     */
    function verifyReportHash(
        string calldata reportId,
        bytes32 candidateHash
    )
        external
        view
        returns (
            bool hashMatches,
            bool exists,
            ReportStatus status,
            uint64 anchoredAt,
            bytes32 registeredHash
        )
    {
        bytes32 reportKey = _keyOf(reportId);
        ReportRecord storage rec = _reports[reportKey];
        exists = rec.exists;
        status = rec.status;
        anchoredAt = rec.anchoredAt;
        registeredHash = rec.reportHash;
        hashMatches = rec.exists && candidateHash != bytes32(0) && rec.reportHash == candidateHash;
    }
}
