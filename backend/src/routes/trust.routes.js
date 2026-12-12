const express = require("express");
const { prisma } = require("../config/database");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { sendSuccess } = require("../utils/ApiResponse");
const { authenticate, optionalAuthenticate, SAFE_USER_SELECT } = require("../middleware/auth.middleware");
const aiService = require("../services/ai.service");
const blockchainService = require("../services/blockchain.service");
const env = require("../config/env");

const router = express.Router();

function formatReportStatusLabel(status) {
  switch (status) {
    case "ACTIVE":
    case "Active":
      return "Active";
    case "HUMAN_REVIEW":
    case "Human Review":
      return "Human Review";
    case "SUPERSEDED":
    case "Superseded":
      return "Superseded";
    case "REVOKED":
    case "Revoked":
      return "Revoked";
    default:
      return status || "Human Review";
  }
}

function serializeReport(report, listing = null) {
  if (!report) return null;
  const computedHash = blockchainService.computeCanonicalReportHash(report);
  return {
    reportId: report.reportCode,
    id: report.id,
    version: report.version || "v1.0",
    listingId: report.listingId,
    listingTitle: listing?.title || report.listing?.title || "Electronics Listing",
    sellerId: report.sellerId,
    sellerCredentialId: report.sellerCredentialId,
    issuer: report.issuer || "SellKaro Verification Service",
    createdAt: report.createdAt,
    status: formatReportStatusLabel(report.status),
    evidencePhotos: report.evidencePhotos || [],
    sellerDeclared: report.sellerDeclared || {},
    sellerTested: report.sellerTested || { disclaimer: "", checklist: [] },
    aiObservation: report.aiObservation || { disclaimer: "", ocrExtracted: {}, findings: [], requiresHumanReview: true },
    professionalInspection: report.professionalInspection || { performed: false, inspectorNote: "" },
    unverifiedItems: report.unverifiedItems || [],
    blockchainProof: {
      registry: "ProductRegistry",
      reportHash: report.reportHash || computedHash,
      computedHash,
      txReference: report.txHash || "Off-chain SHA-256 only (Hardhat RPC not connected)",
      txHash: report.txHash || null,
      contractAddress: report.contractAddress || null,
      network: report.network || env.blockchainNetworkName,
      anchoredAt: report.anchoredAt || report.createdAt,
      onChainAnchored: Boolean(report.txHash),
      limitationNote:
        "A blockchain hash match proves that the retrieved report matches the content registered on-chain — not that the original product claim was true.",
    },
    isDemo: true,
  };
}

// Public blockchain node & manifest status
router.get(
  "/blockchain/status",
  asyncHandler(async (req, res) => {
    const status = await blockchainService.getBlockchainStatus();
    return sendSuccess(res, 200, "Blockchain status retrieved", status);
  })
);

// Public seller profile + credential + active listings
router.get(
  "/sellers/:id",
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: SAFE_USER_SELECT,
    });
    if (!user) {
      throw new ApiError(404, "Seller profile not found", "NOT_FOUND");
    }
    const listings = await prisma.listing.findMany({
      where: { ownerId: user.id, status: "ACTIVE" },
      include: { owner: { select: SAFE_USER_SELECT }, conditionReports: true },
    });
    const completedOrders = await prisma.order.count({
      where: { sellerId: user.id, status: "COMPLETED" },
    });
    return sendSuccess(res, 200, "Seller profile retrieved", {
      seller: user,
      completedOrders,
      listings: listings.map((l) => ({
        ...l,
        price: l.price.toFixed(2),
      })),
    });
  })
);

// List all condition reports (optionally filtered by listingId)
router.get(
  "/reports",
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const where = {};
    if (req.query.listingId) where.listingId = String(req.query.listingId);
    const reports = await prisma.conditionReport.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { listing: true },
    });
    return sendSuccess(res, 200, "Condition reports retrieved", {
      reports: reports.map((r) => serializeReport(r)),
    });
  })
);

// Get condition report by reportCode (e.g. SK-R-9042) or id or listingId
router.get(
  "/reports/:id",
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const ref = req.params.id;
    let report = await prisma.conditionReport.findUnique({
      where: { reportCode: ref },
      include: { listing: true },
    });
    if (!report) {
      report = await prisma.conditionReport.findUnique({
        where: { id: ref },
        include: { listing: true },
      });
    }
    if (!report) {
      report = await prisma.conditionReport.findFirst({
        where: { listingId: ref },
        orderBy: { createdAt: "desc" },
        include: { listing: true },
      });
    }
    if (!report) {
      throw new ApiError(404, "Condition report not found", "NOT_FOUND");
    }
    return sendSuccess(res, 200, "Condition report retrieved", {
      report: serializeReport(report),
    });
  })
);

// Run AI QuickCheck on a listing (or standalone draft) -> creates ConditionReport + anchors on ProductRegistry
router.post(
  "/quickcheck/analyze",
  authenticate,
  asyncHandler(async (req, res) => {
    const {
      listingId,
      category = "Smartphones",
      brand = "Device",
      model = "Model",
      variant = "",
      condition = "Good",
      knownDefects = [],
      accessories = [],
      summary = "",
      checklist = [],
      evidencePhotos = [],
    } = req.body || {};

    let listing = null;
    if (listingId) {
      listing = await prisma.listing.findUnique({ where: { id: listingId } });
      if (!listing) {
        throw new ApiError(404, "Listing not found", "NOT_FOUND");
      }
      if (listing.ownerId !== req.user.id && req.user.role !== "ADMIN") {
        throw new ApiError(403, "Only the listing owner can run QuickCheck", "AUTHORIZATION_ERROR");
      }
    }

    const reportCode = `SK-R-${Math.floor(1000 + Math.random() * 8999)}`;
    const targetCategory = listing?.category || category;
    const targetBrand = listing?.brand || brand;
    const targetModel = listing?.model || model;
    const targetVariant = listing?.variant || variant;

    const photos =
      evidencePhotos.length > 0
        ? evidencePhotos
        : Array.isArray(listing?.images)
        ? listing.images.map((url, idx) => ({
            id: `ev-${idx + 1}`,
            label: `Uploaded Evidence ${idx + 1}`,
            url,
            capturedSource: "Seller-uploaded photo",
          }))
        : [];

    const sellerDeclared = {
      condition: condition || "Good",
      knownDefects: Array.isArray(knownDefects) ? knownDefects : listing?.knownDefects || [],
      accessories: Array.isArray(accessories) ? accessories : listing?.accessories || [],
      summary: summary || listing?.description || "",
    };

    const sellerTested = {
      disclaimer:
        "Seller-reported functional checklist completed during listing. Not an independent lab diagnosis.",
      checklist: Array.isArray(checklist) && checklist.length > 0 ? checklist : listing?.sellerChecklist || [],
    };

    const aiResult = await aiService.runQuickCheck({
      listingId: listing?.id || listingId || `draft-${Date.now()}`,
      reportCode,
      category: targetCategory,
      brand: targetBrand,
      model: targetModel,
      variant: targetVariant,
      sellerDeclared,
      sellerTested,
      evidencePhotos: photos,
    });

    const sellerCredentialId = req.user.credentialId || `SK-ID-${req.user.id.slice(-4).toUpperCase()}`;
    const requiresHumanReview = Boolean(aiResult.requiresHumanReview);
    const status = requiresHumanReview ? "HUMAN_REVIEW" : "ACTIVE";

    const reportInput = {
      reportCode,
      version: "v1.0",
      listingId: listing?.id || listingId || "DRAFT",
      sellerId: req.user.id,
      sellerCredentialId,
      issuer: "SellKaro Verification Service",
      status,
      evidencePhotos: photos.map((p, idx) => ({
        id: p.id || `ev-${idx + 1}`,
        label: p.label || `Evidence Frame ${idx + 1}`,
        url: p.url || "/images/phone-studio.jpg",
        capturedSource: p.capturedSource || "Seller-uploaded photo",
      })),
      sellerDeclared,
      sellerTested,
      aiObservation: {
        disclaimer: aiResult.disclaimer,
        ocrExtracted: aiResult.ocrExtracted || {},
        findings: aiResult.findings || [],
        requiresHumanReview,
        reviewReasons: aiResult.reviewReasons || [],
        mediaQuality: aiResult.mediaQuality || [],
        providerMetadata: aiResult.providerMetadata || {},
      },
      professionalInspection: {
        performed: false,
        inspectorNote: requiresHumanReview
          ? "Flagged for human reviewer inspection."
          : "No third-party physical lab teardown performed.",
      },
      unverifiedItems: aiResult.unverifiedItems || [],
    };

    const chainResult = await blockchainService.registerReportOnChain(
      reportInput,
      requiresHumanReview
    );

    const created = await prisma.conditionReport.create({
      data: {
        ...reportInput,
        reportHash: chainResult.reportHash,
        txHash: chainResult.txHash || null,
        contractAddress: chainResult.contractAddress || null,
        network: env.blockchainNetworkName,
        anchoredAt: chainResult.anchoredAt ? new Date(chainResult.anchoredAt) : new Date(),
      },
      include: { listing: true },
    });

    if (requiresHumanReview) {
      await prisma.adminFlag.create({
        data: {
          targetType: "AI QuickCheck",
          targetId: reportCode,
          title: `${targetBrand} ${targetModel} — AI QuickCheck Escalation`,
          reason:
            (aiResult.reviewReasons || []).join(" | ") ||
            "AI confidence uncertain or fallback active; routed to human reviewer.",
          severity: "High",
          status: "Pending Human Review",
        },
      });
    }

    return sendSuccess(res, 201, "QuickCheck completed and condition report generated", {
      report: serializeReport(created, listing),
      aiResult,
      blockchain: chainResult,
    });
  })
);

// Public QR & Hash verification endpoint
router.get(
  "/verify/:id",
  asyncHandler(async (req, res) => {
    const ref = req.params.id.trim();

    let report = await prisma.conditionReport.findUnique({
      where: { reportCode: ref },
      include: { listing: true },
    });
    if (!report) {
      report = await prisma.conditionReport.findFirst({
        where: { listingId: ref },
        orderBy: { createdAt: "desc" },
        include: { listing: true },
      });
    }

    if (!report) {
      // Also check directly on-chain in case it was seeded directly on Hardhat
      const chainOnly = await blockchainService.verifyReportOnChain(ref, blockchainService.computeSha256Hex(ref));
      if (!chainOnly.exists) {
        return sendSuccess(res, 200, "Verification lookup completed", {
          verification: {
            reportId: ref,
            listingId: "N/A",
            listingTitle: "Reference not found in SellKaro registry",
            version: "—",
            status: "Not Found",
            issuer: "—",
            sellerCredentialId: "—",
            sellerCredentialStatus: "Unverified",
            registeredHash: "—",
            computedHash: "—",
            hashMatches: false,
            onChainVerified: false,
            contractAddress: chainOnly.contractAddress || null,
            txHash: null,
            network: env.blockchainNetworkName,
            anchoredAt: null,
            explanation: "No condition report matches this Report ID or Listing ID.",
            isDemo: true,
          },
        });
      }
    }

    const seller = await prisma.user.findUnique({
      where: { id: report.sellerId },
      select: SAFE_USER_SELECT,
    });

    const computedHash = blockchainService.computeCanonicalReportHash(report);
    const onChain = await blockchainService.verifyReportOnChain(report.reportCode, computedHash);

    // If not yet anchored on the currently running Hardhat node (e.g. fresh node restart),
    // report honestly instead of fabricating an on-chain match!
    const storedHashMatches = report.reportHash === computedHash && report.status !== "REVOKED";
    const onChainVerified = Boolean(onChain.onChainAvailable && onChain.exists && onChain.hashMatches);

    const statusLabel = onChain.exists ? onChain.status : formatReportStatusLabel(report.status);
    const sellerCredStatus =
      onChain.sellerCredentialStatus && onChain.sellerCredentialStatus !== "Unverified"
        ? onChain.sellerCredentialStatus
        : seller?.credentialStatus === "ACTIVE"
        ? "Active"
        : seller?.credentialStatus === "REVOKED"
        ? "Revoked"
        : seller?.credentialStatus === "PENDING"
        ? "Pending"
        : "Unverified";

    let explanation = "";
    if (report.status === "REVOKED" || statusLabel === "Revoked") {
      explanation =
        "REVOKED: This condition report or seller credential was revoked by a human reviewer.";
    } else if (onChainVerified) {
      explanation =
        "Live on-chain verification succeeded: the recomputed SHA-256 hash matches ProductRegistry on Hardhat. This proves report data integrity since registration, not that seller claims are true.";
    } else if (!onChain.onChainAvailable) {
      explanation =
        "Local Hardhat blockchain node is offline; showing local SHA-256 hash comparison only (not on-chain verified). Start Hardhat node to perform live smart-contract verification.";
    } else if (!onChain.exists) {
      explanation =
        "This report hash exists in the backend database, but is not registered on the active ProductRegistry contract instance.";
    } else {
      explanation =
        "HASH MISMATCH: Retrieved report content does not match the hash registered in ProductRegistry.";
    }

    return sendSuccess(res, 200, "Verification completed", {
      verification: {
        reportId: report.reportCode,
        listingId: report.listingId,
        listingTitle: report.listing?.title || "Electronics Listing",
        version: report.version || "v1.0",
        status: statusLabel,
        issuer: report.issuer || "SellKaro Verification Service",
        sellerCredentialId: report.sellerCredentialId,
        sellerCredentialStatus: sellerCredStatus,
        registeredHash: onChain.registeredHash || report.reportHash,
        computedHash,
        hashMatches: onChain.onChainAvailable ? onChainVerified : false,
        localHashMatches: storedHashMatches,
        onChainVerified,
        onChainAvailable: onChain.onChainAvailable,
        contractAddress: onChain.contractAddress || report.contractAddress || null,
        txHash: report.txHash || null,
        network: onChain.network || report.network || env.blockchainNetworkName,
        chainId: onChain.chainId || env.blockchainChainId,
        anchoredAt: onChain.anchoredAt || report.anchoredAt || report.createdAt,
        explanation,
        isDemo: true,
      },
    });
  })
);

module.exports = router;
