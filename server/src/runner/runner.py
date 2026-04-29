"""Book-Based Retrieval Chatbot Runner — orchestrates LangGraph execution."""

import logging
from typing import Any, Dict

from src.graph.graph import book_retrieval_graph
from src.state.graph_state import QAGraphState

logger = logging.getLogger(__name__)


async def run_book_qa(
    question: str,
    session_id: str | None = None,
) -> Dict[str, Any]:
    """Run the book-based retrieval QA pipeline.

    Args:
        question:   The user's question
        session_id: Optional session identifier

    Returns:
        {answer, citations, is_in_domain, context_used, session_id}
    """
    try:
        initial_state: QAGraphState = {
            "question": question,
            "is_in_domain": False,
            "processed_query": "",
            "query_embedding": [],
            "retrieved_nodes": [],
            "grounded_prompt": "",
            "context": "",
            "answer": "",
            "citations": [],
        }

        logger.info("=" * 60)
        logger.info("🚀 Starting Book QA Pipeline")
        logger.info(f"   Question: {question[:80]}…")
        logger.info("=" * 60)

        result = await book_retrieval_graph.ainvoke(initial_state)

        logger.info("✅ Pipeline completed successfully")

        return {
            "answer": result.get("answer", ""),
            "citations": result.get("citations", []),
            "is_in_domain": result.get("is_in_domain", False),
            "context_used": len(result.get("context", "")) > 0,
            "session_id": session_id,
        }

    except Exception as e:
        logger.error(f"❌ Pipeline error: {e}", exc_info=True)
        raise
