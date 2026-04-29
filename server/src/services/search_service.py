"""Search service — returns raw passages retrieved from the indexed book.

This is the primary "Knowledge Companion" flow as drawn in the client sketch:
user asks a free-text question, we run domain-check + query-rewrite +
embedding + Pinecone similarity search, and return the top-K passages with
page / chapter / sub-section metadata.

The optional `summarise` flag additionally synthesises a brief AI summary
using the grounded-answer LLM pipeline.
"""

import logging
import re
from typing import Any, Dict, List, Optional, Tuple

from langchain_core.prompts import ChatPromptTemplate
from llama_index.embeddings.huggingface import HuggingFaceEmbedding

from src.app.config import api_settings
from src.llm.llm_client import llm_client
from src.models.prompts import (
    DOMAIN_CHECK_AND_REWRITE_PROMPT,
    GROUNDED_RESPONSE_PROMPT,
)
from src.models.schemas import SearchResult
from src.services.retriever import retriever_service

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Lazy embedding model (shared with the graph nodes)
# ---------------------------------------------------------------------------

_hf_embed_model: Optional[HuggingFaceEmbedding] = None


def _get_embed_model() -> HuggingFaceEmbedding:
    global _hf_embed_model
    if _hf_embed_model is None:
        _hf_embed_model = HuggingFaceEmbedding(
            model_name=api_settings.embedding_model,
            query_instruction="Represent this question for searching relevant passages: ",
        )
        logger.info(
            "Search service — embedding model ready: %s", api_settings.embedding_model
        )
    return _hf_embed_model


# ---------------------------------------------------------------------------
# Metadata inference — chapter / sub-section heuristics
# ---------------------------------------------------------------------------

# Explicit "Chapter N" / "Chapter N: Title" pattern — strict so we don't mis-tag
# numbered reference-list lines as chapter headings.
_CHAPTER_RE = re.compile(
    r"(?m)^\s*chapter\s+(\d+[a-z]?)(?:\s*[:\-\.]\s*([^\n]{3,80}))?\s*$",
    re.IGNORECASE,
)
# Numbered sub-section: "3.2 Contraindications", "1.4.2 Safe Intensity Ranges"
_SUBSECTION_RE = re.compile(
    r"(?m)^\s*((?:\d+\.)+\d+)\s+([A-Z][A-Za-z][^\n]{2,80})\s*$"
)
# ALL-CAPS heading — only when it's clearly a heading (2-8 words, not numeric)
_HEADING_FALLBACK_RE = re.compile(
    r"(?m)^\s*([A-Z][A-Z\s\-'&]{6,60}[A-Z])\s*$"
)


def _infer_metadata(text: str, meta: Dict[str, Any]) -> Tuple[str, str]:
    """Best-effort extraction of chapter + sub-section.

    We first honour explicit `chapter`/`section` fields that a richer ingestion
    pipeline may have stored. Otherwise we heuristically scan the chunk text
    for a chapter heading or a numbered sub-section (e.g. '3.2 Contraindications').
    """
    chapter = str(meta.get("chapter") or "").strip()
    subsection = str(
        meta.get("subsection") or meta.get("section") or meta.get("heading") or ""
    ).strip()

    if not chapter:
        m = _CHAPTER_RE.search(text)
        if m:
            num = m.group(1)
            title = (m.group(2) or "").strip().strip(".")
            chapter = f"Chapter {num}" + (f" — {title}" if title else "")

    if not subsection:
        sm = _SUBSECTION_RE.search(text)
        if sm:
            subsection = f"{sm.group(1)} {sm.group(2).strip()}"
        else:
            hm = _HEADING_FALLBACK_RE.search(text)
            if hm:
                raw = hm.group(1).strip()
                # 2-8 word heading, must not be all the same short run of letters
                words = raw.split()
                if 2 <= len(words) <= 8:
                    subsection = raw.title()

    return chapter, subsection


# ---------------------------------------------------------------------------
# Query cleaner — strips leading question words (no LLM, zero cost)
# ---------------------------------------------------------------------------

_QUESTION_PREFIXES = re.compile(
    r"^"
    r"(?:"
    r"what\s+(?:are|is|were|was)\s+(?:the\s+|a\s+|an\s+)?"
    r"|how\s+(?:do|does|can|should|is|are)\s+"
    r"|why\s+(?:is|are|does|do)\s+"
    r"|when\s+(?:is|are|should|do|does)\s+"
    r"|which\s+"
    r"|(?:can|should|will|would)\s+(?:\w+\s+)?"
    r"|(?:explain|describe|define|tell\s+me\s+about|give\s+me|list)\s+(?:the\s+|a\s+|an\s+)?"
    r")",
    re.IGNORECASE,
)


def _strip_question_words(question: str) -> str:
    """Return the core topic phrase by stripping leading question words.

    Examples
    --------
    'What are Exercise Testing and Functional Assessment During Pregnancy?'
        -> 'Exercise Testing and Functional Assessment During Pregnancy'
    'How does exercise affect fetal heart rate?'
        -> 'exercise affect fetal heart rate'
    """
    cleaned = question.strip().rstrip("?.!")
    cleaned = _QUESTION_PREFIXES.sub("", cleaned).strip()
    return cleaned if cleaned else question.strip()


# ---------------------------------------------------------------------------
# Domain check (classify only — no query rewriting)
# ---------------------------------------------------------------------------


def _classify_and_rewrite(question: str) -> Tuple[bool, str]:
    """Classify whether the question is in-domain.

    The LLM only replies IN_SCOPE or OUT_OF_SCOPE (tiny prompt, low cost).
    The search query is formed by stripping question-words from the original
    question — this preserves chapter titles and exact terminology which
    gives better vector match scores than a rewritten generic query.

    Returns `(is_in_domain, processed_query)`.
    """
    prompt = DOMAIN_CHECK_AND_REWRITE_PROMPT.format(question=question)
    try:
        raw = llm_client.generate(prompt).strip()
    except Exception as exc:  # noqa: BLE001
        logger.warning("Domain-check LLM failed (%s) — falling back to raw query.", exc)
        return True, _strip_question_words(question)

    if raw.upper().strip() == "OUT_OF_SCOPE":
        return False, ""

    # IN_SCOPE — use regex-cleaned original question as the search query
    cleaned = _strip_question_words(question)
    logger.info("Domain check: IN_SCOPE | original=%r | search_query=%r", question[:80], cleaned[:80])
    return True, cleaned


# ---------------------------------------------------------------------------
# Public search API
# ---------------------------------------------------------------------------


def run_search(question: str, top_k: Optional[int] = None) -> Dict[str, Any]:
    """Run the book retrieval pipeline and return raw passages.

    Args:
        question: Free-text user query.
        top_k:    Number of passages to return (defaults to retrieval_k).

    Returns:
        dict with keys: is_in_domain, processed_query, results (List[SearchResult]).
    """
    logger.info("🔎 Search request: %s", question[:120])

    is_in_domain, processed_query = _classify_and_rewrite(question)
    if not is_in_domain:
        logger.info("↳ out of scope — no retrieval run")
        return {
            "is_in_domain": False,
            "processed_query": "",
            "results": [],
        }

    embed_model = _get_embed_model()
    query_text = processed_query or question
    embedding = embed_model.get_query_embedding(query_text)

    k = top_k or api_settings.retrieval_k
    # Use the service's configured K by temporarily shadowing if needed
    orig_k = retriever_service.k
    try:
        retriever_service.k = k
        raw_nodes = retriever_service.retrieve(
            embedding=embedding,
            namespace=api_settings.pinecone_namespace,
        )
    finally:
        retriever_service.k = orig_k

    results: List[SearchResult] = []
    for i, node in enumerate(raw_nodes, start=1):
        meta = node.get("metadata", {}) or {}
        text = node.get("text", "") or ""
        chapter, subsection = _infer_metadata(text, meta)

        page = meta.get("page_label") or meta.get("page") or ""
        raw_title = str(
            meta.get("book_title")
            or meta.get("title")
            or meta.get("file_name")
            or ""
        )
        
        # Clean up ugly filename artifacts (e.g. "ebf93f05_Routledge Book Proposal v1.2.docx")
        clean_title = re.sub(r"^[a-f0-9]{8}_", "", raw_title, flags=re.IGNORECASE)
        clean_title = re.sub(r"\.(pdf|docx|txt)$", "", clean_title, flags=re.IGNORECASE)
        clean_title = clean_title.strip()

        results.append(
            SearchResult(
                rank=i,
                text=text,
                score=float(node.get("score", 0.0)),
                book_title=clean_title,
                page=str(page) if page != "" else None,
                chapter=chapter or None,
                subsection=subsection or None,
                source_id=str(node.get("id", "")),
            )
        )

    logger.info("↳ returned %d passages", len(results))
    return {
        "is_in_domain": True,
        "processed_query": processed_query,
        "results": results,
    }


def summarise_results(question: str, results: List[SearchResult]) -> str:
    """Optional AI summary of the retrieved passages.

    This is invoked only when the caller explicitly asks for a synthesis.
    The primary retrieval flow returns raw passages, matching the sketch.
    """
    if not results:
        return "No relevant passages were found for this question."

    # Truncation budget — keep under Groq TPM limits
    MAX_CHARS_PER_CHUNK = 800
    MAX_TOTAL_CONTEXT = 2500

    context_parts: List[str] = []
    citation_lines: List[str] = []
    for r in results:
        context_parts.append(f"[{r.rank}] {r.text[:MAX_CHARS_PER_CHUNK]}")
        meta_bits = [r.book_title or "Book"]
        if r.chapter:
            meta_bits.append(r.chapter)
        if r.page:
            meta_bits.append(f"page {r.page}")
        citation_lines.append(f"- **Source {r.rank}**: {' | '.join(meta_bits)}")

    context = "\n\n".join(context_parts)[:MAX_TOTAL_CONTEXT]
    citations_block = "\n".join(citation_lines)

    template = ChatPromptTemplate.from_messages([("human", GROUNDED_RESPONSE_PROMPT)])
    prompt = template.format_messages(
        question=question,
        context=context,
        citations=citations_block,
    )[0].content

    return llm_client.generate(prompt)
