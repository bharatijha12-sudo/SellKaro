from app.config import Settings
from app.providers.base import VisionProvider
from app.providers.gemini_provider import GeminiVisionProvider
from app.providers.offline_provider import OfflineFallbackProvider


def create_vision_provider(settings: Settings) -> VisionProvider:
    """Returns the configured VisionProvider, or honest offline fallback if unconfigured."""
    if settings.vision_provider == "gemini":
        if settings.gemini_api_key.strip():
            return GeminiVisionProvider(settings)
        return OfflineFallbackProvider(
            reason="VISION_PROVIDER=gemini selected but GEMINI_API_KEY is unset; routed to offline fallback."
        )
    return OfflineFallbackProvider()
