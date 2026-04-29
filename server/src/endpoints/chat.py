"""Chat endpoint — book-based retrieval QA."""

import logging

from fastapi import APIRouter, HTTPException
from groq import RateLimitError

from src.models import ChatRequest, ChatResponse
from src.runner.runner import run_book_qa

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Chat"])


@router.post("/chat", response_model=ChatResponse, status_code=200)
async def chat(request: ChatRequest) -> ChatResponse:
    """Ask a question about the ingested book content.

    The request flows through the full LangGraph retrieval pipeline:
    domain check → query optimisation → embedding → Pinecone retrieval
    → langchain grounded prompt → LLM generation → response.

    Args:
        request: ChatRequest with question and optional session_id

    Returns:
        ChatResponse with answer, citations, and metadata
    """
    logger.info(f"Chat request received: {request.question[:80]}…")

    try:
        result = await run_book_qa(
            question=request.question,
            session_id=request.session_id,
        )
    except RateLimitError:
        raise HTTPException(status_code=429, detail="LLM rate limit reached. Please wait a moment and try again.")

    return ChatResponse(
        answer=result["answer"],
        citations=result["citations"],
        is_in_domain=result["is_in_domain"],
        context_used=result["context_used"],
        session_id=result["session_id"],
    )
