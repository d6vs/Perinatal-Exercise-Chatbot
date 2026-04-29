"""Health check endpoint."""

import logging

from fastapi import APIRouter

from src.app.config import api_settings
from src.models import HealthResponse

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Health check endpoint.

    Returns:
        HealthResponse with service status
    """
    return HealthResponse(
        status="healthy",
        version=api_settings.version,
        services={
            "server": "ok",
        },
    )
