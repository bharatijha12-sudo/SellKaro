import base64
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.config import Settings, get_settings
from app.pipeline.media_processor import ACCEPTED_MIME_TYPES, MediaValidationError, process_evidence_items
from app.pipeline.orchestrator import run_quickcheck
from app.providers.base import VisionProvider
from app.providers.factory import create_vision_provider
from app.schemas.request import EvidenceItemInput, MediaValidationRequest, QuickCheckRequest
from app.schemas.response import (
    HealthResponse,
    MediaValidationResponse,
    QuickCheckResponse,
)

router = APIRouter()


def get_vision_provider(settings: Settings = Depends(get_settings)) -> VisionProvider:
    return create_vision_provider(settings)


def _opencv_installed() -> bool:
    try:
        import cv2  # noqa: F401
        return True
    except ImportError:
        return False


@router.get("/health", response_model=HealthResponse, response_model_by_alias=True)
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        vision_provider=settings.vision_provider,
        gemini_configured=bool(settings.gemini_api_key.strip()),
        opencv_available=_opencv_installed(),
    )


@router.post(
    "/api/v1/quickcheck/validate-media",
    response_model=MediaValidationResponse,
    response_model_by_alias=True,
)
def validate_media(
    payload: MediaValidationRequest,
    settings: Settings = Depends(get_settings),
) -> MediaValidationResponse:
    frames = process_evidence_items(payload.evidence, settings)
    qualities = [f.quality for f in frames]
    passed_count = sum(1 for q in qualities if q.passed)
    return MediaValidationResponse(
        all_passed=passed_count == len(qualities),
        passed_count=passed_count,
        total_count=len(qualities),
        frames=qualities,
    )


@router.post(
    "/api/v1/quickcheck/validate-media-upload",
    response_model=MediaValidationResponse,
    response_model_by_alias=True,
)
async def validate_media_upload(
    files: list[UploadFile] = File(...),
    settings: Settings = Depends(get_settings),
) -> MediaValidationResponse:
    if not files or len(files) > settings.max_evidence_items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Provide between 1 and {settings.max_evidence_items} media files.",
        )
    items: list[EvidenceItemInput] = []
    for idx, upload in enumerate(files, start=1):
        content_type = upload.content_type or ""
        if content_type not in ACCEPTED_MIME_TYPES:
            raise MediaValidationError(
                415,
                f"Unsupported media type '{content_type or 'unknown'}'. Allowed: JPEG, PNG, WebP, MP4.",
            )
        raw = await upload.read()
        if len(raw) > settings.max_evidence_bytes:
            raise MediaValidationError(
                413,
                f"File '{upload.filename or idx}' exceeds {settings.max_evidence_file_mb} MB limit.",
            )
        items.append(
            EvidenceItemInput(
                id=f"upload-{idx}",
                label=upload.filename or f"Evidence {idx}",
                mime_type=content_type,  # type: ignore[arg-type]
                content_base64=base64.b64encode(raw).decode("ascii"),
            )
        )
    frames = process_evidence_items(items, settings)
    qualities = [f.quality for f in frames]
    passed_count = sum(1 for q in qualities if q.passed)
    return MediaValidationResponse(
        all_passed=passed_count == len(qualities),
        passed_count=passed_count,
        total_count=len(qualities),
        frames=qualities,
    )


@router.post(
    "/api/v1/quickcheck/analyze",
    response_model=QuickCheckResponse,
    response_model_by_alias=True,
)
async def analyze_quickcheck(
    payload: QuickCheckRequest,
    settings: Settings = Depends(get_settings),
    provider: VisionProvider = Depends(get_vision_provider),
) -> QuickCheckResponse:
    return await run_quickcheck(request=payload, provider=provider, settings=settings)
