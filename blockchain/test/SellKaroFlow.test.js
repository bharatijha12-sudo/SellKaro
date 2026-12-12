const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time, loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { deployAndConfigureSellKaro } = require("../scripts/deploy-helpers");

describe("SellKaro End-to-End Integration Flow", function () {
  async function deployFullSystemFixture() {
    const [owner, operator, reviewer, buyer, seller] = await ethers.getSigners();
    const deployed = await deployAndConfigureSellKaro({
      ownerSigner: owner,
      operatorAddress: operator.address,
      reviewerAddress: reviewer.address,
    });

    return { ...deployed, owner, operator, reviewer, buyer, seller };
  }

  it("executes the full SellKaro trust workflow across all four registries", async function () {
    const {
      identityRegistry,
      productRegistry,
      transactionRegistry,
      disputeRegistry,
      operator,
      reviewer,
    } = await loadFixture(deployFullSystemFixture);

    const expiry = (await time.latest()) + 365 * 24 * 60 * 60;
    const sellerCommitment = ethers.keccak256(ethers.toUtf8Bytes("kyc:SK-ID-2891:kabir"));
    const buyerIdHash = ethers.keccak256(ethers.toUtf8Bytes("usr-buyer-01"));
    const sellerIdHash = ethers.keccak256(ethers.toUtf8Bytes("usr-seller-02"));

    // 1. Register seller credential as Pending, then Reviewer approves it
    await identityRegistry
      .connect(operator)
      .registerCredential("SK-ID-2891", sellerCommitment, expiry, false);
    expect(await identityRegistry.isCredentialActive("SK-ID-2891")).to.equal(false);

    await identityRegistry.connect(reviewer).approveCredential("SK-ID-2891");
    expect(await identityRegistry.isCredentialActive("SK-ID-2891")).to.equal(true);

    // 2. Anchor AI-flagged condition report (HumanReview), then Reviewer approves it
    const reportHashV1 = ethers.sha256(ethers.toUtf8Bytes('{"reportId":"SK-R-9055","version":"v1.0"}'));
    await productRegistry
      .connect(operator)
      .registerReport("SK-R-9055", "SK-P-1055", "SK-ID-2891", "v1.0", reportHashV1, true);

    await productRegistry.connect(reviewer).approveHumanReview("SK-R-9055");

    // 3. Supersede report with v2.0 and verify public hash verification matches v2.0
    const reportHashV2 = ethers.sha256(ethers.toUtf8Bytes('{"reportId":"SK-R-9055-V2","version":"v2.0"}'));
    await productRegistry
      .connect(operator)
      .supersedeReport("SK-R-9055", "SK-R-9055-V2", "v2.0", reportHashV2, false);

    const verifyOld = await productRegistry.verifyReportHash("SK-R-9055", reportHashV1);
    expect(verifyOld.status).to.equal(2); // Superseded

    const verifyNew = await productRegistry.verifyReportHash("SK-R-9055-V2", reportHashV2);
    expect(verifyNew.hashMatches).to.equal(true);
    expect(verifyNew.status).to.equal(0); // Active

    // 4. Create product order and progress through delivery OTP handover
    await transactionRegistry
      .connect(operator)
      .createOrder("SK-ORD-4388", 0, "SK-P-1055", "SK-R-9055-V2", buyerIdHash, sellerIdHash, 48 * 3600);
    await transactionRegistry.connect(operator).confirmSeller("SK-ORD-4388");
    await transactionRegistry
      .connect(operator)
      .markDispatchedOrInProgress("SK-ORD-4388", ethers.sha256(ethers.toUtf8Bytes("courier-awb-01")));
    await transactionRegistry
      .connect(operator)
      .confirmHandoverAndComplete("SK-ORD-4388", ethers.keccak256(ethers.toUtf8Bytes("SK-ORD-4388:4829")));

    // 5. Buyer opens a post-delivery dispute; DisputeRegistry atomically marks order Disputed
    const disputeHash = ethers.sha256(ethers.toUtf8Bytes("dispute:SK-DSP-301:unboxing-mismatch"));
    await disputeRegistry
      .connect(operator)
      .openDispute("SK-DSP-301", "SK-ORD-4388", "SK-R-9055-V2", buyerIdHash, disputeHash);

    const orderAfterDispute = await transactionRegistry.getOrder("SK-ORD-4388");
    expect(orderAfterDispute.status).to.equal(5); // Disputed

    // 6. Reviewer claims dispute, operator appends extra evidence, reviewer resolves
    await disputeRegistry.connect(reviewer).markUnderReview("SK-DSP-301");
    await disputeRegistry
      .connect(operator)
      .appendEvidenceHash("SK-DSP-301", ethers.sha256(ethers.toUtf8Bytes("unboxing-frame-02.jpg")));

    const resolutionHash = ethers.sha256(ethers.toUtf8Bytes("refund-recommended-by-ananya"));
    await disputeRegistry.connect(reviewer).resolveDispute("SK-DSP-301", 2, resolutionHash);

    const finalDispute = await disputeRegistry.getDispute("SK-DSP-301");
    expect(finalDispute.status).to.equal(2); // ResolvedRefundRecommended
    expect(finalDispute.resolvedBy).to.equal(reviewer.address);
  });

  it("enforces emergency pause across all four registries independently", async function () {
    const {
      identityRegistry,
      productRegistry,
      transactionRegistry,
      disputeRegistry,
      owner,
      operator,
    } = await loadFixture(deployFullSystemFixture);

    const expiry = (await time.latest()) + 86400;
    const h = ethers.keccak256(ethers.toUtf8Bytes("test"));

    await identityRegistry.connect(owner).setPaused(true);
    await productRegistry.connect(owner).setPaused(true);
    await transactionRegistry.connect(owner).setPaused(true);
    await disputeRegistry.connect(owner).setPaused(true);

    await expect(
      identityRegistry.connect(operator).registerCredential("SK-ID-1", h, expiry, true)
    ).to.be.revertedWithCustomError(identityRegistry, "ContractPaused");

    await expect(
      productRegistry.connect(operator).registerReport("SK-R-1", "SK-P-1", "SK-ID-1", "v1.0", h, false)
    ).to.be.revertedWithCustomError(productRegistry, "ContractPaused");

    await expect(
      transactionRegistry.connect(operator).createOrder("SK-ORD-1", 0, "SK-P-1", "SK-R-1", h, h, 3600)
    ).to.be.revertedWithCustomError(transactionRegistry, "ContractPaused");

    await expect(
      disputeRegistry.connect(operator).openDispute("SK-DSP-1", "SK-ORD-1", "SK-R-1", h, h)
    ).to.be.revertedWithCustomError(disputeRegistry, "ContractPaused");
  });
});
