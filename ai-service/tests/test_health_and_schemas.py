from datetime import datetime, timezone
from fastapi.testclient import TestClient

from app.main import create_app
from app.schemas.request import QuickCheckRequest
from app.schemas.response import AiObservationItem, ProviderMetadata, QuickCheckResponse


def test_health_endpoint_returns_camel_case():
    client = TestClient(create_app())
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert "visionProvider" in body
    assert "geminiConfigured" in body
    assert "opencvAvailable" in body


def test_request_schema_accepts_both_camel_and_snake_case():
    req = QuickCheckRequest.model_validate(
        {
            "listingId": "SK-P-1042",
            "category": "Smartphones",
            "brand": "Apple",
            "model": "iPhone 15 Pro",
            "sellerDeclared": {
                "condition": "Very Good",
                "knownDefects": ["2mm scuff"],
                "accessories": ["USB-C cable"],
                "summary": "Clean device",
            },
            "evidence": [
                {
                    "id": "ev-1",
                    "label": "Rear frame",
                    "mimeType": "image/jpeg",
                    "contentBase64": "dGVzdA==",
                }
            ],
        }
    )
    assert req.listing_id == "SK-P-1042"
    assert req.seller_declared.condition == "Very Good"


def test_response_schema_serializes_frontend_camel_case_keys():
    resp = QuickCheckResponse(
        disclaimer="AI limitation notice",
        ocr_extracted={"ModelTextOCR": "iPhone 15 Pro"},
        findings=[
            AiObservationItem(
                id="ai-1",
                area="Visible Frame Surface",
                observation="Minor scuff observed on lower rail.",
                confidence_label="High Confidence",
                mismatch_flagged=False,
                confidence_score=0.88,
                evidence_ids=["ev-1"],
            )
        ],
        requires_human_review=False,
        recommended_report_status="Active",
        review_reasons=[],
        unverified_items=["Internal motherboard condition"],
        media_quality=[],
        provider_metadata=ProviderMetadata(
            provider_name="offline_fallback",
            model_id="deterministic-v1",
            used_fallback=True,
            analysis_timestamp=datetime.now(timezone.utc),
        ),
    )
    dumped = resp.model_dump()
    assert set(dumped.keys()) == {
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
    assert dumped["findings"][0]["confidenceLabel"] == "High Confidence"
    assert dumped["findings"][0]["mismatchFlagged"] is False
