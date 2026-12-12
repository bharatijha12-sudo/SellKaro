const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time, loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("IdentityRegistry", function () {
  const COMMITMENT_1 = ethers.keccak256(ethers.toUtf8Bytes("kyc-commitment-riya-v1"));
  const COMMITMENT_2 = ethers.keccak256(ethers.toUtf8Bytes("kyc-commitment-kabir-v1"));

  async function deployIdentityFixture() {
    const [owner, operator, reviewer, stranger] = await ethers.getSigners();
    const IdentityRegistry = await ethers.getContractFactory("IdentityRegistry");
    const identity = await IdentityRegistry.deploy(owner.address);

    await identity.connect(owner).setOperator(operator.address, true);
    await identity.connect(owner).setReviewer(reviewer.address, true);

    const now = await time.latest();
    const oneYearLater = now + 365 * 24 * 60 * 60;

    return { identity, owner, operator, reviewer, stranger, oneYearLater };
  }

  describe("Role & Pause Controls", function () {
    it("sets owner, operator, and reviewer roles properly", async function () {
      const { identity, owner, operator, reviewer, stranger } = await loadFixture(deployIdentityFixture);
      expect(await identity.owner()).to.equal(owner.address);
      expect(await identity.isOperator(operator.address)).to.equal(true);
      expect(await identity.isReviewer(reviewer.address)).to.equal(true);
      expect(await identity.isOperator(stranger.address)).to.equal(false);
    });

    it("rejects non-owner role configuration", async function () {
      const { identity, stranger } = await loadFixture(deployIdentityFixture);
      await expect(identity.connect(stranger).setOperator(stranger.address, true))
        .to.be.revertedWithCustomError(identity, "NotOwner")
        .withArgs(stranger.address);

      await expect(identity.connect(stranger).setReviewer(stranger.address, true))
        .to.be.revertedWithCustomError(identity, "NotOwner")
        .withArgs(stranger.address);
    });

    it("rejects unauthorized register/approve/revoke/renew calls", async function () {
      const { identity, operator, reviewer, stranger, oneYearLater } = await loadFixture(
        deployIdentityFixture
      );

      await expect(
        identity.connect(stranger).registerCredential("SK-ID-2204", COMMITMENT_1, oneYearLater, false)
      )
        .to.be.revertedWithCustomError(identity, "NotOperator")
        .withArgs(stranger.address);

      await expect(
        identity.connect(reviewer).registerCredential("SK-ID-2204", COMMITMENT_1, oneYearLater, false)
      )
        .to.be.revertedWithCustomError(identity, "NotOperator")
        .withArgs(reviewer.address);

      await identity
        .connect(operator)
        .registerCredential("SK-ID-2204", COMMITMENT_1, oneYearLater, false);

      await expect(identity.connect(operator).approveCredential("SK-ID-2204"))
        .to.be.revertedWithCustomError(identity, "NotReviewer")
        .withArgs(operator.address);

      await expect(identity.connect(operator).revokeCredential("SK-ID-2204", "FRAUD"))
        .to.be.revertedWithCustomError(identity, "NotReviewer")
        .withArgs(operator.address);
    });

    it("blocks state mutations when paused and resumes when unpaused", async function () {
      const { identity, owner, operator, oneYearLater } = await loadFixture(deployIdentityFixture);

      await expect(identity.connect(owner).setPaused(true))
        .to.emit(identity, "PausedStateChanged")
        .withArgs(true);

      await expect(
        identity.connect(operator).registerCredential("SK-ID-2204", COMMITMENT_1, oneYearLater, true)
      ).to.be.revertedWithCustomError(identity, "ContractPaused");

      await identity.connect(owner).setPaused(false);
      await expect(
        identity.connect(operator).registerCredential("SK-ID-2204", COMMITMENT_1, oneYearLater, true)
      ).to.emit(identity, "CredentialRegistered");
    });
  });

  describe("Credential Lifecycle", function () {
    it("registers pending credential, approves it via reviewer, and reports active", async function () {
      const { identity, operator, reviewer, oneYearLater } = await loadFixture(deployIdentityFixture);

      await expect(
        identity.connect(operator).registerCredential("SK-ID-2891", COMMITMENT_2, oneYearLater, false)
      ).to.emit(identity, "CredentialRegistered");

      expect(await identity.isCredentialActive("SK-ID-2891")).to.equal(false);

      await expect(identity.connect(reviewer).approveCredential("SK-ID-2891"))
        .to.emit(identity, "CredentialStatusChanged")
        .withArgs(
          ethers.keccak256(ethers.toUtf8Bytes("SK-ID-2891")),
          "SK-ID-2891",
          1, // Pending
          2, // Active
          reviewer.address,
          "APPROVED"
        );

      expect(await identity.isCredentialActive("SK-ID-2891")).to.equal(true);
    });

    it("prevents duplicate credential IDs and invalid inputs", async function () {
      const { identity, operator, oneYearLater } = await loadFixture(deployIdentityFixture);

      await expect(
        identity.connect(operator).registerCredential("", COMMITMENT_1, oneYearLater, true)
      ).to.be.revertedWithCustomError(identity, "EmptyString");

      await expect(
        identity.connect(operator).registerCredential("SK-ID-2204", ethers.ZeroHash, oneYearLater, true)
      ).to.be.revertedWithCustomError(identity, "ZeroHash");

      await identity
        .connect(operator)
        .registerCredential("SK-ID-2204", COMMITMENT_1, oneYearLater, true);

      await expect(
        identity.connect(operator).registerCredential("SK-ID-2204", COMMITMENT_2, oneYearLater, true)
      )
        .to.be.revertedWithCustomError(identity, "CredentialAlreadyExists")
        .withArgs("SK-ID-2204");
    });

    it("enforces valid status transitions on approve and revoke", async function () {
      const { identity, operator, reviewer, oneYearLater } = await loadFixture(deployIdentityFixture);

      await expect(identity.connect(reviewer).approveCredential("SK-ID-MISSING"))
        .to.be.revertedWithCustomError(identity, "CredentialNotFound");

      await identity
        .connect(operator)
        .registerCredential("SK-ID-2204", COMMITMENT_1, oneYearLater, true);

      // Cannot approve an already Active credential
      await expect(identity.connect(reviewer).approveCredential("SK-ID-2204"))
        .to.be.revertedWithCustomError(identity, "InvalidCredentialStatus")
        .withArgs(2, 1);

      // Revoke active credential
      await expect(identity.connect(reviewer).revokeCredential("SK-ID-2204", "POLICY_VIOLATION"))
        .to.emit(identity, "CredentialStatusChanged");

      expect(await identity.isCredentialActive("SK-ID-2204")).to.equal(false);

      // Cannot revoke twice or renew a revoked credential
      await expect(identity.connect(reviewer).revokeCredential("SK-ID-2204", "AGAIN"))
        .to.be.revertedWithCustomError(identity, "CredentialAlreadyRevoked");

      await expect(
        identity.connect(operator).renewCredential("SK-ID-2204", COMMITMENT_2, oneYearLater + 1000)
      ).to.be.revertedWithCustomError(identity, "CredentialAlreadyRevoked");
    });

    it("returns false for isCredentialActive once expired and allows renewal before revocation", async function () {
      const { identity, operator } = await loadFixture(deployIdentityFixture);
      const now = await time.latest();
      const shortExpiry = now + 3600;

      await identity
        .connect(operator)
        .registerCredential("SK-ID-2204", COMMITMENT_1, shortExpiry, true);

      expect(await identity.isCredentialActive("SK-ID-2204")).to.equal(true);

      await time.increaseTo(shortExpiry + 1);
      expect(await identity.isCredentialActive("SK-ID-2204")).to.equal(false);

      const newExpiry = shortExpiry + 86400;
      await expect(identity.connect(operator).renewCredential("SK-ID-2204", COMMITMENT_2, newExpiry))
        .to.emit(identity, "CredentialRenewed");

      expect(await identity.isCredentialActive("SK-ID-2204")).to.equal(true);
    });
  });
});
