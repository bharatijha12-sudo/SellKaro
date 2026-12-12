// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title SellKaroAccess
 * @notice Shared role-based access control, emergency pause, and key-derivation helpers
 *         for SellKaro registries. Enforces separation between governance owner,
 *         backend operator relayers, and human trust reviewers.
 */
abstract contract SellKaroAccess {
    address public owner;
    bool public paused;

    mapping(address => bool) private _operators;
    mapping(address => bool) private _reviewers;

    error ZeroAddress();
    error NotOwner(address caller);
    error NotOperator(address caller);
    error NotReviewer(address caller);
    error ContractPaused();
    error EmptyString();
    error ZeroHash();

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event OperatorUpdated(address indexed account, bool allowed);
    event ReviewerUpdated(address indexed account, bool allowed);
    event PausedStateChanged(bool paused);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner(msg.sender);
        _;
    }

    modifier onlyOperator() {
        if (!_operators[msg.sender]) revert NotOperator(msg.sender);
        _;
    }

    modifier onlyReviewer() {
        if (!_reviewers[msg.sender]) revert NotReviewer(msg.sender);
        _;
    }

    modifier whenNotPaused() {
        if (paused) revert ContractPaused();
        _;
    }

    constructor(address initialOwner) {
        if (initialOwner == address(0)) revert ZeroAddress();
        owner = initialOwner;
        emit OwnershipTransferred(address(0), initialOwner);
    }

    /// @notice Grants or revokes backend operator permission.
    function setOperator(address account, bool allowed) external onlyOwner {
        if (account == address(0)) revert ZeroAddress();
        _operators[account] = allowed;
        emit OperatorUpdated(account, allowed);
    }

    /// @notice Grants or revokes human reviewer permission.
    function setReviewer(address account, bool allowed) external onlyOwner {
        if (account == address(0)) revert ZeroAddress();
        _reviewers[account] = allowed;
        emit ReviewerUpdated(account, allowed);
    }

    /// @notice Pauses or unpauses state-mutating registry functions in emergencies.
    function setPaused(bool paused_) external onlyOwner {
        paused = paused_;
        emit PausedStateChanged(paused_);
    }

    /// @notice Transfers contract ownership to a new governance address.
    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        address previous = owner;
        owner = newOwner;
        emit OwnershipTransferred(previous, newOwner);
    }

    function isOperator(address account) external view returns (bool) {
        return _operators[account];
    }

    function isReviewer(address account) external view returns (bool) {
        return _reviewers[account];
    }

    function _keyOf(string memory id) internal pure returns (bytes32) {
        if (bytes(id).length == 0) revert EmptyString();
        return keccak256(bytes(id));
    }

    function _requireNonZeroHash(bytes32 value) internal pure {
        if (value == bytes32(0)) revert ZeroHash();
    }
}
