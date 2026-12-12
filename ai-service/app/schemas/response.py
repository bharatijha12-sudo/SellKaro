from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelResponseModel(BaseModel):
    """Base response model serializing cleanly to frontend camelCase JSON."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        protected_namespaces=(),
    )

    def model_dump(self, **kwargs):
        kwargs.setdefault("by_alias", True)
        return super().model_dump(**kwargs)

    def model_dump_json(self, **kwargs):
        kwargs.setdefault("by_alias", True)
        return super().model_dump_json(**kwargs)


ConfidenceLabel = Literal["High Confidence", "Uncertain — Needs Human Review"]
RecommendedReportStatus = Literal["Active", "Human Review"]


class AiObservationItem(CamelResponseModel):
    """Mirrors frontend/src/types/report.ts AiObservationItem with evidence traceability."""

    id: str
    area: str
    observation: str
    confidence_label: ConfidenceLabel
    mismatch_flagged: bool
    confidence_score: float = Field(..., ge=0.0, le=1.0)
    evidence_ids: list[str] = Field(default_factory=list)


class FrameQualityResult(CamelResponseModel):
    evidence_id: str
    label: str
    mime_type: str
    width: int
    height: int
    file_size_bytes: int
    quality_score: float = Field(..., ge=0.0, le=1.0)
    blur_score: float = Field(..., ge=0.0)
    brightness_mean: float = Field(..., ge=0.0, le=255.0)
    glare_ratio: float = Field(..., ge=0.0, le=1.0)
    is_blurry: bool
    exposure_issue: Literal["none", "too_dark", "overexposed"]
    has_glare: bool
    is_duplicate: bool
    duplicate_of: str | None = None
    passed: bool
    warnings: list[str] = Field(default_factory=list)


class ProviderMetadata(CamelResponseModel):
    provider_name: str
    model_id: str
    used_fallback: bool
    analysis_timestamp: datetime


class MediaValidationResponse(CamelResponseModel):
    all_passed: bool
    passed_count: int
    total_count: int
    frames: list[FrameQualityResult]


class QuickCheckResponse(CamelResponseModel):
    """Frontend-compatible QuickCheck output aligned with ConditionReport.aiObservation."""

    disclaimer: str
    ocr_extracted: dict[str, str] = Field(default_factory=dict)
    findings: list[AiObservationItem] = Field(default_factory=list)
    requires_human_review: bool
    recommended_report_status: RecommendedReportStatus
    review_reasons: list[str] = Field(default_factory=list)
    unverified_items: list[str] = Field(default_factory=list)
    media_quality: list[FrameQualityResult] = Field(default_factory=list)
    provider_metadata: ProviderMetadata


class HealthResponse(CamelResponseModel):
    status: Literal["ok"]
    service: str
    version: str
    vision_provider: str
    gemini_configured: bool
    opencv_available: bool
