"""Saved-search endpoints — backs the 'Save' button on the Results screen."""

import logging

from fastapi import APIRouter, HTTPException

from src.models import SaveRequest, SavedItem, SavedListResponse
from src.services.saved_store import saved_store

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Saved"])


@router.get("/saved", response_model=SavedListResponse)
async def list_saved() -> SavedListResponse:
    """List every saved search, newest first."""
    items = saved_store.list_all()
    return SavedListResponse(items=items, total=len(items))


@router.post("/saved", response_model=SavedItem, status_code=201)
async def save_result(payload: SaveRequest) -> SavedItem:
    """Persist a question + one of its retrieved passages."""
    return saved_store.add(payload)


@router.delete("/saved/{saved_id}", status_code=204)
async def delete_saved(saved_id: str) -> None:
    """Remove a saved search by id."""
    ok = saved_store.delete(saved_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Saved item not found")
