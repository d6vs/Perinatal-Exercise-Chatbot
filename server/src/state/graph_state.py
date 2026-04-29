"""Graph state definition for the book-based retrieval chatbot."""

from typing import List, TypedDict


class QAGraphState(TypedDict):
    """State passed between nodes in the retrieval graph."""

    # ---------- Input ----------
    question: str
    """The original user question"""

    # ---------- Domain Check + Query Rewrite (single node) ----------
    is_in_domain: bool
    """Whether the question is related to the ingested book content"""

    processed_query: str
    """Optimised search query produced by domain_check (if in-domain)"""

    # ---------- Embedding ----------
    query_embedding: List[float]
    """Dense vector representation for the processed_query"""

    # ---------- Retrieval ----------
    retrieved_nodes: List[dict]
    """Raw chunks from Pinecone: [{text, score, metadata, id}]"""

    # ---------- Response Generation ----------
    grounded_prompt: str
    """LangChain-assembled prompt (question + retrieved context + citations)"""

    context: str
    """Concatenated text from retrieved nodes"""

    answer: str
    """Final answer returned to the user"""

    citations: List[dict]
    """Source citations from retrieved nodes"""
