from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    """Base model accepting both snake_case and camelCase inputs."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        extra="forbid",
    )


ProductCategory = Literal[
    "Smartphones",
    "Laptops",
    "Tablets",
    "Smartwatches",
    "Earbuds and headphones",
    "Cameras",
    "Gaming consoles",
    "Speakers",
    "Monitors",
    "Computer accessories",
    "Audio & Studio",
]

ProductCondition = Literal["Like New", "Very Good", "Good", "Fair"]

ChecklistStatus = Literal["Pass", "Issue Noted", "Not Checked"]

AcceptedMimeType = Literal["image/jpeg", "image/png", "image/webp", "video/mp4"]


class SellerDeclaredInput(CamelModel):
    condition: ProductCondition
    known_defects: list[str] = Field(default_factory=list)
    accessories: list[str] = Field(default_factory=list)
    summary: str = ""


class SellerTestedItemInput(CamelModel):
    id: str = Field(..., min_length=1)
    label: str = Field(..., min_length=1)
    status: ChecklistStatus
    notes: str = ""


class SellerTestedInput(CamelModel):
    checklist: list[SellerTestedItemInput] = Field(default_factory=list)


class EvidenceItemInput(CamelModel):
    id: str = Field(..., min_length=1)
    label: str = Field(..., min_length=1)
    mime_type: AcceptedMimeType
    content_base64: str = Field(..., min_length=1)
    captured_source: str = "Seller-uploaded photo"


class QuickCheckRequest(CamelModel):
    listing_id: str = Field(..., min_length=1)
    report_id: Optional[str] = None
    category: ProductCategory
    brand: str = Field(..., min_length=1)
    model: str = Field(..., min_length=1)
    variant: str = ""
    seller_declared: SellerDeclaredInput
    seller_tested: SellerTestedInput = Field(default_factory=SellerTestedInput)
    evidence: list[EvidenceItemInput] = Field(..., min_length=1, max_length=8)


class MediaValidationRequest(CamelModel):
    evidence: list[EvidenceItemInput] = Field(..., min_length=1, max_length=8)
