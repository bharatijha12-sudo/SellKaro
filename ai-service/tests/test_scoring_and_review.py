import cv2

from app.config import Settings
from app.pipeline.consistency import evaluate_consistency
from app.pipeline.media_processor import process_evidence_items
from app.pipeline.scoring import score_and_evaluate_review
from app.providers.base import ProviderAnalysis
from app.schemas.request import QuickCheckRequest
from tests.test_media_processor import _encode_image, make_sharp_device_image


def make_second_angle_image(width: int = 640, height: int = 480) -> "np.ndarray":
    import numpy as np

    # Distinct rear-camera view so dHash differs clearly from the front screen view
    img = np.full((height, width, 3), 210, dtype=np.uint8)
    for x in range(0, width, 32):
        cv2.line(img, (x, 0), (x, height), (185, 190, 195), 1)
    cv2.rectangle(img, (180, 40), (460, 440), (70, 74, 82), -1)
    cv2.rectangle(img, (200, 60), (315, 175), (30, 32, 36), -1)
    cv2.circle(img, (235, 95), 22, (120, 160, 210), 3)
    cv2.circle(img, (280, 140), 22, (120, 160, 210), 3)
    cv2.putText(img, "SN: F2LX9042", (205, 390), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (235, 235, 235), 2)
    return img


def _make_request(
    *,
    two_frames: bool = True,
    blurry_second: bool = False,
    known_defects: list[str] | None = None,
    accessories: list[str] | None = None,
    condition: str = "Very Good",
) -> QuickCheckRequest:
    img1 = make_sharp_device_image()
    img2 = make_second_angle_image()
    if blurry_second:
        img2 = cv2.GaussianBlur(img2, (35, 35), 14)

    evidence = [
        {
            "id": "ev-1",
            "label": "Front screen",
            "mimeType": "image/png",
            "contentBase64": _encode_image(img1, ".png"),
        }
    ]
    if two_frames:
        evidence.append(
            {
                "id": "ev-2",
                "label": "Rear camera housing",
                "mimeType": "image/png",
                "contentBase64": _encode_image(img2, ".png"),
            }
        )

    return QuickCheckRequest.model_validate(
        {
            "listingId": "SK-P-1042",
            "category": "Smartphones",
            "brand": "Apple",
            "model": "iPhone 15 Pro",
            "variant": "256GB",
            "sellerDeclared": {
                "condition": condition,
                "knownDefects": known_defects if known_defects is not None else [],
                "accessories": accessories if accessories is not None else ["USB-C cable"],
                "summary": "Clean unit",
            },
            "evidence": evidence,
        }
    )


def test_high_confidence_when_sharp_multi_frame_and_consistent():
    settings = Settings()
    req = _make_request(two_frames=True, known_defects=["2mm scuff"])
    frames = process_evidence_items(req.evidence, settings)

    analysis = ProviderAnalysis.model_validate(
        {
            "ocrExtracted": {"ModelTextOCR": "iPhone 15 Pro 256GB"},
            "ocrReadable": True,
            "visibleComponents": ["display", "camera array"],
            "visibleAccessories": ["USB-C cable"],
            "missingDeclaredAccessories": [],
            "findings": [
                {
                    "id": "ai-1",
                    "area": "Model & Storage Consistency",
                    "observation": "OCR confirms iPhone 15 Pro 256GB.",
                    "modelConfidence": 0.92,
                    "uncertain": False,
                    "mismatchDetected": False,
                    "evidenceIds": ["ev-1"],
                }
            ],
            "providerName": "gemini",
            "modelId": "gemini-2.5-flash",
            "usedFallback": False,
        }
    )

    consistency = evaluate_consistency(req, analysis, [f.evidence_id for f in frames])
    scored = score_and_evaluate_review(
        frames=frames,
        analysis=analysis,
        consistency=consistency,
        settings=settings,
    )

    assert scored.requires_human_review is False
    assert scored.recommended_report_status == "Active"
    assert scored.findings[0].confidence_label == "High Confidence"
    assert scored.findings[0].confidence_score >= 0.75


def test_low_quality_image_never_receives_high_confidence():
    settings = Settings()
    req = _make_request(two_frames=True, blurry_second=True)
    frames = process_evidence_items(req.evidence, settings)

    analysis = ProviderAnalysis.model_validate(
        {
            "ocrExtracted": {"ModelTextOCR": "iPhone 15 Pro 256GB"},
            "ocrReadable": True,
            "findings": [
                {
                    "id": "ai-1",
                    "area": "Rear Camera Housing",
                    "observation": "Rear frame appears clean.",
                    "modelConfidence": 0.96,  # Even if VLM is overconfident!
                    "uncertain": False,
                    "mismatchDetected": False,
                    "evidenceIds": ["ev-2"],
                }
            ],
            "providerName": "gemini",
            "modelId": "gemini-2.5-flash",
            "usedFallback": False,
        }
    )

    consistency = evaluate_consistency(req, analysis, [f.evidence_id for f in frames])
    scored = score_and_evaluate_review(
        frames=frames,
        analysis=analysis,
        consistency=consistency,
        settings=settings,
    )

    assert scored.findings[0].confidence_label == "Uncertain — Needs Human Review"
    assert scored.findings[0].confidence_score < 0.75
    assert scored.requires_human_review is True
    assert scored.recommended_report_status == "Human Review"


def test_ocr_and_accessory_mismatches_trigger_human_review():
    settings = Settings()
    req = _make_request(two_frames=True, condition="Like New", accessories=["Original box", "USB-C cable"])
    frames = process_evidence_items(req.evidence, settings)

    analysis = ProviderAnalysis.model_validate(
        {
            "ocrExtracted": {"ModelTextOCR": "iPhone 15 Pro 128GB"},  # Declared 256GB!
            "ocrReadable": True,
            "missingDeclaredAccessories": ["Original box"],
            "findings": [
                {
                    "id": "ai-1",
                    "area": "Display Glass",
                    "observation": "Visible hairline crack near bottom bezel in ev-1.",
                    "modelConfidence": 0.88,
                    "uncertain": False,
                    "mismatchDetected": False,
                    "evidenceIds": ["ev-1"],
                }
            ],
            "providerName": "gemini",
            "modelId": "gemini-2.5-flash",
            "usedFallback": False,
        }
    )

    consistency = evaluate_consistency(req, analysis, [f.evidence_id for f in frames])
    scored = score_and_evaluate_review(
        frames=frames,
        analysis=analysis,
        consistency=consistency,
        settings=settings,
    )

    assert consistency.ocr_contradiction is True
    assert scored.requires_human_review is True
    assert scored.recommended_report_status == "Human Review"
    assert any(f.mismatch_flagged for f in scored.findings)
    assert len(scored.review_reasons) >= 3
