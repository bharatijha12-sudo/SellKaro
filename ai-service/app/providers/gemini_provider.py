import base64
import json
import httpx

from app.config import Settings
from app.pipeline.media_processor import ProcessedFrame
from app.providers.base import (
    InvalidProviderResponseError,
    ProviderAnalysis,
    VisionProvider,
    VisionProviderError,
    validate_provider_analysis,
)
from app.schemas.request import QuickCheckRequest
from app.utils.prompts import SYSTEM_PROMPT, build_quickcheck_user_prompt


class GeminiVisionProvider(VisionProvider):
    """Gemini Vision API adapter using structured JSON output and strict grounding."""

    name = "gemini"

    def __init__(self, settings: Settings, http_client: httpx.AsyncClient | None = None):
        self.settings = settings
        self.model_id = settings.gemini_model
        self._http_client = http_client

    async def analyze_evidence(
        self,
        request: QuickCheckRequest,
        frames: list[ProcessedFrame],
    ) -> ProviderAnalysis:
        api_key = self.settings.gemini_api_key.strip()
        if not api_key:
            raise VisionProviderError("GEMINI_API_KEY is not configured.")

        evidence_descriptors = [
            {
                "evidenceId": f.evidence_id,
                "label": f.label,
                "qualityPassed": f.quality.passed,
                "qualityWarnings": f.quality.warnings,
            }
            for f in frames
        ]

        parts: list[dict] = [
            {
                "text": build_quickcheck_user_prompt(request, evidence_descriptors),
            }
        ]
        for frame in frames:
            jpeg_bytes = frame.to_jpeg_bytes()
            parts.append({"text": f"[Frame {frame.evidence_id}: {frame.label}]"})
            parts.append(
                {
                    "inline_data": {
                        "mime_type": "image/jpeg",
                        "data": base64.b64encode(jpeg_bytes).decode("ascii"),
                    }
                }
            )

        body = {
            "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": {
                "temperature": 0.1,
                "responseMimeType": "application/json",
            },
        }

        url = (
            f"{self.settings.gemini_api_base_url.rstrip('/')}/models/"
            f"{self.settings.gemini_model}:generateContent"
        )

        try:
            if self._http_client is not None:
                response = await self._http_client.post(
                    url,
                    params={"key": api_key},
                    json=body,
                    timeout=self.settings.gemini_timeout_seconds,
                )
            else:
                async with httpx.AsyncClient(timeout=self.settings.gemini_timeout_seconds) as client:
                    response = await client.post(url, params={"key": api_key}, json=body)
        except httpx.HTTPError as exc:
            raise VisionProviderError(f"Gemini API transport failure: {exc}") from exc

        if response.status_code >= 400:
            raise VisionProviderError(
                f"Gemini API returned HTTP {response.status_code}: {response.text[:300]}"
            )

        try:
            payload = response.json()
            text_blob = payload["candidates"][0]["content"]["parts"][0]["text"]
            parsed_json = json.loads(text_blob)
        except (KeyError, IndexError, TypeError, json.JSONDecodeError) as exc:
            raise InvalidProviderResponseError(
                f"Gemini API response did not contain valid structured JSON: {exc}"
            ) from exc

        return validate_provider_analysis(
            raw_payload=parsed_json,
            valid_evidence_ids=[f.evidence_id for f in frames],
            provider_name=self.name,
            model_id=self.model_id,
            used_fallback=False,
        )
