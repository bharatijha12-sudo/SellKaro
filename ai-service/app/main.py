from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.api.routes import router
from app.config import get_settings
from app.pipeline.media_processor import MediaValidationError


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Hybrid OpenCV + interchangeable Vision AI QuickCheck microservice for SellKaro.",
    )

    @app.exception_handler(MediaValidationError)
    async def media_validation_exception_handler(_: Request, exc: MediaValidationError):
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})

    app.include_router(router)
    return app


app = create_app()
