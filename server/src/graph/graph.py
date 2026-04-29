"""Book-Based Retrieval Chatbot — simplified LangGraph pipeline.

Flow:
  START
    ↓
  domain_check  (classify + rewrite query in one LlamaIndex LLM call)
    ├─ OUT_OF_SCOPE ──────────────────────────────────► out_of_scope → END
    └─ IN_DOMAIN  ↓
  query_embedding
    ↓
  pinecone_retrieve
    ↓
  build_grounded_prompt  (LangChain)
    ↓
  generate_response  (raw Groq)
    ↓
  END
"""

import logging

from langgraph.graph import END, StateGraph

from src.nodes.nodes import (
    build_grounded_prompt_node,
    domain_check_node,
    generate_response_node,
    out_of_scope_node,
    pinecone_retrieve_node,
    query_embedding_node,
)
from src.state.graph_state import QAGraphState

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Routing
# ---------------------------------------------------------------------------


def route_after_domain(state: QAGraphState) -> str:
    """Route to retrieval if in-domain, otherwise to out_of_scope."""
    if state.get("is_in_domain", False):
        logger.info("➡️  ROUTE: domain → query_embedding")
        return "query_embedding"
    logger.info("➡️  ROUTE: domain → out_of_scope")
    return "out_of_scope"


# ---------------------------------------------------------------------------
# Graph builder
# ---------------------------------------------------------------------------


def build_graph():
    """Build and compile the book retrieval graph."""
    builder = StateGraph(QAGraphState)

    # Register nodes
    builder.add_node("domain_check", domain_check_node)
    builder.add_node("query_embedding", query_embedding_node)
    builder.add_node("pinecone_retrieve", pinecone_retrieve_node)
    builder.add_node("build_grounded_prompt", build_grounded_prompt_node)
    builder.add_node("generate_response", generate_response_node)
    builder.add_node("out_of_scope", out_of_scope_node)

    # Entry point
    builder.set_entry_point("domain_check")

    # domain_check → conditional split
    builder.add_conditional_edges(
        "domain_check",
        route_after_domain,
        {
            "query_embedding": "query_embedding",
            "out_of_scope": "out_of_scope",
        },
    )

    # Linear retrieval + response pipeline
    builder.add_edge("query_embedding", "pinecone_retrieve")
    builder.add_edge("pinecone_retrieve", "build_grounded_prompt")
    builder.add_edge("build_grounded_prompt", "generate_response")
    builder.add_edge("generate_response", END)
    builder.add_edge("out_of_scope", END)

    compiled = builder.compile()

    logger.info("\n" + "=" * 60)
    logger.info("✅ Book Retrieval graph compiled")
    logger.info("   domain_check → query_embedding → pinecone_retrieve")
    logger.info("   → build_grounded_prompt → generate_response")
    logger.info("=" * 60 + "\n")

    return compiled


# Singleton
book_retrieval_graph = build_graph()
