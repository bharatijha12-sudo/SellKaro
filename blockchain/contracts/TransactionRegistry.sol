// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./SellKaroAccess.sol";

/**
 * @title TransactionRegistry
 * @notice Records tamper-evident order and service milestone state transitions
 *         without holding fiat/INR funds or storing raw PII on-chain.
 */
contract TransactionRegistry is SellKaroAccess {
    enum OrderKind {
        Product,
        Service
    }

    enum OrderStatus {
        Placed,
        SellerConfirmed,
        InProgress,
        DeliveredOrSubmitted,
        Completed,
        Disputed
    }

    struct OrderRecord {
        string orderId;
        OrderKind kind;
        string listingId;
        string reportId;
        bytes32 buyerIdHash;
        bytes32 sellerIdHash;
        OrderStatus status;
        uint64 createdAt;
        uint64 inspectionWindowEndsAt;
        bytes32 handoverCommitment;
        uint16 milestoneCount;
        bool exists;
    }

    address public disputeRegistry;
    mapping(bytes32 => OrderRecord) private _orders;

    error OrderAlreadyExists(string orderId);
    error OrderNotFound(string orderId);
    error InvalidOrderState(OrderStatus current);
    error NotAuthorizedDisputeCaller(address caller);
    error OrderAlreadyDisputed(string orderId);

    event DisputeRegistryUpdated(address indexed disputeRegistry);

    event OrderCreated(
        bytes32 indexed orderKey,
        string orderId,
        OrderKind kind,
        string listingId,
        string reportId,
        uint64 createdAt,
        uint64 inspectionWindowEndsAt
    );

    event OrderMilestoneRecorded(
        bytes32 indexed orderKey,
        string orderId,
        string indexed milestoneType,
        OrderStatus newStatus,
        bytes32 commitmentHash,
        uint64 timestamp
    );

    constructor(address initialOwner) SellKaroAccess(initialOwner) {}

    /**
     * @notice Authorizes the DisputeRegistry contract to mark orders as Disputed.
     */
    function setDisputeRegistry(address disputeRegistryAddress) external onlyOwner {
        if (disputeRegistryAddress == address(0)) revert ZeroAddress();
        disputeRegistry = disputeRegistryAddress;
        emit DisputeRegistryUpdated(disputeRegistryAddress);
    }

    /**
     * @notice Anchors a new product order or service milestone engagement.
     */
    function createOrder(
        string calldata orderId,
        OrderKind kind,
        string calldata listingId,
        string calldata reportId,
        bytes32 buyerIdHash,
        bytes32 sellerIdHash,
        uint64 inspectionWindowSeconds
    ) external onlyOperator whenNotPaused {
        bytes32 key = _keyOf(orderId);
        _keyOf(listingId);
        _requireNonZeroHash(buyerIdHash);
        _requireNonZeroHash(sellerIdHash);

        if (_orders[key].exists) revert OrderAlreadyExists(orderId);

        uint64 nowTs = uint64(block.timestamp);
        uint64 windowEnd = inspectionWindowSeconds > 0 ? nowTs + inspectionWindowSeconds : 0;

        _orders[key] = OrderRecord({
            orderId: orderId,
            kind: kind,
            listingId: listingId,
            reportId: reportId,
            buyerIdHash: buyerIdHash,
            sellerIdHash: sellerIdHash,
            status: OrderStatus.Placed,
            createdAt: nowTs,
            inspectionWindowEndsAt: windowEnd,
            handoverCommitment: bytes32(0),
            milestoneCount: 1,
            exists: true
        });

        emit OrderCreated(key, orderId, kind, listingId, reportId, nowTs, windowEnd);
        emit OrderMilestoneRecorded(
            key,
            orderId,
            kind == OrderKind.Product ? "ORDER_CREATED" : "MILESTONE_LOCKED",
            OrderStatus.Placed,
            bytes32(0),
            nowTs
        );
    }

    function confirmSeller(string calldata orderId) external onlyOperator whenNotPaused {
        bytes32 key = _keyOf(orderId);
        OrderRecord storage rec = _orders[key];
        if (!rec.exists) revert OrderNotFound(orderId);
        if (rec.status != OrderStatus.Placed) revert InvalidOrderState(rec.status);

        rec.status = OrderStatus.SellerConfirmed;
        rec.milestoneCount += 1;

        emit OrderMilestoneRecorded(
            key,
            orderId,
            "SELLER_CONFIRMED",
            OrderStatus.SellerConfirmed,
            bytes32(0),
            uint64(block.timestamp)
        );
    }

    function markDispatchedOrInProgress(
        string calldata orderId,
        bytes32 milestoneHash
    ) external onlyOperator whenNotPaused {
        bytes32 key = _keyOf(orderId);
        _requireNonZeroHash(milestoneHash);
        OrderRecord storage rec = _orders[key];
        if (!rec.exists) revert OrderNotFound(orderId);

        bool validTransition = rec.status == OrderStatus.SellerConfirmed ||
            (rec.kind == OrderKind.Service && rec.status == OrderStatus.Placed);
        if (!validTransition) revert InvalidOrderState(rec.status);

        rec.status = OrderStatus.InProgress;
        rec.milestoneCount += 1;

        emit OrderMilestoneRecorded(
            key,
            orderId,
            rec.kind == OrderKind.Product ? "DISPATCHED" : "MILESTONE_IN_PROGRESS",
            OrderStatus.InProgress,
            milestoneHash,
            uint64(block.timestamp)
        );
    }

    function markDeliveredOrSubmitted(
        string calldata orderId,
        bytes32 proofHash,
        uint64 inspectionWindowEndsAt
    ) external onlyOperator whenNotPaused {
        bytes32 key = _keyOf(orderId);
        _requireNonZeroHash(proofHash);
        OrderRecord storage rec = _orders[key];
        if (!rec.exists) revert OrderNotFound(orderId);

        bool validTransition = rec.status == OrderStatus.InProgress ||
            (rec.kind == OrderKind.Service &&
                (rec.status == OrderStatus.Placed || rec.status == OrderStatus.SellerConfirmed));
        if (!validTransition) revert InvalidOrderState(rec.status);

        rec.status = OrderStatus.DeliveredOrSubmitted;
        rec.milestoneCount += 1;
        if (inspectionWindowEndsAt > 0) {
            rec.inspectionWindowEndsAt = inspectionWindowEndsAt;
        }

        emit OrderMilestoneRecorded(
            key,
            orderId,
            rec.kind == OrderKind.Product ? "DELIVERED" : "DELIVERABLE_SUBMITTED",
            OrderStatus.DeliveredOrSubmitted,
            proofHash,
            uint64(block.timestamp)
        );
    }

    /**
     * @notice Anchors final delivery OTP handover or service milestone sign-off commitment.
     */
    function confirmHandoverAndComplete(
        string calldata orderId,
        bytes32 handoverCommitment
    ) external onlyOperator whenNotPaused {
        bytes32 key = _keyOf(orderId);
        _requireNonZeroHash(handoverCommitment);
        OrderRecord storage rec = _orders[key];
        if (!rec.exists) revert OrderNotFound(orderId);

        if (
            rec.status != OrderStatus.InProgress &&
            rec.status != OrderStatus.DeliveredOrSubmitted
        ) {
            revert InvalidOrderState(rec.status);
        }

        rec.status = OrderStatus.Completed;
        rec.handoverCommitment = handoverCommitment;
        rec.milestoneCount += 1;

        emit OrderMilestoneRecorded(
            key,
            orderId,
            rec.kind == OrderKind.Product ? "DELIVERY_OTP_CONFIRMED" : "MILESTONE_RELEASED",
            OrderStatus.Completed,
            handoverCommitment,
            uint64(block.timestamp)
        );
    }

    /**
     * @notice Transitions an existing order into Disputed state. Callable by an authorized
     *         operator or the linked DisputeRegistry contract.
     */
    function markOrderDisputed(string calldata orderId) external whenNotPaused {
        if (!this.isOperator(msg.sender) && msg.sender != disputeRegistry) {
            revert NotAuthorizedDisputeCaller(msg.sender);
        }
        bytes32 key = _keyOf(orderId);
        OrderRecord storage rec = _orders[key];
        if (!rec.exists) revert OrderNotFound(orderId);
        if (rec.status == OrderStatus.Disputed) revert OrderAlreadyDisputed(orderId);

        rec.status = OrderStatus.Disputed;
        rec.milestoneCount += 1;

        emit OrderMilestoneRecorded(
            key,
            orderId,
            "ORDER_DISPUTED",
            OrderStatus.Disputed,
            bytes32(0),
            uint64(block.timestamp)
        );
    }

    function getOrder(string calldata orderId) external view returns (OrderRecord memory) {
        bytes32 key = _keyOf(orderId);
        return _orders[key];
    }

    function orderExists(string calldata orderId) external view returns (bool) {
        bytes32 key = _keyOf(orderId);
        return _orders[key].exists;
    }
}
