from app.pipeline.media_processor import ProcessedFrame
from app.providers.base import ProviderAnalysis, VisionProvider, validate_provider_analysis
from app.schemas.request import QuickCheckRequest


class OfflineFallbackProvider(VisionProvider):
    """
    Deterministic, honest offline provider for development and fallback.
    Never fabricates visual surface findings or OCR text when no VLM is active;
    reports OpenCV-verified evidence availability and routes findings to human review.
    """

    name = "offline_fallback"
    model_id = "deterministic-opencv-fallback-v1"

    def __init__(self, reason: str | None = None):
        self.reason = reason

    async def analyze_evidence(
        self,
        request: QuickCheckRequest,
        frames: list[ProcessedFrame],
    ) -> ProviderAnalysis:
        evidence_ids = [f.evidence_id for f in frames]
        passed_frames = [f for f in frames if f.quality.passed]

        quality_note = (
            f"{len(passed_frames)} of {len(frames)} submitted evidence frame(s) passed OpenCV "
            "quality checks (sharpness, exposure, glare, resolution)."
        )
        fallback_note = (
            f" ({self.reason})"
            if self.reason
            else " (Offline fallback active; cloud vision-language inspection not executed.)"
        )

        findings = [
            {
                "id": "ai-1",
                "area": "Submitted Evidence Screening",
                "observation": quality_note + fallback_note,
                "modelConfidence": 0.45 if passed_frames else 0.20,
                "uncertain": True,
                "mismatchDetected": False,
                "evidenceIds": evidence_ids,
            }
        ]

        if request.seller_declared.accessories:
            findings.append(
                {
                    "id": "ai-2",
                    "area": "Declared Accessories Verification",
                    "observation": (
                        "Seller declared accessories ("
                        + ", ".join(request.seller_declared.accessories)
                        + ") require human visual confirmation because offline mode does not run VLM object detection."
                    ),
                    "modelConfidence": 0.35,
                    "uncertain": True,
                    "mismatchDetected": False,
                    "evidenceIds": evidence_ids,
                }
            )

        return validate_provider_analysis(
            raw_payload={
                "ocrExtracted": {
                    "OCRStatus": "Not extracted (offline fallback — human review required)"
                },
                "ocrReadable": False,
                "visibleComponents": [],
                "visibleAccessories": [],
                "missingDeclaredAccessories": [],
                "findings": findings,
            },
            valid_evidence_ids=evidence_ids,
            provider_name=self.name,
            model_id=self.model_id,
            used_fallback=True,
        )
