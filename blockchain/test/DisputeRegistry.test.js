const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("DisputeRegistry", function () {
  const BUYER_HASH = ethers.keccak256(ethers.toUtf8Bytes("usr-buyer-01"));
  const SELLER_HASH = ethers.keccak256(ethers.toUtf8Bytes("usr-seller-01"));
  const DISPUTE_HASH = ethers.sha256(ethers.toUtf8Bytes("dispute-SK-DSP-301-payload"));
  const EXTRA_EVIDENCE = ethers.sha256(ethers.toUtf8Bytes("unboxing-frame-02.jpg"));
  const RESOLUTION_HASH = ethers.sha256(ethers.toUtf8Bytes("reviewer-note-refund-recommended"));

  async function deployDisputeFixture() {
    const [owner, operator, reviewer, stranger] = await ethers.getSigners();

    const TransactionRegistry = await ethers.getContractFactory("TransactionRegistry");
    const txRegistry = await TransactionRegistry.deploy(owner.address);

    const DisputeRegistry = await ethers.getContractFactory("DisputeRegistry");
    const disputeRegistry = await DisputeRegistry.deploy(owner.address, txRegistry.target);

    await txRegistry.connect(owner).setOperator(operator.address, true);
    await txRegistry.connect(owner).setDisputeRegistry(disputeRegistry.target);

    await disputeRegistry.connect(owner).setOperator(operator.address, true);
    await disputeRegistry.connect(owner).setReviewer(reviewer.address, true);

    await txRegistry
      .connect(operator)
      .createOrder("SK-ORD-4388", 0, "SK-P-1055", "SK-R-9055", BUYER_HASH, SELLER_HASH, 48 * 3600);

    return { txRegistry, disputeRegistry, owner, operator, reviewer, stranger };
  }

  it("opens a dispute, marks the linked order as Disputed, appends evidence, and resolves via human reviewer", async function () {
    const { txRegistry, disputeRegistry, operator, reviewer } = await loadFixture(deployDisputeFixture);

    await expect(
      disputeRegistry
        .connect(operator)
        .openDispute("SK-DSP-301", "SK-ORD-4388", "SK-R-9055", BUYER_HASH, DISPUTE_HASH)
    ).to.emit(disputeRegistry, "DisputeOpened");

    const order = await txRegistry.getOrder("SK-ORD-4388");
    expect(order.status).to.equal(5); // Disputed

    await expect(disputeRegistry.connect(reviewer).markUnderReview("SK-DSP-301"))
      .to.emit(disputeRegistry, "DisputeStatusChanged");

    await expect(disputeRegistry.connect(operator).appendEvidenceHash("SK-DSP-301", EXTRA_EVIDENCE))
      .to.emit(disputeRegistry, "DisputeEvidenceAppended");

    await expect(
      disputeRegistry.connect(reviewer).resolveDispute("SK-DSP-301", 2, RESOLUTION_HASH)
    )
      .to.emit(disputeRegistry, "DisputeResolved");

    const rec = await disputeRegistry.getDispute("SK-DSP-301");
    expect(rec.status).to.equal(2); // ResolvedRefundRecommended
    expect(rec.evidenceHashes).to.deep.equal([EXTRA_EVIDENCE]);
    expect(rec.resolvedBy).to.equal(reviewer.address);
    expect(rec.resolutionNoteHash).to.equal(RESOLUTION_HASH);
  });

  it("rejects disputes for unknown orders, duplicate dispute IDs, unauthorized roles, and post-resolution edits", async function () {
    const { disputeRegistry, operator, reviewer, stranger } = await loadFixture(deployDisputeFixture);

    await expect(
      disputeRegistry
        .connect(stranger)
        .openDispute("SK-DSP-301", "SK-ORD-4388", "SK-R-9055", BUYER_HASH, DISPUTE_HASH)
    ).to.be.revertedWithCustomError(disputeRegistry, "NotOperator");

    await expect(
      disputeRegistry
        .connect(operator)
        .openDispute("SK-DSP-404", "SK-ORD-MISSING", "", BUYER_HASH, DISPUTE_HASH)
    ).to.be.revertedWithCustomError(disputeRegistry, "OrderNotFound");

    await disputeRegistry
      .connect(operator)
      .openDispute("SK-DSP-301", "SK-ORD-4388", "SK-R-9055", BUYER_HASH, DISPUTE_HASH);

    await expect(
      disputeRegistry
        .connect(operator)
        .openDispute("SK-DSP-301", "SK-ORD-4388", "SK-R-9055", BUYER_HASH, DISPUTE_HASH)
    ).to.be.revertedWithCustomError(disputeRegistry, "DisputeAlreadyExists");

    // Operator cannot resolve disputes
    await expect(
      disputeRegistry.connect(operator).resolveDispute("SK-DSP-301", 2, RESOLUTION_HASH)
    ).to.be.revertedWithCustomError(disputeRegistry, "NotReviewer");

    // Reviewer cannot pass Open/UnderHumanReview as resolution status
    await expect(
      disputeRegistry.connect(reviewer).resolveDispute("SK-DSP-301", 1, RESOLUTION_HASH)
    ).to.be.revertedWithCustomError(disputeRegistry, "InvalidResolutionStatus");

    // Resolve properly
    await disputeRegistry.connect(reviewer).resolveDispute("SK-DSP-301", 3, RESOLUTION_HASH);

    // Cannot append evidence, re-review, or re-resolve after resolution
    await expect(disputeRegistry.connect(operator).appendEvidenceHash("SK-DSP-301", EXTRA_EVIDENCE))
      .to.be.revertedWithCustomError(disputeRegistry, "InvalidDisputeStatus");

    await expect(disputeRegistry.connect(reviewer).markUnderReview("SK-DSP-301"))
      .to.be.revertedWithCustomError(disputeRegistry, "InvalidDisputeStatus");

    await expect(disputeRegistry.connect(reviewer).resolveDispute("SK-DSP-301", 2, RESOLUTION_HASH))
      .to.be.revertedWithCustomError(disputeRegistry, "InvalidDisputeStatus");
  });
});
