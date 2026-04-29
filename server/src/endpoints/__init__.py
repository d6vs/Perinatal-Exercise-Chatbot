"""Initialize endpoints module."""

from src.endpoints.chat import router as chat_router
from src.endpoints.health import router as health_router
from src.endpoints.ingest import router as ingest_router
from src.endpoints.meta import router as meta_router
from src.endpoints.saved import router as saved_router
from src.endpoints.search import router as search_router

__all__ = [
    "chat_router",
    "health_router",
    "ingest_router",
    "meta_router",
    "saved_router",
    "search_router",
]
