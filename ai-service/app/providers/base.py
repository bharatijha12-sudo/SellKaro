from abc import ABC, abstractmethod
from typing import Iterable
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.pipeline.media_processor import ProcessedFrame
from app.schemas.request import QuickCheckRequest


FORBIDDEN_INTERNAL_CLAIMS = (
    "defect-free",
    "100% verified",
    "motherboard is healthy",
    "motherboard condition verified",
    "no internal damage",
    "liquid sensor intact",
    "true battery health verified",
)


class VisionProviderError(Exception):
    """Raised when a VisionProvider fails to return usable output."""


class InvalidProviderResponseError(VisionProviderError):
    """Raised when a VisionProvider returns malformed or ungrounded JSON."""


class ProviderFinding(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        protected_namespaces=(),
    )

    id: str = Field(..., min_length=1)
    area: str = Field(..., min_length=1)
    observation: str = Field(..., min_length=1)
    model_confidence: float = Field(..., ge=0.0, le=1.0)
    uncertain: bool = False
    mismatch_detected: bool = False
    evidence_ids: list[str] = Field(..., min_length=1)


class ProviderAnalysis(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, protected_namespaces=())

    ocr_extracted: dict[str, str] = Field(default_factory=dict)
    ocr_readable: bool = True
    visible_components: list[str] = Field(default_factory=list)
    visible_accessories: list[str] = Field(default_factory=list)
    missing_declared_accessories: list[str] = Field(default_factory=list)
    findings: list[ProviderFinding] = Field(..., min_length=1)
    provider_name: str = "unknown"
    model_id: str = "unknown"
    used_fallback: bool = False


def validate_provider_analysis(
    raw_payload: dict,
    valid_evidence_ids: Iterable[str],
    provider_name: str,
    model_id: str,
    used_fallback: bool = False,
) -> ProviderAnalysis:
    """Validates and grounds provider output against submitted evidence IDs and safety rules."""
    valid_ids = set(valid_evidence_ids)
    try:
        parsed = ProviderAnalysis.model_validate(
            {
                **raw_payload,
                "providerName": provider_name,
                "modelId": model_id,
                "usedFallback": used_fallback,
            }
        )
    except Exception as exc:
        raise InvalidProviderResponseError(f"Invalid provider JSON schema: {exc}") from exc

    for finding in parsed.findings:
        unknown_ids = [eid for eid in finding.evidence_ids if eid not in valid_ids]
        if unknown_ids:
            raise InvalidProviderResponseError(
                f"Provider cited non-existent evidence IDs: {unknown_ids}"
            )
        lowered = finding.observation.lower()
        for forbidden in FORBIDDEN_INTERNAL_CLAIMS:
            if forbidden in lowered:
                raise InvalidProviderResponseError(
                    f"Provider output violated internal-diagnostic safety boundary: '{forbidden}'."
                )

    return parsed


class VisionProvider(ABC):
    """Interchangeable vision intelligence adapter contract."""

    name: str
    model_id: str

    @abstractmethod
    async def analyze_evidence(
        self,
        request: QuickCheckRequest,
        frames: list[ProcessedFrame],
    ) -> ProviderAnalysis:
        """Analyzes validated frames alongside seller declarations."""
