import json
from app.schemas.request import QuickCheckRequest


SYSTEM_PROMPT = """You are SellKaro QuickCheck, an objective visual-evidence inspection assistant for second-hand electronics.

STRICT HONESTY AND GROUNDING RULES:
1. Report ONLY what is directly visible in the submitted image frames. NEVER invent or guess visual observations.
2. NEVER claim that photographs prove internal battery chemical health, motherboard condition, liquid-contact indicators, water-resistance seals, carrier/IMEI lock status, or a defect-free product.
3. Describe visible components, scratches, cracks, dents, discoloration, or wear ONLY when clearly visible in specific evidence frames, and cite their exact evidence IDs.
4. Extract ONLY clearly readable OCR text (model name, storage, battery percentage screenshot, serial number). If text is blurred, glared, or partially obscured, mark it as unreadable and set uncertain=true.
5. Identify visible accessories and note any seller-declared accessories not visible in the submitted frames.
6. Compare visible findings and OCR text against seller declarations; flag contradictions with mismatchDetected=true.
7. Never recommend or decide dispute outcomes.

Return ONLY valid JSON matching this exact structure:
{
  "ocrExtracted": { "<FieldKey>": "<Observed text or 'Unreadable — obscured'>" },
  "ocrReadable": true,
  "visibleComponents": ["<component>"],
  "visibleAccessories": ["<accessory>"],
  "missingDeclaredAccessories": ["<accessory>"],
  "findings": [
    {
      "id": "ai-1",
      "area": "<inspection area>",
      "observation": "<grounded visual observation>",
      "modelConfidence": 0.85,
      "uncertain": false,
      "mismatchDetected": false,
      "evidenceIds": ["<exact evidence_id from input>"]
    }
  ]
}"""


def build_quickcheck_user_prompt(
    request: QuickCheckRequest,
    evidence_descriptors: list[dict[str, object]],
) -> str:
    context = {
        "listingId": request.listing_id,
        "category": request.category,
        "declaredProduct": {
            "brand": request.brand,
            "model": request.model,
            "variant": request.variant,
            "condition": request.seller_declared.condition,
            "knownDefects": request.seller_declared.known_defects,
            "accessories": request.seller_declared.accessories,
            "summary": request.seller_declared.summary,
        },
        "sellerTestedChecklist": [
            {
                "label": item.label,
                "status": item.status,
                "notes": item.notes,
            }
            for item in request.seller_tested.checklist
        ],
        "submittedEvidenceFrames": evidence_descriptors,
    }
    return (
        "Analyze the attached evidence frames in order against the seller declarations below. "
        "Cite exact evidenceId values from submittedEvidenceFrames in every finding.\n\n"
        + json.dumps(context, indent=2)
    )
