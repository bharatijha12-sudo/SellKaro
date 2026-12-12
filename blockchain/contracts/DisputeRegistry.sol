// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./SellKaroAccess.sol";

interface ITransactionRegistry {
    function orderExists(string calldata orderId) external view returns (bool);
    function markOrderDisputed(string calldata orderId) external;
}

/**
 * @title DisputeRegistry
 * @notice Anchors dispute evidence commitments and records human-reviewed arbitration
 *         outcomes. AI and smart contracts never auto-decide disputes.
 */
contract DisputeRegistry is SellKaroAccess {
    enum DisputeStatus {
        Open,
        UnderHumanReview,
        ResolvedRefundRecommended,
        ResolvedListingUpheld
    }

    struct DisputeRecord {
        string disputeId;
        string orderId;
        string reportId;
        bytes32 openedByHash;
        bytes32 disputeHash;
        bytes32[] evidenceHashes;
        DisputeStatus status;
        bytes32 resolutionNoteHash;
        address resolvedBy;
        uint64 openedAt;
        uint64 resolvedAt;
        bool exists;
    }

    ITransactionRegistry public immutable transactionRegistry;
    mapping(bytes32 => DisputeRecord) private _disputes;

    error DisputeAlreadyExists(string disputeId);
    error DisputeNotFound(string disputeId);
    error OrderNotFound(string orderId);
    error InvalidDisputeStatus(DisputeStatus current);
    error InvalidResolutionStatus(DisputeStatus provided);

    event DisputeOpened(
        bytes32 indexed disputeKey,
        string disputeId,
        string orderId,
        string reportId,
        bytes32 disputeHash,
        uint64 openedAt
    );

    event DisputeStatusChanged(
        bytes32 indexed disputeKey,
        string disputeId,
        DisputeStatus oldStatus,
        DisputeStatus newStatus,
        address indexed actor
    );

    event DisputeEvidenceAppended(
        bytes32 indexed disputeKey,
        string disputeId,
        bytes32 evidenceHash,
        uint64 timestamp
    );

    event DisputeResolved(
        bytes32 indexed disputeKey,
        string disputeId,
        DisputeStatus resolutionStatus,
        bytes32 resolutionNoteHash,
        address indexed reviewer,
        uint64 resolvedAt
    );

    constructor(
        address initialOwner,
        address transactionRegistryAddress
    ) SellKaroAccess(initialOwner) {
        if (transactionRegistryAddress == address(0)) revert ZeroAddress();
        transactionRegistry = ITransactionRegistry(transactionRegistryAddress);
    }

    /**
     * @notice Opens a dispute linked to an existing TransactionRegistry order and marks
     *         that order as Disputed.
     */
    function openDispute(
        string calldata disputeId,
        string calldata orderId,
        string calldata reportId,
        bytes32 openedByHash,
        bytes32 disputeHash
    ) external onlyOperator whenNotPaused {
        bytes32 key = _keyOf(disputeId);
        _keyOf(orderId);
        _requireNonZeroHash(openedByHash);
        _requireNonZeroHash(disputeHash);

        if (_disputes[key].exists) revert DisputeAlreadyExists(disputeId);
        if (!transactionRegistry.orderExists(orderId)) revert OrderNotFound(orderId);

        transactionRegistry.markOrderDisputed(orderId);

        uint64 nowTs = uint64(block.timestamp);
        DisputeRecord storage rec = _disputes[key];
        rec.disputeId = disputeId;
        rec.orderId = orderId;
        rec.reportId = reportId;
        rec.openedByHash = openedByHash;
        rec.disputeHash = disputeHash;
        rec.status = DisputeStatus.Open;
        rec.openedAt = nowTs;
        rec.exists = true;

        emit DisputeOpened(key, disputeId, orderId, reportId, disputeHash, nowTs);
    }

    /**
     * @notice Human reviewer claims an open dispute for active investigation.
     */
    function markUnderReview(string calldata disputeId) external onlyReviewer whenNotPaused {
        bytes32 key = _keyOf(disputeId);
        DisputeRecord storage rec = _disputes[key];
        if (!rec.exists) revert DisputeNotFound(disputeId);
        if (rec.status != DisputeStatus.Open) revert InvalidDisputeStatus(rec.status);

        rec.status = DisputeStatus.UnderHumanReview;
        emit DisputeStatusChanged(
            key,
            disputeId,
            DisputeStatus.Open,
            DisputeStatus.UnderHumanReview,
            msg.sender
        );
    }

    /**
     * @notice Appends an additional off-chain evidence hash prior to final resolution.
     */
    function appendEvidenceHash(
        string calldata disputeId,
        bytes32 evidenceHash
    ) external onlyOperator whenNotPaused {
        bytes32 key = _keyOf(disputeId);
        _requireNonZeroHash(evidenceHash);
        DisputeRecord storage rec = _disputes[key];
        if (!rec.exists) revert DisputeNotFound(disputeId);
        if (rec.status != DisputeStatus.Open && rec.status != DisputeStatus.UnderHumanReview) {
            revert InvalidDisputeStatus(rec.status);
        }

        rec.evidenceHashes.push(evidenceHash);
        emit DisputeEvidenceAppended(key, disputeId, evidenceHash, uint64(block.timestamp));
    }

    /**
     * @notice Human reviewer records the final dispute resolution and rationale hash.
     */
    function resolveDispute(
        string calldata disputeId,
        DisputeStatus resolutionStatus,
        bytes32 resolutionNoteHash
    ) external onlyReviewer whenNotPaused {
        bytes32 key = _keyOf(disputeId);
        _requireNonZeroHash(resolutionNoteHash);
        DisputeRecord storage rec = _disputes[key];
        if (!rec.exists) revert DisputeNotFound(disputeId);
        if (rec.status != DisputeStatus.Open && rec.status != DisputeStatus.UnderHumanReview) {
            revert InvalidDisputeStatus(rec.status);
        }
        if (
            resolutionStatus != DisputeStatus.ResolvedRefundRecommended &&
            resolutionStatus != DisputeStatus.ResolvedListingUpheld
        ) {
            revert InvalidResolutionStatus(resolutionStatus);
        }

        uint64 nowTs = uint64(block.timestamp);
        rec.status = resolutionStatus;
        rec.resolutionNoteHash = resolutionNoteHash;
        rec.resolvedBy = msg.sender;
        rec.resolvedAt = nowTs;

        emit DisputeResolved(
            key,
            disputeId,
            resolutionStatus,
            resolutionNoteHash,
            msg.sender,
            nowTs
        );
    }

    function getDispute(string calldata disputeId) external view returns (DisputeRecord memory) {
        bytes32 key = _keyOf(disputeId);
        return _disputes[key];
    }
}
