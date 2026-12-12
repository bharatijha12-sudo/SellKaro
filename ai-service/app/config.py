from functools import lru_cache
from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings for the SellKaro AI QuickCheck microservice."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "SellKaro AI QuickCheck Service"
    app_version: str = "0.1.0"
    app_env: str = "development"
    log_level: str = "INFO"

    # Interchangeable vision provider selector
    vision_provider: Literal["offline_fallback", "gemini"] = "offline_fallback"

    # Gemini Vision API configuration (read strictly from env)
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    gemini_timeout_seconds: float = 20.0
    gemini_api_base_url: str = "https://generativelanguage.googleapis.com/v1beta"

    # Media upload and OpenCV quality thresholds (aligned with frontend constants.ts)
    max_evidence_file_mb: int = 10
    max_evidence_items: int = 8
    min_image_width: int = 320
    min_image_height: int = 240
    min_blur_laplacian_var: float = 80.0
    min_brightness: float = 40.0
    max_brightness: float = 225.0
    max_glare_ratio: float = 0.18
    max_video_keyframes: int = 4

    # Deterministic confidence & human-review thresholds
    high_confidence_threshold: float = 0.75
    min_quality_for_high_confidence: float = 0.60

    @property
    def max_evidence_bytes(self) -> int:
        return self.max_evidence_file_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
