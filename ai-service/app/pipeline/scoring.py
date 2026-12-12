from dataclasses import dataclass

from app.config import Settings
from app.pipeline.consistency import ConsistencyCheckResult
from app.pipeline.media_processor import ProcessedFrame
from app.providers.base import ProviderAnalysis, ProviderFinding
from app.schemas.response import AiObservationItem, RecommendedReportStatus


@dataclass
class ScoringOutput:
    findings: list[AiObservationItem]
    requires_human_review: bool
    recommended_report_status: RecommendedReportStatus
    review_reasons: list[str]


def score_and_evaluate_review(
    *,
    frames: list[ProcessedFrame],
    analysis: ProviderAnalysis,
    consistency: ConsistencyCheckResult,
    settings: Settings,
    provider_failure_reason: str | None = None,
) -> ScoringOutput:
    """
    Combines OpenCV frame quality, model certainty, OCR readability, declaration
    consistency, and evidence availability into deterministic confidence labels
    and human-review escalation flags.
    """
    frame_map = {f.evidence_id: f.quality for f in frames}
    review_reasons: list[str] = []

    if provider_failure_reason:
        review_reasons.append(provider_failure_reason)

    if analysis.used_fallback and not provider_failure_reason:
        review_reasons.append(
            "Analysis ran via offline fallback provider; human reviewer confirmation required."
        )

    passed_frames = [f for f in frames if f.quality.passed]
    unique_frames = [f for f in frames if not f.quality.is_duplicate]

    if not passed_frames:
        review_reasons.append(
            "No submitted evidence frame passed OpenCV quality checks (blur, exposure, glare, or resolution)."
        )
    elif len(passed_frames) < len(frames):
        failed_ids = [f.evidence_id for f in frames if not f.quality.passed]
        review_reasons.append(
            f"Some evidence frames failed OpenCV quality checks: {', '.join(failed_ids)}."
        )

    if len(unique_frames) < len(frames):
        dup_ids = [f.evidence_id for f in frames if f.quality.is_duplicate]
        review_reasons.append(
            f"Duplicate or near-identical evidence frames detected: {', '.join(dup_ids)}."
        )

    if not analysis.ocr_readable:
        review_reasons.append(
            "OCR text/serial details were unreadable or not extracted; human review required."
        )

    for reason in consistency.mismatch_reasons:
        if reason not in review_reasons:
            review_reasons.append(reason)

    # Evidence availability factor: single-frame submissions cap max confidence slightly
    evidence_factor = 1.0 if len(unique_frames) >= 2 else 0.90

    all_raw_findings: list[ProviderFinding] = [
        *analysis.findings,
        *consistency.additional_findings,
    ]
    scored_findings: list[AiObservationItem] = []

    for f in all_raw_findings:
        cited_qualities = [frame_map[eid] for eid in f.evidence_ids if eid in frame_map]
        if cited_qualities:
            min_frame_quality = min(q.quality_score for q in cited_qualities)
            all_cited_passed = all(q.passed for q in cited_qualities)
        else:
            min_frame_quality = 0.0
            all_cited_passed = False

        ocr_factor = 1.0 if analysis.ocr_readable else 0.70

        # Deterministic fusion: low-quality evidence strictly caps final confidence
        raw_score = min(f.model_confidence, min_frame_quality) * evidence_factor * ocr_factor
        if f.uncertain or f.mismatch_detected or analysis.used_fallback:
            raw_score = min(raw_score, settings.high_confidence_threshold - 0.05)

        final_score = round(max(0.0, min(1.0, raw_score)), 4)

        is_high_confidence = (
            final_score >= settings.high_confidence_threshold
            and min_frame_quality >= settings.min_quality_for_high_confidence
            and all_cited_passed
            and not f.uncertain
            and not f.mismatch_detected
            and not analysis.used_fallback
            and analysis.ocr_readable
        )

        label = (
            "High Confidence"
            if is_high_confidence
            else "Uncertain — Needs Human Review"
        )

        if not is_high_confidence:
            reason_msg = f"Finding '{f.area}' marked '{label}' (score={final_score:.2f})."
            if reason_msg not in review_reasons:
                review_reasons.append(reason_msg)

        scored_findings.append(
            AiObservationItem(
                id=f.id,
                area=f.area,
                observation=f.observation,
                confidence_label=label,
                mismatch_flagged=f.mismatch_detected,
                confidence_score=final_score,
                evidence_ids=f.evidence_ids,
            )
        )

    requires_human_review = bool(review_reasons) or any(
        item.confidence_label != "High Confidence" or item.mismatch_flagged
        for item in scored_findings
    )
    recommended_status: RecommendedReportStatus = (
        "Human Review" if requires_human_review else "Active"
    )

    return ScoringOutput(
        findings=scored_findings,
        requires_human_review=requires_human_review,
        recommended_report_status=recommended_status,
        review_reasons=review_reasons,
    )
