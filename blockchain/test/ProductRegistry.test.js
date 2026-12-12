const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time, loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("ProductRegistry", function () {
  const COMMITMENT_ACTIVE = ethers.keccak256(ethers.toUtf8Bytes("kyc-active-seller"));
  const COMMITMENT_PENDING = ethers.keccak256(ethers.toUtf8Bytes("kyc-pending-seller"));
  const REPORT_HASH_V1 = ethers.sha256(ethers.toUtf8Bytes("report-SK-R-9042-v1.0"));
  const REPORT_HASH_V2 = ethers.sha256(ethers.toUtf8Bytes("report-SK-R-9042-v2.0"));
  const TAMPERED_HASH = ethers.sha256(ethers.toUtf8Bytes("tampered-payload"));

  async function deployProductFixture() {
    const [owner, operator, reviewer, stranger] = await ethers.getSigners();

    const IdentityRegistry = await ethers.getContractFactory("IdentityRegistry");
    const identity = await IdentityRegistry.deploy(owner.address);

    const ProductRegistry = await ethers.getContractFactory("ProductRegistry");
    const product = await ProductRegistry.deploy(owner.address, identity.target);

    await identity.connect(owner).setOperator(operator.address, true);
    await identity.connect(owner).setReviewer(reviewer.address, true);
    await product.connect(owner).setOperator(operator.address, true);
    await product.connect(owner).setReviewer(reviewer.address, true);

    const expiry = (await time.latest()) + 365 * 24 * 60 * 60;
    await identity.connect(operator).registerCredential("SK-ID-2204", COMMITMENT_ACTIVE, expiry, true);
    await identity.connect(operator).registerCredential("SK-ID-2891", COMMITMENT_PENDING, expiry, false);

    return { identity, product, owner, operator, reviewer, stranger, expiry };
  }

  describe("Credential Enforcement", function () {
    it("rejects report registration if seller credential is missing, pending, revoked, or expired", async function () {
      const { identity, product, operator, reviewer } = await loadFixture(deployProductFixture);

      await expect(
        product
          .connect(operator)
          .registerReport("SK-R-0001", "SK-P-0001", "SK-ID-UNKNOWN", "v1.0", REPORT_HASH_V1, false)
      )
        .to.be.revertedWithCustomError(product, "SellerCredentialNotActive")
        .withArgs("SK-ID-UNKNOWN");

      await expect(
        product
          .connect(operator)
          .registerReport("SK-R-0002", "SK-P-0002", "SK-ID-2891", "v1.0", REPORT_HASH_V1, false)
      )
        .to.be.revertedWithCustomError(product, "SellerCredentialNotActive")
        .withArgs("SK-ID-2891");

      // Approve SK-ID-2891 -> now registration succeeds
      await identity.connect(reviewer).approveCredential("SK-ID-2891");
      await expect(
        product
          .connect(operator)
          .registerReport("SK-R-9055", "SK-P-1055", "SK-ID-2891", "v1.0", REPORT_HASH_V1, true)
      ).to.emit(product, "ReportRegistered");

      // Revoke SK-ID-2204 -> registration fails
      await identity.connect(reviewer).revokeCredential("SK-ID-2204", "SUSPENDED");
      await expect(
        product
          .connect(operator)
          .registerReport("SK-R-9042", "SK-P-1042", "SK-ID-2204", "v1.0", REPORT_HASH_V1, false)
      )
        .to.be.revertedWithCustomError(product, "SellerCredentialNotActive")
        .withArgs("SK-ID-2204");
    });

    it("rejects report registration once seller credential expires", async function () {
      const { identity, product, operator } = await loadFixture(deployProductFixture);
      const shortExpiry = (await time.latest()) + 100;
      await identity
        .connect(operator)
        .registerCredential("SK-ID-SHORT", COMMITMENT_ACTIVE, shortExpiry, true);

      await time.increaseTo(shortExpiry + 1);

      await expect(
        product
          .connect(operator)
          .registerReport("SK-R-SHORT", "SK-P-SHORT", "SK-ID-SHORT", "v1.0", REPORT_HASH_V1, false)
      )
        .to.be.revertedWithCustomError(product, "SellerCredentialNotActive")
        .withArgs("SK-ID-SHORT");
    });
  });

  describe("Anchoring, Verification & Versioning", function () {
    it("registers an active report and verifies matching vs tampered hashes", async function () {
      const { product, operator } = await loadFixture(deployProductFixture);

      await expect(
        product
          .connect(operator)
          .registerReport("SK-R-9042", "SK-P-1042", "SK-ID-2204", "v1.0", REPORT_HASH_V1, false)
      ).to.emit(product, "ReportRegistered");

      const valid = await product.verifyReportHash("SK-R-9042", REPORT_HASH_V1);
      expect(valid.hashMatches).to.equal(true);
      expect(valid.exists).to.equal(true);
      expect(valid.status).to.equal(0); // Active
      expect(valid.registeredHash).to.equal(REPORT_HASH_V1);

      const tampered = await product.verifyReportHash("SK-R-9042", TAMPERED_HASH);
      expect(tampered.hashMatches).to.equal(false);
      expect(tampered.exists).to.equal(true);

      const missing = await product.verifyReportHash("SK-R-UNKNOWN", REPORT_HASH_V1);
      expect(missing.hashMatches).to.equal(false);
      expect(missing.exists).to.equal(false);
    });

    it("routes uncertain AI reports through HumanReview and allows reviewer approval", async function () {
      const { product, operator, reviewer } = await loadFixture(deployProductFixture);

      await product
        .connect(operator)
        .registerReport("SK-R-9055", "SK-P-1055", "SK-ID-2204", "v1.0", REPORT_HASH_V1, true);

      let rec = await product.getReport("SK-R-9055");
      expect(rec.status).to.equal(1); // HumanReview

      await expect(product.connect(operator).approveHumanReview("SK-R-9055"))
        .to.be.revertedWithCustomError(product, "NotReviewer");

      await expect(product.connect(reviewer).approveHumanReview("SK-R-9055"))
        .to.emit(product, "ReportStatusChanged");

      rec = await product.getReport("SK-R-9055");
      expect(rec.status).to.equal(0); // Active

      // Cannot re-approve an already Active report
      await expect(product.connect(reviewer).approveHumanReview("SK-R-9055"))
        .to.be.revertedWithCustomError(product, "InvalidReportStatus")
        .withArgs(0, 1);
    });

    it("supersedes an existing report with a new version and blocks duplicate/revoked supersedes", async function () {
      const { identity, product, operator, reviewer } = await loadFixture(deployProductFixture);

      await product
        .connect(operator)
        .registerReport("SK-R-9042", "SK-P-1042", "SK-ID-2204", "v1.0", REPORT_HASH_V1, false);

      await expect(
        product
          .connect(operator)
          .supersedeReport("SK-R-9042", "SK-R-9042-V2", "v2.0", REPORT_HASH_V2, false)
      ).to.emit(product, "ReportSuperseded");

      const oldRec = await product.getReport("SK-R-9042");
      const newRec = await product.getReport("SK-R-9042-V2");
      expect(oldRec.status).to.equal(2); // Superseded
      expect(oldRec.supersededBy).to.equal("SK-R-9042-V2");
      expect(newRec.status).to.equal(0); // Active
      expect(newRec.version).to.equal("v2.0");
      expect(newRec.listingId).to.equal("SK-P-1042");

      // Cannot supersede an already Superseded report
      await expect(
        product
          .connect(operator)
          .supersedeReport("SK-R-9042", "SK-R-9042-V3", "v3.0", REPORT_HASH_V2, false)
      )
        .to.be.revertedWithCustomError(product, "ReportCannotBeSuperseded")
        .withArgs("SK-R-9042", 2);

      // Revoke v2, then verify it cannot be superseded or re-revoked
      await product.connect(reviewer).revokeReport("SK-R-9042-V2", "TAMPERED_IMAGE");
      await expect(
        product
          .connect(operator)
          .supersedeReport("SK-R-9042-V2", "SK-R-9042-V3", "v3.0", REPORT_HASH_V2, false)
      )
        .to.be.revertedWithCustomError(product, "ReportCannotBeSuperseded")
        .withArgs("SK-R-9042-V2", 3);

      await expect(product.connect(reviewer).revokeReport("SK-R-9042-V2", "DUPLICATE"))
        .to.be.revertedWithCustomError(product, "ReportAlreadyRevoked");

      // Also verify superseding fails if seller credential was revoked
      await product
        .connect(operator)
        .registerReport("SK-R-9099", "SK-P-1099", "SK-ID-2204", "v1.0", REPORT_HASH_V1, false);
      await identity.connect(reviewer).revokeCredential("SK-ID-2204", "BAN");
      await expect(
        product
          .connect(operator)
          .supersedeReport("SK-R-9099", "SK-R-9099-V2", "v2.0", REPORT_HASH_V2, false)
      ).to.be.revertedWithCustomError(product, "SellerCredentialNotActive");
    });

    it("prevents duplicate report IDs and unauthorized access", async function () {
      const { product, operator, stranger } = await loadFixture(deployProductFixture);

      await expect(
        product
          .connect(stranger)
          .registerReport("SK-R-9042", "SK-P-1042", "SK-ID-2204", "v1.0", REPORT_HASH_V1, false)
      ).to.be.revertedWithCustomError(product, "NotOperator");

      await product
        .connect(operator)
        .registerReport("SK-R-9042", "SK-P-1042", "SK-ID-2204", "v1.0", REPORT_HASH_V1, false);

      await expect(
        product
          .connect(operator)
          .registerReport("SK-R-9042", "SK-P-1042", "SK-ID-2204", "v1.0", REPORT_HASH_V2, false)
      )
        .to.be.revertedWithCustomError(product, "ReportAlreadyExists")
        .withArgs("SK-R-9042");
    });
  });
});
