import base64
import cv2
import numpy as np
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.pipeline.media_processor import MediaValidationError, process_evidence_items
from app.schemas.request import EvidenceItemInput


def _encode_image(img: np.ndarray, ext: str = ".jpg") -> str:
    ok, buf = cv2.imencode(ext, img)
    assert ok
    return base64.b64encode(buf.tobytes()).decode("ascii")


def make_sharp_device_image(width: int = 640, height: int = 480) -> np.ndarray:
    """Generates a sharp, well-lit synthetic electronics photo with crisp edges and text."""
    img = np.full((height, width, 3), 135, dtype=np.uint8)
    cv2.rectangle(img, (120, 60), (520, 420), (45, 50, 58), -1)
    cv2.rectangle(img, (140, 85), (500, 395), (200, 210, 220), 3)
    for y in range(110, 380, 25):
        cv2.line(img, (160, y), (480, y), (85, 140, 195), 2)
    cv2.putText(img, "iPhone 15 Pro 256GB", (165, 220), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (240, 240, 240), 2)
    return img


def test_valid_sharp_image_passes_quality():
    img = make_sharp_device_image()
    item = EvidenceItemInput(
        id="ev-sharp",
        label="Front Screen",
        mime_type="image/jpeg",
        content_base64=_encode_image(img, ".jpg"),
    )
    frames = process_evidence_items([item], Settings())
    assert len(frames) == 1
    q = frames[0].quality
    assert q.passed is True
    assert q.is_blurry is False
    assert q.exposure_issue == "none"
    assert q.has_glare is False
    assert q.is_duplicate is False
    assert q.quality_score >= 0.8


def test_blurry_image_flagged():
    img = cv2.GaussianBlur(make_sharp_device_image(), (31, 31), 12)
    item = EvidenceItemInput(
        id="ev-blur",
        label="Blurry Rear",
        mime_type="image/png",
        content_base64=_encode_image(img, ".png"),
    )
    frames = process_evidence_items([item], Settings())
    q = frames[0].quality
    assert q.is_blurry is True
    assert q.passed is False
    assert q.quality_score < 0.7


def test_dark_image_flagged():
    img = np.full((480, 640, 3), 12, dtype=np.uint8)
    cv2.rectangle(img, (200, 150), (440, 330), (25, 25, 25), 2)
    item = EvidenceItemInput(
        id="ev-dark",
        label="Dark Frame",
        mime_type="image/jpeg",
        content_base64=_encode_image(img, ".jpg"),
    )
    frames = process_evidence_items([item], Settings())
    q = frames[0].quality
    assert q.exposure_issue == "too_dark"
    assert q.passed is False


def test_glare_image_flagged():
    img = make_sharp_device_image()
    # Large specular white reflection patch (>25% of pixels)
    cv2.rectangle(img, (80, 50), (560, 260), (255, 255, 255), -1)
    item = EvidenceItemInput(
        id="ev-glare",
        label="Lens Barrel with Glare",
        mime_type="image/png",
        content_base64=_encode_image(img, ".png"),
    )
    frames = process_evidence_items([item], Settings())
    q = frames[0].quality
    assert q.has_glare is True
    assert q.glare_ratio > 0.18
    assert q.passed is False


def test_duplicate_images_detected():
    b64 = _encode_image(make_sharp_device_image(), ".png")
    items = [
        EvidenceItemInput(id="ev-1", label="Angle 1", mime_type="image/png", content_base64=b64),
        EvidenceItemInput(id="ev-2", label="Angle 2", mime_type="image/png", content_base64=b64),
    ]
    frames = process_evidence_items(items, Settings())
    assert frames[0].quality.is_duplicate is False
    assert frames[1].quality.is_duplicate is True
    assert frames[1].quality.duplicate_of == "ev-1"
    assert frames[1].quality.passed is False


def test_invalid_format_and_oversized_file_rejected():
    client = TestClient(create_app())

    # 1. Unsupported MIME type via schema
    bad_mime_resp = client.post(
        "/api/v1/quickcheck/validate-media",
        json={
            "evidence": [
                {
                    "id": "ev-bad",
                    "label": "PDF",
                    "mimeType": "application/pdf",
                    "contentBase64": "JVBERi0xLjQ=",
                }
            ]
        },
    )
    assert bad_mime_resp.status_code == 422

    # 2. Magic-byte mismatch (declares JPEG, sends PNG bytes)
    png_b64 = _encode_image(make_sharp_device_image(), ".png")
    mismatch_resp = client.post(
        "/api/v1/quickcheck/validate-media",
        json={
            "evidence": [
                {
                    "id": "ev-spoof",
                    "label": "Spoofed JPG",
                    "mimeType": "image/jpeg",
                    "contentBase64": png_b64,
                }
            ]
        },
    )
    assert mismatch_resp.status_code == 400

    # 3. File exceeding 10 MB limit (multipart upload)
    oversized_bytes = b"\xff\xd8\xff\xe0" + (b"\x00" * (10 * 1024 * 1024 + 100))
    oversized_resp = client.post(
        "/api/v1/quickcheck/validate-media-upload",
        files=[("files", ("huge.jpg", oversized_bytes, "image/jpeg"))],
    )
    assert oversized_resp.status_code == 413
