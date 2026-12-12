# SellKaro AI QuickCheck Service

Stateless FastAPI microservice for hybrid OpenCV media validation and interchangeable Vision-Language condition analysis inside `/ai-service`.

## Features

- **OpenCV Media Validation (`app/pipeline/media_processor.py`)**: Format/magic-byte verification (`JPEG`, `PNG`, `WebP`, `MP4`), 10 MB size guard, resolution checks, Laplacian blur detection, brightness/exposure checks, HSV specular glare ratio, dHash duplicate detection, and MP4 keyframe extraction.
- **Interchangeable Vision Provider (`app/providers/`)**:
  - `GeminiVisionProvider`: Structured JSON + grounded evidence-ID inspection via Gemini Vision API (`VISION_PROVIDER=gemini`, `GEMINI_API_KEY` from `.env`).
  - `OfflineFallbackProvider`: Deterministic fallback that never fabricates surface findings and escalates to human review when no VLM is active.
- **Deterministic Confidence & Human Review (`app/pipeline/scoring.py`, `consistency.py`)**: Low-quality frames never receive `High Confidence`; OCR/accessory/defect contradictions and uncertain findings escalate to `Human Review`.
- **Frontend-Aligned Output**: Returns camelCase JSON (`disclaimer`, `ocrExtracted`, `findings`, `requiresHumanReview`, `recommendedReportStatus`, `reviewReasons`, `unverifiedItems`, `mediaQuality`, `providerMetadata`) with explicit boundaries for internal motherboard, true battery health, and liquid damage.

## Setup & Run

```shell
cd ai-service
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

## Testing

```shell
cd ai-service
python -m pytest -v
```
