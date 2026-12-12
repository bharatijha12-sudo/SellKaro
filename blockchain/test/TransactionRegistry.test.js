const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("TransactionRegistry", function () {
  const BUYER_HASH = ethers.keccak256(ethers.toUtf8Bytes("usr-buyer-01"));
  const SELLER_HASH = ethers.keccak256(ethers.toUtf8Bytes("usr-seller-01"));
  const DISPATCH_HASH = ethers.sha256(ethers.toUtf8Bytes("courier-awb-560038"));
  const DELIVERABLE_HASH = ethers.sha256(ethers.toUtf8Bytes("pr-audit-scorecard"));
  const HANDOVER_HASH = ethers.keccak256(ethers.toUtf8Bytes("SK-ORD-4401:4829:salt"));

  async function deployTransactionFixture() {
    const [owner, operator, reviewer, stranger] = await ethers.getSigners();
    const TransactionRegistry = await ethers.getContractFactory("TransactionRegistry");
    const txRegistry = await TransactionRegistry.deploy(owner.address);

    await txRegistry.connect(owner).setOperator(operator.address, true);
    await txRegistry.connect(owner).setReviewer(reviewer.address, true);

    return { txRegistry, owner, operator, reviewer, stranger };
  }

  it("tracks full physical product order lifecycle through delivery OTP handover", async function () {
    const { txRegistry, operator } = await loadFixture(deployTransactionFixture);

    await expect(
      txRegistry
        .connect(operator)
        .createOrder("SK-ORD-4401", 0, "SK-P-1042", "SK-R-9042", BUYER_HASH, SELLER_HASH, 48 * 3600)
    )
      .to.emit(txRegistry, "OrderCreated")
      .and.to.emit(txRegistry, "OrderMilestoneRecorded");

    await expect(txRegistry.connect(operator).confirmSeller("SK-ORD-4401"))
      .to.emit(txRegistry, "OrderMilestoneRecorded");

    await expect(txRegistry.connect(operator).markDispatchedOrInProgress("SK-ORD-4401", DISPATCH_HASH))
      .to.emit(txRegistry, "OrderMilestoneRecorded");

    await expect(txRegistry.connect(operator).confirmHandoverAndComplete("SK-ORD-4401", HANDOVER_HASH))
      .to.emit(txRegistry, "OrderMilestoneRecorded");

    const order = await txRegistry.getOrder("SK-ORD-4401");
    expect(order.status).to.equal(4); // Completed
    expect(order.milestoneCount).to.equal(4);
    expect(order.handoverCommitment).to.equal(HANDOVER_HASH);
  });

  it("tracks online service milestone lifecycle without requiring a condition report", async function () {
    const { txRegistry, operator } = await loadFixture(deployTransactionFixture);

    await txRegistry
      .connect(operator)
      .createOrder("SK-ORD-4410", 1, "SK-S-2011", "", BUYER_HASH, SELLER_HASH, 48 * 3600);

    await txRegistry.connect(operator).markDeliveredOrSubmitted("SK-ORD-4410", DELIVERABLE_HASH, 0);
    await txRegistry.connect(operator).confirmHandoverAndComplete("SK-ORD-4410", HANDOVER_HASH);

    const order = await txRegistry.getOrder("SK-ORD-4410");
    expect(order.kind).to.equal(1); // Service
    expect(order.status).to.equal(4); // Completed
  });

  it("rejects unauthorized callers, duplicate orders, and invalid state transitions", async function () {
    const { txRegistry, operator, stranger } = await loadFixture(deployTransactionFixture);

    await expect(
      txRegistry
        .connect(stranger)
        .createOrder("SK-ORD-4401", 0, "SK-P-1042", "SK-R-9042", BUYER_HASH, SELLER_HASH, 3600)
    ).to.be.revertedWithCustomError(txRegistry, "NotOperator");

    await txRegistry
      .connect(operator)
      .createOrder("SK-ORD-4401", 0, "SK-P-1042", "SK-R-9042", BUYER_HASH, SELLER_HASH, 3600);

    await expect(
      txRegistry
        .connect(operator)
        .createOrder("SK-ORD-4401", 0, "SK-P-1042", "SK-R-9042", BUYER_HASH, SELLER_HASH, 3600)
    ).to.be.revertedWithCustomError(txRegistry, "OrderAlreadyExists");

    // Product order cannot skip SellerConfirmed -> InProgress or Completed
    await expect(txRegistry.connect(operator).markDispatchedOrInProgress("SK-ORD-4401", DISPATCH_HASH))
      .to.be.revertedWithCustomError(txRegistry, "InvalidOrderState")
      .withArgs(0);

    await expect(txRegistry.connect(operator).confirmHandoverAndComplete("SK-ORD-4401", HANDOVER_HASH))
      .to.be.revertedWithCustomError(txRegistry, "InvalidOrderState")
      .withArgs(0);

    // Stranger cannot mark order disputed
    await expect(txRegistry.connect(stranger).markOrderDisputed("SK-ORD-4401"))
      .to.be.revertedWithCustomError(txRegistry, "NotAuthorizedDisputeCaller");

    // Once disputed, cannot transition further
    await txRegistry.connect(operator).markOrderDisputed("SK-ORD-4401");
    await expect(txRegistry.connect(operator).confirmSeller("SK-ORD-4401"))
      .to.be.revertedWithCustomError(txRegistry, "InvalidOrderState")
      .withArgs(5);
  });
});
