import re
from dataclasses import dataclass

from app.providers.base import ProviderAnalysis, ProviderFinding
from app.schemas.request import QuickCheckRequest

_STORAGE_RE = re.compile(r"\b(\d{2,4})\s?(gb|tb)\b", re.IGNORECASE)
_DAMAGE_KEYWORDS = ("crack", "shatter", "dent", "deep scratch", "broken", "missing key", "burn-in")


@dataclass
class ConsistencyCheckResult:
    additional_findings: list[ProviderFinding]
    mismatch_reasons: list[str]
    ocr_contradiction: bool


def _extract_storage_tokens(text: str) -> set[str]:
    return {f"{m.group(1)}{m.group(2).lower()}" for m in _STORAGE_RE.finditer(text)}


def evaluate_consistency(
    request: QuickCheckRequest,
    analysis: ProviderAnalysis,
    fallback_evidence_ids: list[str],
) -> ConsistencyCheckResult:
    """
    Deterministically cross-checks vision/OCR output against seller declarations
    and seller-tested checklist claims.
    """
    additional_findings: list[ProviderFinding] = []
    mismatch_reasons: list[str] = []
    ocr_contradiction = False

    evidence_ids = fallback_evidence_ids or ["ev-1"]

    # 1. Storage/variant OCR contradiction check (e.g. declared 256GB vs OCR 128GB)
    declared_storage = _extract_storage_tokens(f"{request.model} {request.variant}")
    ocr_joined = " ".join(analysis.ocr_extracted.values())
    ocr_storage = _extract_storage_tokens(ocr_joined)
    if declared_storage and ocr_storage and not (declared_storage & ocr_storage):
        ocr_contradiction = True
        msg = (
            f"OCR storage/variant ({', '.join(sorted(ocr_storage))}) conflicts with "
            f"seller-declared ({', '.join(sorted(declared_storage))})."
        )
        mismatch_reasons.append(msg)
        additional_findings.append(
            ProviderFinding(
                id=f"ai-consistency-{len(additional_findings) + 1}",
                area="Declaration vs. OCR Consistency",
                observation=msg,
                model_confidence=0.85,
                uncertain=False,
                mismatch_detected=True,
                evidence_ids=evidence_ids,
            )
        )

    # 2. Missing declared accessories check
    if analysis.missing_declared_accessories:
        missing_str = ", ".join(analysis.missing_declared_accessories)
        msg = f"Seller-declared accessories not visible in submitted frames: {missing_str}."
        mismatch_reasons.append(msg)
        additional_findings.append(
            ProviderFinding(
                id=f"ai-consistency-{len(additional_findings) + 1}",
                area="Declared Accessories Visibility",
                observation=msg,
                model_confidence=0.72,
                uncertain=True,
                mismatch_detected=True,
                evidence_ids=evidence_ids,
            )
        )

    # 3. Undisclosed visible damage vs. "Like New" / no-defect claims
    declared_defects_text = " ".join(request.seller_declared.known_defects).lower()
    no_defects_claimed = (
        len(request.seller_declared.known_defects) == 0
        or "none" in declared_defects_text
        or request.seller_declared.condition == "Like New"
    )
    if no_defects_claimed:
        for finding in analysis.findings:
            obs_lower = finding.observation.lower()
            matched_kw = [kw for kw in _DAMAGE_KEYWORDS if kw in obs_lower]
            if matched_kw and not finding.mismatch_detected:
                # Only flag if keyword wasn't already disclosed in knownDefects
                if not any(kw in declared_defects_text for kw in matched_kw):
                    msg = (
                        f"Visible wear/damage indicator ({', '.join(matched_kw)}) observed in '{finding.area}' "
                        f"despite '{request.seller_declared.condition}' / minimal defect declaration."
                    )
                    mismatch_reasons.append(msg)
                    additional_findings.append(
                        ProviderFinding(
                            id=f"ai-consistency-{len(additional_findings) + 1}",
                            area="Condition Grade & Defect Disclosure Alignment",
                            observation=msg,
                            model_confidence=min(finding.model_confidence, 0.70),
                            uncertain=True,
                            mismatch_detected=True,
                            evidence_ids=finding.evidence_ids,
                        )
                    )

    # 4. Collect provider-reported mismatches
    for finding in analysis.findings:
        if finding.mismatch_detected:
            mismatch_reasons.append(f"{finding.area}: {finding.observation}")

    return ConsistencyCheckResult(
        additional_findings=additional_findings,
        mismatch_reasons=mismatch_reasons,
        ocr_contradiction=ocr_contradiction,
    )
