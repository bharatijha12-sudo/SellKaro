const express = require("express");
const { prisma } = require("../config/database");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { sendSuccess } = require("../utils/ApiResponse");
const { authenticate, SAFE_USER_SELECT } = require("../middleware/auth.middleware");
const adminMiddleware = require("../middleware/admin.middleware");
const blockchainService = require("../services/blockchain.service");

const router = express.Router();

router.use(authenticate, adminMiddleware);

router.get(
  "/overview",
  asyncHandler(async (req, res) => {
    const [flags, reports, users, disputes, listings, blockchain] = await Promise.all([
      prisma.adminFlag.findMany({ orderBy: { submittedAt: "desc" } }),
      prisma.conditionReport.findMany({ orderBy: { createdAt: "desc" }, include: { listing: true } }),
      prisma.user.findMany({ select: SAFE_USER_SELECT, orderBy: { createdAt: "desc" } }),
      prisma.dispute.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.listing.findMany({ orderBy: { createdAt: "desc" }, include: { owner: { select: SAFE_USER_SELECT } } }),
      blockchainService.getBlockchainStatus(),
    ]);

    return sendSuccess(res, 200, "Admin governance overview retrieved", {
      flags,
      reports,
      users,
      disputes,
      flaggedListings: listings.filter((l) => l.flagged),
      allListingsCount: listings.length,
      blockchain,
    });
  })
);

// Approve or revoke an AI-flagged Condition Report
router.patch(
  "/reports/:id/review",
  asyncHandler(async (req, res) => {
    const { decision, note } = req.body || {};
    if (!["APPROVE", "REVOKE"].includes(decision)) {
      throw new ApiError(422, "decision must be APPROVE or REVOKE", "VALIDATION_ERROR");
    }

    let report = await prisma.conditionReport.findUnique({ where: { reportCode: req.params.id } });
    if (!report) report = await prisma.conditionReport.findUnique({ where: { id: req.params.id } });
    if (!report) throw new ApiError(404, "Condition report not found", "NOT_FOUND");

    const nextStatus = decision === "APPROVE" ? "ACTIVE" : "REVOKED";
    const chainRes =
      decision === "APPROVE"
        ? await blockchainService.approveReportOnChain(report.reportCode)
        : await blockchainService.revokeReportOnChain(report.reportCode, note || "HUMAN_REVIEW_REVOKED");

    const updated = await prisma.conditionReport.update({
      where: { id: report.id },
      data: {
        status: nextStatus,
        txHash: chainRes.txHash || report.txHash,
        professionalInspection: {
          performed: true,
          inspectorNote:
            note ||
            (decision === "APPROVE"
              ? `Approved by human reviewer ${req.user.name}.`
              : `Revoked by human reviewer ${req.user.name}.`),
        },
      },
    });

    // Update matching AdminFlag if present
    const matchingFlags = await prisma.adminFlag.findMany({
      where: { targetId: report.reportCode },
    });
    for (const flg of matchingFlags) {
      await prisma.adminFlag.update({
        where: { id: flg.id },
        data: { status: decision === "APPROVE" ? "Approved" : "Revoked" },
      });
    }

    return sendSuccess(res, 200, `Condition report ${nextStatus.toLowerCase()}`, {
      report: updated,
      blockchain: chainRes,
    });
  })
);

// Approve or revoke seller/buyer KYC & IdentityRegistry credential
router.patch(
  "/kyc/:userId",
  asyncHandler(async (req, res) => {
    const { decision, reason = "ADMIN_DECISION" } = req.body || {};
    if (!["APPROVE", "REVOKE"].includes(decision)) {
      throw new ApiError(422, "decision must be APPROVE or REVOKE", "VALIDATION_ERROR");
    }

    let target = await prisma.user.findUnique({ where: { id: req.params.userId }, select: SAFE_USER_SELECT });
    if (!target) {
      target = await prisma.user.findUnique({ where: { credentialId: req.params.userId }, select: SAFE_USER_SELECT });
    }
    if (!target) throw new ApiError(404, "User or credential not found", "NOT_FOUND");

    let chainRes = { onChain: false, txHash: null };
    if (target.credentialId) {
      chainRes =
        decision === "APPROVE"
          ? await blockchainService.approveCredentialOnChain(target.credentialId)
          : await blockchainService.revokeCredentialOnChain(target.credentialId, reason);
    }

    const updated = await prisma.user.update({
      where: { id: target.id },
      data: {
        kycStatus: decision === "APPROVE" ? "VERIFIED" : "REJECTED",
        credentialStatus: decision === "APPROVE" ? "ACTIVE" : "REVOKED",
        credentialTxHash: chainRes.txHash || target.credentialTxHash,
      },
      select: SAFE_USER_SELECT,
    });

    if (target.credentialId) {
      const matchingFlags = await prisma.adminFlag.findMany({
        where: { targetId: target.credentialId },
      });
      for (const flg of matchingFlags) {
        await prisma.adminFlag.update({
          where: { id: flg.id },
          data: { status: decision === "APPROVE" ? "Approved" : "Revoked" },
        });
      }
    }

    return sendSuccess(res, 200, `KYC credential ${decision.toLowerCase()}d`, {
      user: updated,
      blockchain: chainRes,
    });
  })
);

// Resolve dispute (human arbitration only)
router.patch(
  "/disputes/:id/resolve",
  asyncHandler(async (req, res) => {
    const { decision, reviewerNote } = req.body || {};
    if (!["REFUND", "UPHELD"].includes(decision)) {
      throw new ApiError(422, "decision must be REFUND or UPHELD", "VALIDATION_ERROR");
    }

    let dispute = await prisma.dispute.findUnique({ where: { disputeCode: req.params.id } });
    if (!dispute) dispute = await prisma.dispute.findUnique({ where: { id: req.params.id } });
    if (!dispute) throw new ApiError(404, "Dispute not found", "NOT_FOUND");

    const nextStatus = decision === "REFUND" ? "RESOLVED_REFUND" : "RESOLVED_UPHELD";
    const note =
      reviewerNote?.trim() ||
      (decision === "REFUND"
        ? `Human reviewer ${req.user.name} verified buyer mismatch evidence and recommended refund.`
        : `Human reviewer ${req.user.name} upheld seller listing against disclosed condition.`);

    const chainRes = await blockchainService.resolveDisputeOnChain({
      disputeCode: dispute.disputeCode,
      resolutionType: decision,
      reviewerNote: note,
    });

    const updated = await prisma.dispute.update({
      where: { id: dispute.id },
      data: {
        status: nextStatus,
        reviewerNote: note,
        resolvedById: req.user.id,
        resolutionTxHash: chainRes.txHash || null,
      },
    });

    return sendSuccess(res, 200, "Dispute resolved by human reviewer", {
      dispute: updated,
      blockchain: chainRes,
    });
  })
);

// Flag or unflag a listing
router.patch(
  "/listings/:id/flag",
  asyncHandler(async (req, res) => {
    const { flagged = true, reason = "Flagged for human review" } = req.body || {};
    const listing = await prisma.listing.findUnique({ where: { id: req.params.id } });
    if (!listing) throw new ApiError(404, "Listing not found", "NOT_FOUND");

    const updated = await prisma.listing.update({
      where: { id: listing.id },
      data: {
        flagged: Boolean(flagged),
        flagReason: flagged ? reason : null,
      },
    });

    if (flagged) {
      await prisma.adminFlag.create({
        data: {
          targetType: "Listing",
          targetId: listing.id,
          title: listing.title,
          reason,
          severity: "Medium",
          status: "Flagged",
        },
      });
    }

    return sendSuccess(res, 200, "Listing flag updated", { listing: updated });
  })
);

module.exports = router;
