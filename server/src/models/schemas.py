"""Pydantic schemas for API requests and responses."""

from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


# ===========================================================================
# Chat (AI-summarised answer) — kept for the optional AI summary feature
# ===========================================================================


class ChatRequest(BaseModel):
    """Request model for the book chat endpoint."""

    question: str
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    """Response model for the book chat endpoint."""

    answer: str
    citations: List[Dict[str, Any]] = []
    is_in_domain: bool
    context_used: bool
    session_id: Optional[str] = None


# ===========================================================================
# Search — raw passages extracted from the book (the sketch flow)
# ===========================================================================


class SearchRequest(BaseModel):
    """Request model for the book search endpoint."""

    question: str = Field(..., min_length=1, description="Free-text user query")
    top_k: Optional[int] = Field(
        None,
        ge=1,
        le=20,
        description="How many passages to return. Falls back to server default.",
    )


class SearchResult(BaseModel):
    """A single passage retrieved from the book.

    Mirrors the 'Results from Search' card in the client sketch:
    extracted text + page + chapter + sub-section + rank order.
    """

    rank: int = Field(..., description="1-based rank within the result set")
    text: str = Field(..., description="Text extracted from the book")
    score: float = Field(..., description="Similarity score (0-1, higher is better)")
    book_title: str = Field("", description="Title of the source book")
    page: Optional[str] = Field(None, description="Page number / label")
    chapter: Optional[str] = Field(None, description="Chapter name or number")
    subsection: Optional[str] = Field(None, description="Sub-section / heading")
    source_id: str = Field("", description="Chunk ID in the vector store")


class SearchResponse(BaseModel):
    """Response model for the book search endpoint."""

    question: str
    processed_query: str = ""
    is_in_domain: bool
    results: List[SearchResult] = []
    summary: Optional[str] = Field(
        None,
        description="Optional AI-generated summary of the retrieved passages",
    )
    total_results: int = 0


# ===========================================================================
# Saved searches
# ===========================================================================


class SaveRequest(BaseModel):
    """Request model for saving a search result."""

    question: str
    result: SearchResult
    note: Optional[str] = Field(None, description="Optional user note")


class SavedItem(BaseModel):
    """A persisted saved search record."""

    id: str
    question: str
    result: SearchResult
    note: Optional[str] = None
    saved_at: str  # ISO-8601 timestamp


class SavedListResponse(BaseModel):
    """Response model for listing saved searches."""

    items: List[SavedItem] = []
    total: int = 0


# ===========================================================================
# Meta / health
# ===========================================================================


class HealthResponse(BaseModel):
    """Response model for the health check endpoint."""

    status: str
    version: str
    services: Dict[str, Any]


class BookMetaResponse(BaseModel):
    """Public information about the indexed book, shown on the landing page."""

    title: str
    authors: List[str] = []
    references: List[str] = []
    disclaimer: str = ""
    namespace: str = ""
