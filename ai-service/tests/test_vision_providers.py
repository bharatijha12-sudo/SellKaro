import asyncio
import json
import httpx
import pytest

from app.config import Settings
from app.pipeline.media_processor import process_evidence_items
from app.providers.base import InvalidProviderResponseError, VisionProviderError
from app.providers.factory import create_vision_provider
from app.providers.gemini_provider import GeminiVisionProvider
from app.providers.offline_provider import OfflineFallbackProvider
from app.schemas.request import EvidenceItemInput, QuickCheckRequest
from tests.test_media_processor import _encode_image, make_sharp_device_image


def _sample_request() -> QuickCheckRequest:
    b64 = _encode_image(make_sharp_device_image(), ".jpg")
    return QuickCheckRequest.model_validate(
        {
            "listingId": "SK-P-1042",
            "category": "Smartphones",
            "brand": "Apple",
            "model": "iPhone 15 Pro",
            "variant": "256GB",
            "sellerDeclared": {
                "condition": "Very Good",
                "knownDefects": ["2mm scuff on lower rail"],
                "accessories": ["USB-C cable"],
                "summary": "Single-owner device",
            },
            "evidence": [
                {
                    "id": "ev-1",
                    "label": "Front screen",
                    "mimeType": "image/jpeg",
                    "contentBase64": b64,
                }
            ],
        }
    )


def test_factory_selects_offline_when_gemini_key_missing():
    settings = Settings(vision_provider="gemini", gemini_api_key="")
    provider = create_vision_provider(settings)
    assert isinstance(provider, OfflineFallbackProvider)


def test_offline_fallback_never_invents_observations():
    req = _sample_request()
    frames = process_evidence_items(req.evidence, Settings())
    provider = OfflineFallbackProvider()
    analysis = asyncio.run(provider.analyze_evidence(req, frames))
    assert analysis.used_fallback is True
    assert analysis.ocr_readable is False
    assert all(f.uncertain is True for f in analysis.findings)
    assert analysis.findings[0].evidence_ids == ["ev-1"]


def test_gemini_provider_parses_grounded_response_with_mock_transport():
    gemini_payload = {
        "candidates": [
            {
                "content": {
                    "parts": [
                        {
                            "text": json.dumps(
                                {
                                    "ocrExtracted": {
                                        "ModelTextOCR": "iPhone 15 Pro 256GB",
                                    },
                                    "ocrReadable": True,
                                    "visibleComponents": ["front display", "titanium frame"],
                                    "visibleAccessories": ["USB-C cable"],
                                    "missingDeclaredAccessories": [],
                                    "findings": [
                                        {
                                            "id": "ai-1",
                                            "area": "Model & Storage Consistency",
                                            "observation": "About screen text matches declared iPhone 15 Pro 256GB.",
                                            "modelConfidence": 0.91,
                                            "uncertain": False,
                                            "mismatchDetected": False,
                                            "evidenceIds": ["ev-1"],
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

    transport = httpx.MockTransport(lambda req: httpx.Response(200, json=gemini_payload))
    req = _sample_request()
    frames = process_evidence_items(req.evidence, Settings())
    settings = Settings(vision_provider="gemini", gemini_api_key="test-key")

    async def run():
        async with httpx.AsyncClient(transport=transport) as client:
            provider = GeminiVisionProvider(settings, http_client=client)
            return await provider.analyze_evidence(req, frames)

    analysis = asyncio.run(run())
    assert analysis.provider_name == "gemini"
    assert analysis.used_fallback is False
    assert analysis.ocr_extracted["ModelTextOCR"] == "iPhone 15 Pro 256GB"
    assert analysis.findings[0].model_confidence == 0.91


def test_gemini_provider_rejects_hallucinated_evidence_id_and_forbidden_claims():
    bad_payload = {
        "candidates": [
            {
                "content": {
                    "parts": [
                        {
                            "text": json.dumps(
                                {
                                    "ocrExtracted": {},
                                    "ocrReadable": True,
                                    "findings": [
                                        {
                                            "id": "ai-1",
                                            "area": "Internal Board",
                                            "observation": "Unit is defect-free and motherboard is healthy.",
                                            "modelConfidence": 0.95,
                                            "uncertain": False,
                                            "mismatchDetected": False,
                                            "evidenceIds": ["ev-fake-999"],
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

    transport = httpx.MockTransport(lambda req: httpx.Response(200, json=bad_payload))
    req = _sample_request()
    frames = process_evidence_items(req.evidence, Settings())
    settings = Settings(vision_provider="gemini", gemini_api_key="test-key")

    async def run():
        async with httpx.AsyncClient(transport=transport) as client:
            provider = GeminiVisionProvider(settings, http_client=client)
            return await provider.analyze_evidence(req, frames)

    with pytest.raises(InvalidProviderResponseError):
        asyncio.run(run())


def test_gemini_provider_raises_on_http_error():
    transport = httpx.MockTransport(lambda req: httpx.Response(503, text="Service unavailable"))
    req = _sample_request()
    frames = process_evidence_items(req.evidence, Settings())
    settings = Settings(vision_provider="gemini", gemini_api_key="test-key")

    async def run():
        async with httpx.AsyncClient(transport=transport) as client:
            provider = GeminiVisionProvider(settings, http_client=client)
            return await provider.analyze_evidence(req, frames)

    with pytest.raises(VisionProviderError):
        asyncio.run(run())
