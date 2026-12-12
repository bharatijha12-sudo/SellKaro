import base64
import binascii
from dataclasses import dataclass
import os
import tempfile
from typing import Literal

import cv2
import numpy as np

from app.config import Settings
from app.schemas.request import EvidenceItemInput
from app.schemas.response import FrameQualityResult

ACCEPTED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp", "video/mp4"}


class MediaValidationError(Exception):
    """Raised when uploaded evidence fails hard format, size, or decode checks."""

    def __init__(self, status_code: int, message: str):
        super().__init__(message)
        self.status_code = status_code
        self.message = message


@dataclass
class ProcessedFrame:
    evidence_id: str
    label: str
    mime_type: str
    image_bgr: np.ndarray
    quality: FrameQualityResult

    def to_jpeg_bytes(self, max_dim: int = 1280) -> bytes:
        """Encodes the frame as JPEG bytes resized within max_dim for VLM inference."""
        h, w = self.image_bgr.shape[:2]
        img = self.image_bgr
        if max(h, w) > max_dim:
            scale = max_dim / float(max(h, w))
            img = cv2.resize(
                img,
                (max(1, int(w * scale)), max(1, int(h * scale))),
                interpolation=cv2.INTER_AREA,
            )
        ok, buf = cv2.imencode(".jpg", img, [int(cv2.IMWRITE_JPEG_QUALITY), 88])
        if not ok:
            raise MediaValidationError(400, f"Failed to encode frame '{self.evidence_id}' as JPEG.")
        return buf.tobytes()


def decode_base64_bytes(content_base64: str) -> bytes:
    raw_str = content_base64.strip()
    if raw_str.startswith("data:") and ";base64," in raw_str:
        raw_str = raw_str.split(";base64,", 1)[1]
    try:
        return base64.b64decode(raw_str, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise MediaValidationError(400, f"Invalid base64 payload: {exc}") from exc


def verify_magic_bytes(raw: bytes, declared_mime: str) -> None:
    if declared_mime not in ACCEPTED_MIME_TYPES:
        raise MediaValidationError(
            415,
            f"Unsupported media type '{declared_mime}'. Allowed: JPEG, PNG, WebP, MP4.",
        )

    if declared_mime == "image/jpeg":
        if not raw.startswith(b"\xff\xd8\xff"):
            raise MediaValidationError(400, "File bytes do not match declared image/jpeg format.")
    elif declared_mime == "image/png":
        if not raw.startswith(b"\x89PNG\r\n\x1a\n"):
            raise MediaValidationError(400, "File bytes do not match declared image/png format.")
    elif declared_mime == "image/webp":
        if len(raw) < 12 or raw[:4] != b"RIFF" or raw[8:12] != b"WEBP":
            raise MediaValidationError(400, "File bytes do not match declared image/webp format.")
    elif declared_mime == "video/mp4":
        if len(raw) < 12 or raw[4:8] != b"ftyp":
            raise MediaValidationError(400, "File bytes do not match declared video/mp4 format.")


def compute_dhash(gray: np.ndarray, hash_size: int = 8) -> int:
    resized = cv2.resize(gray, (hash_size + 1, hash_size), interpolation=cv2.INTER_AREA)
    diff = resized[:, 1:] > resized[:, :-1]
    val = 0
    for bit in diff.flatten():
        val = (val << 1) | int(bool(bit))
    return val


def hamming_distance(a: int, b: int) -> int:
    return (a ^ b).bit_count()


def _decode_image_bytes(raw: bytes, evidence_id: str) -> np.ndarray:
    arr = np.frombuffer(raw, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None or img.size == 0:
        raise MediaValidationError(400, f"Could not decode image data for '{evidence_id}'.")
    return img


def _extract_mp4_keyframes(
    raw: bytes,
    evidence_id: str,
    max_keyframes: int,
) -> list[np.ndarray]:
    tmp_path = None
    cap = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tmp:
            tmp.write(raw)
            tmp_path = tmp.name

        cap = cv2.VideoCapture(tmp_path)
        if not cap.isOpened():
            raise MediaValidationError(400, f"Unable to open MP4 video '{evidence_id}'.")

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        frames: list[np.ndarray] = []

        if total_frames > 0:
            step = max(1, total_frames // max_keyframes)
            indices = [min(total_frames - 1, i * step) for i in range(max_keyframes)]
            seen_idx: set[int] = set()
            for idx in indices:
                if idx in seen_idx:
                    continue
                seen_idx.add(idx)
                cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
                ok, frame = cap.read()
                if ok and frame is not None and frame.size > 0:
                    frames.append(frame)
        else:
            for _ in range(max_keyframes):
                ok, frame = cap.read()
                if not ok or frame is None or frame.size == 0:
                    break
                frames.append(frame)

        if not frames:
            raise MediaValidationError(400, f"No readable video frames found in '{evidence_id}'.")
        return frames
    finally:
        if cap is not None:
            cap.release()
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)


def _evaluate_bgr_frame(
    *,
    evidence_id: str,
    label: str,
    mime_type: str,
    file_size_bytes: int,
    image_bgr: np.ndarray,
    seen_hashes: list[tuple[str, int]],
    settings: Settings,
) -> FrameQualityResult:
    height, width = image_bgr.shape[:2]
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    hsv = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2HSV)

    blur_score = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    brightness_mean = float(np.mean(gray))

    # Specular glare: bright (V > 240) and desaturated/washed-out (S < 30)
    glare_mask = (hsv[:, :, 1] < 30) & (hsv[:, :, 2] > 240)
    glare_ratio = float(np.count_nonzero(glare_mask)) / float(gray.size)

    warnings: list[str] = []
    score = 1.0

    low_res = width < settings.min_image_width or height < settings.min_image_height
    if low_res:
        score -= 0.35
        warnings.append(
            f"Resolution {width}x{height} is below minimum {settings.min_image_width}x{settings.min_image_height}."
        )

    is_blurry = blur_score < settings.min_blur_laplacian_var
    if is_blurry:
        score -= 0.40
        warnings.append(
            f"Image appears blurry (Laplacian variance {blur_score:.1f} < {settings.min_blur_laplacian_var:.1f})."
        )

    exposure_issue: Literal["none", "too_dark", "overexposed"] = "none"
    if brightness_mean < settings.min_brightness:
        exposure_issue = "too_dark"
        score -= 0.35
        warnings.append(f"Image is underexposed/too dark (mean brightness {brightness_mean:.1f}).")
    elif brightness_mean > settings.max_brightness:
        exposure_issue = "overexposed"
        score -= 0.35
        warnings.append(f"Image is overexposed (mean brightness {brightness_mean:.1f}).")

    has_glare = glare_ratio > settings.max_glare_ratio
    if has_glare:
        score -= 0.30
        warnings.append(
            f"Specular glare covers {glare_ratio * 100:.1f}% of frame (threshold {settings.max_glare_ratio * 100:.1f}%)."
        )

    dhash = compute_dhash(gray)
    duplicate_of: str | None = None
    for prev_id, prev_hash in seen_hashes:
        if hamming_distance(dhash, prev_hash) <= 4:
            duplicate_of = prev_id
            break
    seen_hashes.append((evidence_id, dhash))

    is_duplicate = duplicate_of is not None
    if is_duplicate:
        score -= 0.20
        warnings.append(f"Frame is visually duplicate/near-identical to '{duplicate_of}'.")

    quality_score = round(max(0.0, min(1.0, score)), 4)
    passed = (
        not low_res
        and not is_blurry
        and exposure_issue == "none"
        and not has_glare
        and not is_duplicate
    )

    return FrameQualityResult(
        evidence_id=evidence_id,
        label=label,
        mime_type=mime_type,
        width=width,
        height=height,
        file_size_bytes=file_size_bytes,
        quality_score=quality_score,
        blur_score=round(blur_score, 2),
        brightness_mean=round(brightness_mean, 2),
        glare_ratio=round(glare_ratio, 4),
        is_blurry=is_blurry,
        exposure_issue=exposure_issue,
        has_glare=has_glare,
        is_duplicate=is_duplicate,
        duplicate_of=duplicate_of,
        passed=passed,
        warnings=warnings,
    )


def process_evidence_items(
    items: list[EvidenceItemInput],
    settings: Settings,
) -> list[ProcessedFrame]:
    """Validates, decodes, and runs OpenCV quality diagnostics on all submitted evidence."""
    processed: list[ProcessedFrame] = []
    seen_hashes: list[tuple[str, int]] = []

    for item in items:
        raw = decode_base64_bytes(item.content_base64)
        validate_raw_media(raw=raw, mime_type=item.mime_type, evidence_id=item.id, settings=settings)

        if item.mime_type == "video/mp4":
            keyframes = _extract_mp4_keyframes(
                raw=raw,
                evidence_id=item.id,
                max_keyframes=settings.max_video_keyframes,
            )
            for idx, frame in enumerate(keyframes, start=1):
                frame_id = f"{item.id}#frame-{idx}"
                quality = _evaluate_bgr_frame(
                    evidence_id=frame_id,
                    label=f"{item.label} (Keyframe {idx})",
                    mime_type=item.mime_type,
                    file_size_bytes=len(raw),
                    image_bgr=frame,
                    seen_hashes=seen_hashes,
                    settings=settings,
                )
                processed.append(
                    ProcessedFrame(
                        evidence_id=frame_id,
                        label=quality.label,
                        mime_type=item.mime_type,
                        image_bgr=frame,
                        quality=quality,
                    )
                )
        else:
            img = _decode_image_bytes(raw, item.id)
            quality = _evaluate_bgr_frame(
                evidence_id=item.id,
                label=item.label,
                mime_type=item.mime_type,
                file_size_bytes=len(raw),
                image_bgr=img,
                seen_hashes=seen_hashes,
                settings=settings,
            )
            processed.append(
                ProcessedFrame(
                    evidence_id=item.id,
                    label=item.label,
                    mime_type=item.mime_type,
                    image_bgr=img,
                    quality=quality,
                )
            )

    return processed


def validate_raw_media(
    *,
    raw: bytes,
    mime_type: str,
    evidence_id: str,
    settings: Settings,
) -> None:
    if len(raw) == 0:
        raise MediaValidationError(400, f"Evidence item '{evidence_id}' is empty.")
    if len(raw) > settings.max_evidence_bytes:
        raise MediaValidationError(
            413,
            f"Evidence item '{evidence_id}' exceeds {settings.max_evidence_file_mb} MB limit.",
        )
    verify_magic_bytes(raw, mime_type)
