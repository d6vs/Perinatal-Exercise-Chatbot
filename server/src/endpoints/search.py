"""Search endpoint — returns ranked passages extracted from the book.

This is the endpoint that powers the 'Results from Search' screen in the
client sketch: user asks a free-text question, we run the RAG retrieval
pipeline and return the top-K passages with page / chapter / sub-section
metadata so the UI can paginate through them with prev/next.
"""

import logging
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from groq import RateLimitError

from src.models import SearchRequest, SearchResponse, SearchResult
from src.services.search_service import run_search, summarise_results

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Search"])


@router.post("/search", response_model=SearchResponse, status_code=200)
async def search(
    request: SearchRequest,
    summarise: Optional[bool] = Query(
        False,
        description="If true, also generate an AI summary of the retrieved passages.",
    ),
) -> SearchResponse:
    """Run a semantic search over the indexed book and return raw passages."""
    logger.info("Search endpoint hit — q=%s", request.question[:100])

    try:
        data = run_search(request.question, top_k=request.top_k)
    except RateLimitError:
        raise HTTPException(
            status_code=429,
            detail="LLM rate limit reached. Please wait a moment and try again.",
        )

    results: list[SearchResult] = data["results"]

    summary: Optional[str] = None
    if summarise and data["is_in_domain"] and results:
        try:
            summary = summarise_results(request.question, results)
        except RateLimitError:
            # Don't fail the whole search — summary is a bonus.
            summary = None
        except Exception as exc:  # noqa: BLE001
            logger.warning("Summary generation failed (%s) — returning passages only", exc)
            summary = None

    return SearchResponse(
        question=request.question,
        processed_query=data.get("processed_query", ""),
        is_in_domain=data["is_in_domain"],
        results=results,
        summary=summary,
        total_results=len(results),
    )
