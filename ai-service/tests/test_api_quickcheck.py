import base64
import json
import os
import tempfile
import cv2
import httpx
from fastapi.testclient import TestClient

from app.api.routes import get_vision_provider
from app.config import Settings
from app.main import create_app
from app.providers.gemini_provider import GeminiVisionProvider
from tests.test_media_processor import _encode_image, make_sharp_device_image
from tests.test_scoring_and_review import make_second_angle_image


def _build_analyze_payload(
    *,
    img1_b64: str,
    img2_b64: str,
    condition: str = "Very Good",
    known_defects: list[str] | None = None,
    accessories: list[str] | None = None,
) -> dict:
    return {
        "listingId": "SK-P-1042",
        "reportId": "SK-R-9042",
        "category": "Smartphones",
        "brand": "Apple",
        "model": "iPhone 15 Pro",
        "variant": "256GB",
        "sellerDeclared": {
            "condition": condition,
            "knownDefects": known_defects if known_defects is not None else ["2mm scuff on lower rail"],
            "accessories": accessories if accessories is not None else ["USB-C cable"],
            "summary": "Single-owner unit",
        },
        "sellerTested": {
            "checklist": [
                {"id": "c1", "label": "Power-on & Boot", "status": "Pass", "notes": "Boots cleanly"},
                {
                    "id": "c6",
                    "label": "Internal Motherboard / Liquid Sensor",
                    "status": "Not Checked",
                    "notes": "Requires teardown",
                },
            ]
        },
        "evidence": [
            {
                "id": "ev-1",
                "label": "Front Display & About Screen",
                "mimeType": "image/png",
                "contentBase64": img1_b64,
            },
            {
                "id": "ev-2",
                "label": "Rear & Camera Housing",
                "mimeType": "image/png",
                "contentBase64": img2_b64,
            },
        ],
    }


def _mock_gemini_provider(handler) -> GeminiVisionProvider:
    settings = Settings(vision_provider="gemini", gemini_api_key="mock-test-key")
    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    return GeminiVisionProvider(settings, http_client=client)


def test_end_to_end_analyze_active_report_with_mocked_gemini():
    app = create_app()
    gemini_json = {
        "candidates": [
            {
                "content": {
                    "parts": [
                        {
                            "text": json.dumps(
                                {
                                    "ocrExtracted": {
                                        "ModelTextOCR": "iPhone 15 Pro · 256 GB",
                                        "BatteryMaxCapacityOCR": "91% (supporting screenshot only)",
                                    },
                                    "ocrReadable": True,
                                    "visibleComponents": ["front OLED display", "rear triple camera"],
                                    "visibleAccessories": ["USB-C cable"],
                                    "missingDeclaredAccessories": [],
                                    "findings": [
                                        {
                                            "id": "ai-1",
                                            "area": "Model & Storage Consistency",
                                            "observation": "OCR text matches declared iPhone 15 Pro 256GB.",
                                            "modelConfidence": 0.92,
                                            "uncertain": False,
                                            "mismatchDetected": False,
                                            "evidenceIds": ["ev-1"],
                                        },
                                        {
                                            "id": "ai-2",
                                            "area": "Visible Frame Surface",
                                            "observation": "No glass crack visible; minor lower-rail scuff matches disclosure.",
                                            "modelConfidence": 0.86,
                                            "uncertain": False,
                                            "mismatchDetected": False,
                                            "evidenceIds": ["ev-2"],
                                        },
                                    ],
                                }
                            )
                        }
                    ]
                }
            }
        ]
    }
    app.dependency_overrides[get_vision_provider] = lambda: _mock_gemini_provider(
        lambda req: httpx.Response(200, json=gemini_json)
    )

    client = TestClient(app)
    payload = _build_analyze_payload(
        img1_b64=_encode_image(make_sharp_device_image(), ".png"),
        img2_b64=_encode_image(make_second_angle_image(), ".png"),
    )

    resp = client.post("/api/v1/quickcheck/analyze", json=payload)
    assert resp.status_code == 200
    body = resp.json()

    assert set(body.keys()) == {
        "disclaimer",
        "ocrExtracted",
        "findings",
        "requiresHumanReview",
        "recommendedReportStatus",
        "reviewReasons",
        "unverifiedItems",
        "mediaQuality",
        "providerMetadata",
    }
    assert body["requiresHumanReview"] is False
    assert body["recommendedReportStatus"] == "Active"
    assert body["ocrExtracted"]["ModelTextOCR"] == "iPhone 15 Pro · 256 GB"
    assert all(f["confidenceLabel"] == "High Confidence" for f in body["findings"])
    assert any("motherboard" in item.lower() for item in body["unverifiedItems"])
    assert any("battery" in item.lower() for item in body["unverifiedItems"])
    assert any("liquid" in item.lower() for item in body["unverifiedItems"])
    assert any("not checked" in item.lower() for item in body["unverifiedItems"])


def test_end_to_end_escalates_on_provider_http_failure():
    app = create_app()
    app.dependency_overrides[get_vision_provider] = lambda: _mock_gemini_provider(
        lambda req: httpx.Response(500, text="Upstream Gemini error")
    )

    client = TestClient(app)
    payload = _build_analyze_payload(
        img1_b64=_encode_image(make_sharp_device_image(), ".png"),
        img2_b64=_encode_image(make_second_angle_image(), ".png"),
    )

    resp = client.post("/api/v1/quickcheck/analyze", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["requiresHumanReview"] is True
    assert body["recommendedReportStatus"] == "Human Review"
    assert body["providerMetadata"]["usedFallback"] is True
    assert any("failed safely" in r.lower() for r in body["reviewReasons"])


def test_end_to_end_escalates_on_invalid_ai_response():
    app = create_app()
    malformed = {
        "candidates": [{"content": {"parts": [{"text": "{not valid json"}]}}]
    }
    app.dependency_overrides[get_vision_provider] = lambda: _mock_gemini_provider(
        lambda req: httpx.Response(200, json=malformed)
    )

    client = TestClient(app)
    payload = _build_analyze_payload(
        img1_b64=_encode_image(make_sharp_device_image(), ".png"),
        img2_b64=_encode_image(make_second_angle_image(), ".png"),
    )

    resp = client.post("/api/v1/quickcheck/analyze", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["requiresHumanReview"] is True
    assert body["recommendedReportStatus"] == "Human Review"
    assert body["providerMetadata"]["usedFallback"] is True


def test_end_to_end_blurry_frame_never_gets_high_confidence():
    app = create_app()
    overconfident_json = {
        "candidates": [
            {
                "content": {
                    "parts": [
                        {
                            "text": json.dumps(
                                {
                                    "ocrExtracted": {"ModelTextOCR": "iPhone 15 Pro 256GB"},
                                    "ocrReadable": True,
                                    "findings": [
                                        {
                                            "id": "ai-1",
                                            "area": "Rear Surface",
                                            "observation": "Rear surface looks fine.",
                                            "modelConfidence": 0.99,
                                            "uncertain": False,
                                            "mismatchDetected": False,
                                            "evidenceIds": ["ev-2"],
                                        }
                                    ],
                                }
                            )
                        }
                    ]
                }
            }
        ]
    }
    app.dependency_overrides[get_vision_provider] = lambda: _mock_gemini_provider(
        lambda req: httpx.Response(200, json=overconfident_json)
    )

    blurry_second = cv2.GaussianBlur(make_second_angle_image(), (35, 35), 14)
    client = TestClient(app)
    payload = _build_analyze_payload(
        img1_b64=_encode_image(make_sharp_device_image(), ".png"),
        img2_b64=_encode_image(blurry_second, ".png"),
    )

    resp = client.post("/api/v1/quickcheck/analyze", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["requiresHumanReview"] is True
    assert body["recommendedReportStatus"] == "Human Review"
    assert body["findings"][0]["confidenceLabel"] == "Uncertain — Needs Human Review"


def test_end_to_end_default_offline_fallback_and_multipart_valid_upload():
    client = TestClient(create_app())

    # Multipart validation succeeds on valid sharp PNG
    ok, buf = cv2.imencode(".png", make_sharp_device_image())
    assert ok
    val_resp = client.post(
        "/api/v1/quickcheck/validate-media-upload",
        files=[("files", ("front.png", buf.tobytes(), "image/png"))],
    )
    assert val_resp.status_code == 200
    assert val_resp.json()["allPassed"] is True

    # Default offline fallback on /analyze returns honest human-review payload
    payload = _build_analyze_payload(
        img1_b64=_encode_image(make_sharp_device_image(), ".png"),
        img2_b64=_encode_image(make_second_angle_image(), ".png"),
    )
    resp = client.post("/api/v1/quickcheck/analyze", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["requiresHumanReview"] is True
    assert body["providerMetadata"]["providerName"] == "offline_fallback"


def test_mp4_keyframe_extraction_if_codec_available():
    tmp_fd, tmp_path = tempfile.mkstemp(suffix=".mp4")
    os.close(tmp_fd)
    try:
        writer = cv2.VideoWriter(tmp_path, cv2.VideoWriter_fourcc(*"mp4v"), 5.0, (640, 480))
        if writer.isOpened():
            frame1 = make_sharp_device_image()
            frame2 = make_second_angle_image()
            for _ in range(5):
                writer.write(frame1)
            for _ in range(5):
                writer.write(frame2)
            writer.release()

            with open(tmp_path, "rb") as f:
                mp4_bytes = f.read()

            if len(mp4_bytes) > 12 and mp4_bytes[4:8] == b"ftyp":
                client = TestClient(create_app())
                resp = client.post(
                    "/api/v1/quickcheck/validate-media",
                    json={
                        "evidence": [
                            {
                                "id": "ev-vid",
                                "label": "360 clip",
                                "mimeType": "video/mp4",
                                "contentBase64": base64.b64encode(mp4_bytes).decode("ascii"),
                            }
                        ]
                    },
                )
                assert resp.status_code == 200
                assert resp.json()["totalCount"] >= 1
        else:
            writer.release()
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
