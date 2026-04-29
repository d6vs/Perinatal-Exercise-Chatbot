"""Pinecone retriever service."""

import json
import logging
from typing import Any, Dict, List

from pinecone import Pinecone

from src.app.config import api_settings

logger = logging.getLogger(__name__)


def _extract_text(metadata: Dict[str, Any]) -> str:
    """Pull the raw chunk text out of a Pinecone match.

    LlamaIndex stores the actual text under ``_node_content`` as a JSON blob
    with a ``text`` field. Older ingestions also surface a top-level ``text``
    key. We prefer the top-level field when present (cheap + cleanest) and
    fall back to decoding ``_node_content`` otherwise.
    """
    text = metadata.get("text")
    if isinstance(text, str) and text.strip():
        return text

    node_blob = metadata.get("_node_content")
    if isinstance(node_blob, str):
        try:
            payload = json.loads(node_blob)
            inner = payload.get("text")
            if isinstance(inner, str) and inner.strip():
                return inner
        except json.JSONDecodeError:
            pass

    return ""


def _merge_node_metadata(metadata: Dict[str, Any]) -> Dict[str, Any]:
    """Lift any useful fields out of the LlamaIndex ``_node_content`` blob.

    This keeps ``chapter`` / ``subsection`` / ``page_label`` available to the
    search service even when they were stored on the TextNode itself instead
    of the top-level Pinecone metadata.
    """
    merged = dict(metadata)
    node_blob = merged.get("_node_content")
    if isinstance(node_blob, str):
        try:
            payload = json.loads(node_blob)
            inner_meta = payload.get("metadata") or {}
            if isinstance(inner_meta, dict):
                for k, v in inner_meta.items():
                    merged.setdefault(k, v)
        except json.JSONDecodeError:
            pass
    return merged


class RetrieverService:
    """Service to handle vector similarity search in Pinecone."""

    def __init__(self) -> None:
        """Initialize Pinecone client."""
        self.pc = Pinecone(api_key=api_settings.pinecone_api_key)
        self.index = self.pc.Index(api_settings.pinecone_index)
        self.k = api_settings.retrieval_k

    def retrieve(self, embedding: List[float], namespace: str = "parental_book") -> List[dict]:
        """Query Pinecone for the most relevant documents."""
        try:
            results = self.index.query(
                vector=embedding,
                top_k=self.k,
                namespace=namespace,
                include_metadata=True,
            )

            nodes: List[dict] = []
            for match in results.get("matches", []):
                metadata = _merge_node_metadata(match.get("metadata", {}) or {})
                text = _extract_text(metadata)
                if not text:
                    continue

                nodes.append(
                    {
                        "text": text,
                        "score": match.get("score", 0.0),
                        "metadata": metadata,
                        "id": match.get("id", ""),
                    }
                )
            logger.info(
                "Pinecone retrieval: ns='%s' requested=%d returned=%d",
                namespace,
                self.k,
                len(nodes),
            )
            return nodes
        except Exception as e:
            logger.error(f"Pinecone retrieval failed: {e}")
            raise


# Singleton
retriever_service = RetrieverService()
