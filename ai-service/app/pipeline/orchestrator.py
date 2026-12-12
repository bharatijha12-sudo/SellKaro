from datetime import datetime, timezone

from app.config import Settings
from app.pipeline.consistency import evaluate_consistency
from app.pipeline.media_processor import process_evidence_items
from app.pipeline.scoring import score_and_evaluate_review
from app.providers.base import VisionProvider, VisionProviderError
from app.providers.offline_provider import OfflineFallbackProvider
from app.schemas.request import QuickCheckRequest
from app.schemas.response import ProviderMetadata, QuickCheckResponse

AI_LIMITATION_DISCLAIMER = (
    "AI-assisted QuickCheck observations extract visible details and flag inconsistencies. "
    "They are not hardware diagnoses, defect-free guarantees, or fraud verdicts; "
    "uncertain findings route to human review."
)

BASE_UNVERIFIED_ITEMS = [
    "Internal motherboard, solder joints, and hidden component wear (cannot be verified from photographs)",
    "True battery chemical health and cycle capacity beyond any seller-uploaded screenshot",
    "Liquid damage, internal liquid-contact indicators, and water-resistance seals",
]

CATEGORY_UNVERIFIED_ITEMS: dict[str, list[str]] = {
    "Smartphones": [
        "Carrier lock, blacklist, or active EMI/finance status beyond seller declaration",
    ],
    "Tablets": [
        "Carrier/MDM lock status and cellular baseband diagnostics beyond seller declaration",
    ],
    "Laptops": [
        "Sustained thermal throttling, SSD bad sectors, and internal fan bearing wear under load",
    ],
    "Smartwatches": [
        "Optical heart-rate sensor accuracy and IP water-resistance gasket integrity",
    ],
    "Earbuds and headphones": [
        "Driver frequency-response matching and internal lithium cell degradation",
    ],
    "Cameras": [
        "Exact firmware shutter actuation count and sensor hot-pixel calibration",
    ],
    "Gaming consoles": [
        "Online account/hardware ban status and sustained GPU thermal paste performance",
    ],
    "Speakers": [
        "Acoustic distortion at high SPL and internal crossover capacitor health",
    ],
    "Monitors": [
        "Full-screen color uniformity, backlight bleed in dark room, and sustained refresh stability",
    ],
    "Computer accessories": [
        "Switch actuation lifecycle wear and firmware/macro memory reliability",
    ],
    "Audio & Studio": [
        "Driver frequency-response matching and internal lithium cell degradation",
    ],
}


def build_unverified_items(request: QuickCheckRequest) -> list[str]:
    items = list(BASE_UNVERIFIED_ITEMS)
    for extra in CATEGORY_UNVERIFIED_ITEMS.get(request.category, []):
        if extra not in items:
            items.append(extra)
    for check in request.seller_tested.checklist:
        if check.status == "Not Checked":
            note = f"Seller checklist item not checked: {check.label}"
            if note not in items:
                items.append(note)
    return items


async def run_quickcheck(
    *,
    request: QuickCheckRequest,
    provider: VisionProvider,
    settings: Settings,
) -> QuickCheckResponse:
    """Executes the full hybrid QuickCheck pipeline and returns a frontend-compatible report."""
    frames = process_evidence_items(request.evidence, settings)
    evidence_ids = [f.evidence_id for f in frames]

    provider_failure_reason: str | None = None
    try:
        analysis = await provider.analyze_evidence(request, frames)
    except VisionProviderError as exc:
        provider_failure_reason = f"Vision provider failed safely and escalated: {exc}"
        fallback = OfflineFallbackProvider(reason=provider_failure_reason)
        analysis = await fallback.analyze_evidence(request, frames)

    consistency = evaluate_consistency(request, analysis, evidence_ids)
    scored = score_and_evaluate_review(
        frames=frames,
        analysis=analysis,
        consistency=consistency,
        settings=settings,
        provider_failure_reason=provider_failure_reason,
    )

    return QuickCheckResponse(
        disclaimer=AI_LIMITATION_DISCLAIMER,
        ocr_extracted=analysis.ocr_extracted,
        findings=scored.findings,
        requires_human_review=scored.requires_human_review,
        recommended_report_status=scored.recommended_report_status,
        review_reasons=scored.review_reasons,
        unverified_items=build_unverified_items(request),
        media_quality=[f.quality for f in frames],
        provider_metadata=ProviderMetadata(
            provider_name=analysis.provider_name,
            model_id=analysis.model_id,
            used_fallback=analysis.used_fallback,
            analysis_timestamp=datetime.now(timezone.utc),
        ),
    )
