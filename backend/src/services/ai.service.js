const fs = require("fs");
const path = require("path");
const env = require("../config/env");

function resolveLocalImageFile(urlOrPath) {
  if (!urlOrPath || typeof urlOrPath !== "string") return null;
  if (urlOrPath.startsWith("/uploads/")) {
    const candidate = path.resolve(__dirname, "../../", urlOrPath.replace(/^\//, ""));
    if (fs.existsSync(candidate)) return candidate;
  }
  if (urlOrPath.startsWith("/images/")) {
    const candidate = path.resolve(
      __dirname,
      "../../../frontend/public",
      urlOrPath.replace(/^\//, "")
    );
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function guessMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".mp4") return "video/mp4";
  return "image/jpeg";
}

function buildOfflineFallbackResponse({ category, brand, model, accessories, checklist, reason }) {
  const unverifiedItems = [
    "Internal motherboard, solder joints, and hidden component wear (cannot be verified from photographs)",
    "True battery chemical health and cycle capacity beyond any seller-uploaded screenshot",
    "Liquid damage, internal liquid-contact indicators, and water-resistance seals",
  ];
  for (const c of checklist || []) {
    if (c.status === "Not Checked") {
      unverifiedItems.push(`Seller checklist item not checked: ${c.label}`);
    }
  }

  return {
    disclaimer:
      "AI-assisted QuickCheck observations extract visible details and flag inconsistencies. They are not hardware diagnoses, defect-free guarantees, or fraud verdicts; uncertain findings route to human review.",
    ocrExtracted: {
      OCRStatus: `Not extracted (${reason})`,
    },
    findings: [
      {
        id: "ai-fallback-1",
        area: "Submitted Evidence Screening",
        observation: `${brand} ${model} (${category}) evidence received. Automated AI service fallback active (${reason}); routed to Human Review queue.`,
        confidenceLabel: "Uncertain — Needs Human Review",
        mismatchFlagged: false,
        confidenceScore: 0.4,
        evidenceIds: ["ev-1"],
      },
      ...(accessories?.length
        ? [
            {
              id: "ai-fallback-2",
              area: "Declared Accessories",
              observation: `Seller declared accessories (${accessories.join(", ")}) require visual verification during human review.`,
              confidenceLabel: "Uncertain — Needs Human Review",
              mismatchFlagged: false,
              confidenceScore: 0.35,
              evidenceIds: ["ev-1"],
            },
          ]
        : []),
    ],
    requiresHumanReview: true,
    recommendedReportStatus: "Human Review",
    reviewReasons: [reason],
    unverifiedItems,
    mediaQuality: [],
    providerMetadata: {
      providerName: "backend_offline_fallback",
      modelId: "deterministic-fallback-v1",
      usedFallback: true,
      analysisTimestamp: new Date().toISOString(),
    },
  };
}

async function runQuickCheck({
  listingId,
  reportCode,
  category,
  brand,
  model,
  variant = "",
  sellerDeclared,
  sellerTested,
  evidencePhotos = [],
}) {
  const evidencePayload = [];

  for (let i = 0; i < evidencePhotos.length; i += 1) {
    const item = evidencePhotos[i];
    let contentBase64 = item.contentBase64 || "";
    let mimeType = item.mimeType || "image/jpeg";

    if (!contentBase64 && item.url) {
      const localPath = resolveLocalImageFile(item.url);
      if (localPath) {
        const raw = fs.readFileSync(localPath);
        contentBase64 = raw.toString("base64");
        mimeType = guessMimeType(localPath);
      }
    }

    if (contentBase64) {
      evidencePayload.push({
        id: item.id || `ev-${i + 1}`,
        label: item.label || `Evidence Frame ${i + 1}`,
        mimeType,
        contentBase64,
        capturedSource: item.capturedSource || "Seller-uploaded photo",
      });
    }
  }

  if (evidencePayload.length === 0) {
    return buildOfflineFallbackResponse({
      category,
      brand,
      model,
      accessories: sellerDeclared?.accessories,
      checklist: sellerTested?.checklist,
      reason: "No readable local evidence bytes available for OpenCV/AI analysis",
    });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(`${env.aiServiceUrl}/api/v1/quickcheck/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        listingId,
        reportId: reportCode,
        category,
        brand,
        model,
        variant,
        sellerDeclared: {
          condition: sellerDeclared?.condition || "Good",
          knownDefects: sellerDeclared?.knownDefects || [],
          accessories: sellerDeclared?.accessories || [],
          summary: sellerDeclared?.summary || "",
        },
        sellerTested: {
          checklist: sellerTested?.checklist || [],
        },
        evidence: evidencePayload,
      }),
    });
    clearTimeout(timer);

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      return buildOfflineFallbackResponse({
        category,
        brand,
        model,
        accessories: sellerDeclared?.accessories,
        checklist: sellerTested?.checklist,
        reason: `AI service returned HTTP ${response.status} ${errText.slice(0, 120)}`,
      });
    }

    return await response.json();
  } catch (err) {
    return buildOfflineFallbackResponse({
      category,
      brand,
      model,
      accessories: sellerDeclared?.accessories,
      checklist: sellerTested?.checklist,
      reason: `AI service unreachable (${err.message}); backend demo fallback used`,
    });
  }
}

module.exports = {
  runQuickCheck,
};
