"""Graph nodes for the book-based retrieval chatbot.

Simplified pipeline:
  domain_check (classify + rewrite query in ONE LLM call)
    ├─ OUT_OF_SCOPE → out_of_scope → END
    └─ IN_DOMAIN (returns optimised search query) ↓
  pinecone_retrieve  (semantic search via retriever service)
    ↓
  build_grounded_prompt  (LangChain assemble prompt)
    ↓
  generate_response  (raw Groq — ONLY LLM call for the answer)
    ↓
  END
"""

import logging
from typing import Iterator, List, Optional
from langchain_core.prompts import ChatPromptTemplate
from llama_index.core import QueryBundle
from llama_index.core.llms import (
    CompletionResponse,
    CompletionResponseGen,
    CustomLLM,
    LLMMetadata,
)
from llama_index.core.llms.callbacks import llm_completion_callback
from llama_index.embeddings.huggingface import HuggingFaceEmbedding

from src.app.config import api_settings
from src.llm.llm_client import llm_client
from src.models.prompts import (
    DOMAIN_CHECK_AND_REWRITE_PROMPT,
    GROUNDED_RESPONSE_PROMPT,
    OUT_OF_SCOPE_RESPONSE,
)
from src.services.ingestion import ingestion_service
from src.services.retriever import retriever_service
from src.state.graph_state import QAGraphState

logger = logging.getLogger(__name__)


# ===========================================================================
# Lazy singletons
# ===========================================================================

_hf_embed_model: Optional[HuggingFaceEmbedding] = None


def _get_hf_embed_model() -> HuggingFaceEmbedding:
    """Return a singleton HuggingFaceEmbedding model.

    Uses the same model as the ingestion service (BAAI/bge-small-en-v1.5,
    dim=384) so query vectors match what is stored in Pinecone.
    """
    global _hf_embed_model
    if _hf_embed_model is None:
        _hf_embed_model = HuggingFaceEmbedding(
            model_name=api_settings.embedding_model,
            query_instruction="Represent this question for searching relevant passages: ",
        )
        logger.info(f"HuggingFace embed model loaded: {api_settings.embedding_model}")
    return _hf_embed_model


# ===========================================================================
# LlamaIndex CustomLLM adapter
#
# Used by: domain_check_node (domain classification + query rewriting)
# NOT used for final response generation — that goes through raw Groq.
# ===========================================================================


class _GroqLlamaIndexAdapter(CustomLLM):
    """LlamaIndex-compatible wrapper around the project's Groq client.

    Lets LlamaIndex's framework (QueryBundle, future transforms, etc.)
    call the same Groq model without an extra package.
    """

    context_window: int = 32768
    num_output: int = 512
    model_name: str = api_settings.llm_model

    @property
    def metadata(self) -> LLMMetadata:
        return LLMMetadata(
            context_window=self.context_window,
            num_output=self.num_output,
            model_name=self.model_name,
        )

    @llm_completion_callback()
    def complete(self, prompt: str, **kwargs) -> CompletionResponse:
        text = llm_client.generate(prompt)
        return CompletionResponse(text=text)

    @llm_completion_callback()
    def stream_complete(self, prompt: str, **kwargs) -> CompletionResponseGen:
        def _gen() -> Iterator[CompletionResponse]:
            for chunk in llm_client.generate_stream(prompt):
                yield CompletionResponse(text=chunk, delta=chunk)

        return _gen()


_groq_li_adapter: Optional[_GroqLlamaIndexAdapter] = None


def _get_llamaindex_llm() -> _GroqLlamaIndexAdapter:
    global _groq_li_adapter
    if _groq_li_adapter is None:
        _groq_li_adapter = _GroqLlamaIndexAdapter(model_name=api_settings.llm_model)
    return _groq_li_adapter


def _li_generate(prompt_text: str) -> str:
    """LlamaIndex LLM call — used by pipeline nodes (NOT response generation)."""
    return _get_llamaindex_llm().complete(prompt_text).text.strip()


# ===========================================================================
# NODE 1 — Domain Check + Query Rewrite  (single LLM call via LlamaIndex)
# ===========================================================================


async def domain_check_node(state: QAGraphState) -> dict:
    """Classify domain AND rewrite query in a single LlamaIndex LLM call.

    The prompt either returns:
      - "OUT_OF_SCOPE"  → route to out_of_scope node
      - <search query>  → optimised query string for embedding

    Returns:
        is_in_domain (bool), processed_query (str)
    """
    logger.info("=" * 60)
    logger.info("🔍 NODE: domain_check (+ query rewrite)")
    logger.info("=" * 60)
    logger.info(f"Question: {state['question'][:120]}")

    prompt = DOMAIN_CHECK_AND_REWRITE_PROMPT.format(question=state["question"])

    # LlamaIndex LLM handles this — NOT raw Groq
    raw = _li_generate(prompt)

    if raw.upper().strip() == "OUT_OF_SCOPE":
        logger.info("❌ OUT_OF_SCOPE — routing to out_of_scope node")
        logger.info("✨ Exiting domain_check\n")
        return {
            "is_in_domain": False,
            "processed_query": "",
        }

    # Result is the rewritten search query
    # Wrap in LlamaIndex QueryBundle (standard LlamaIndex query object)
    query_bundle = QueryBundle(query_str=raw.strip())
    processed_query = query_bundle.query_str

    logger.info("✅ IN_DOMAIN")
    logger.info(f"   Rewritten query: {processed_query}")
    logger.info("✨ Exiting domain_check\n")

    return {
        "is_in_domain": True,
        "processed_query": processed_query,
    }


# ===========================================================================
# NODE 2 — Query Embedding  (HuggingFace BGE-small — same model as ingestion)
# ===========================================================================


async def query_embedding_node(state: QAGraphState) -> dict:
    """Embed the processed_query using HuggingFace BGE-small.

    ⚠️  MUST use the same model as ingestion (BAAI/bge-small-en-v1.5, dim=384).
    Ingestion stores 384-dim vectors in Pinecone. Using any other model
    will cause a dimension mismatch error at query time.

    Returns:
        query_embedding — 384-dim float list matching what is in Pinecone
    """
    logger.info("=" * 60)
    logger.info("🔢 NODE: query_embedding  [HuggingFace BGE-small, dim=384]")
    logger.info("=" * 60)

    embed_model = _get_hf_embed_model()
    query = state["processed_query"]
    logger.info(f"Embedding query: {query[:100]}")

    # get_query_embedding applies the BGE query instruction prefix automatically
    embedding = embed_model.get_query_embedding(query)

    logger.info(f"✅ Embedded — vector dim: {len(embedding)}")
    logger.info("✨ Exiting query_embedding\n")

    return {"query_embedding": embedding}


# ===========================================================================
# NODE 3 — Pinecone Retrieve
# ===========================================================================


async def pinecone_retrieve_node(state: QAGraphState) -> dict:
    """Query Pinecone with the embedded vector and return raw candidate chunks.

    Returns:
        retrieved_nodes — list of {text, score, metadata, id}
    """
    logger.info("=" * 60)
    logger.info("📦 NODE: pinecone_retrieve")
    logger.info("=" * 60)

    embedding = state["query_embedding"]

    # Use the hardcoded single-book namespace configured in the .env/config
    namespace = api_settings.pinecone_namespace

    logger.info(f"Querying Pinecone namespace: '{namespace}'")

    nodes = retriever_service.retrieve(embedding=embedding, namespace=namespace)

    logger.info(f"✅ Retrieved {len(nodes)} chunks from Pinecone")
    logger.info("✨ Exiting pinecone_retrieve\n")

    return {"retrieved_nodes": nodes}


# ===========================================================================
# NODE 4 — Build Grounded Prompt  (LangChain)
# ===========================================================================


async def build_grounded_prompt_node(state: QAGraphState) -> dict:
    """Assemble the grounded prompt from retrieved context + question.

    Uses LangChain's ChatPromptTemplate to structure the prompt that
    pins the LLM strictly to the retrieved book content.

    Returns:
        grounded_prompt (str), context (str), citations (list)
    """
    logger.info("=" * 60)
    logger.info("📝 NODE: build_grounded_prompt")
    logger.info("=" * 60)

    nodes = state.get("retrieved_nodes", [])
    question = state["question"]

    context_parts: List[str] = []
    citations: List[dict] = []

    # Safety limits to avoid Groq 413 (Request Too Large)
    MAX_CHARS_PER_CHUNK = 800   # ~200 tokens each
    MAX_TOTAL_CONTEXT = 2500    # hard ceiling — keeps total prompt under 6k TPM

    for i, node in enumerate(nodes, start=1):
        meta = node.get("metadata", {})
        source = meta.get("file_name", meta.get("source", f"Source {i}"))
        page = meta.get("page_label", meta.get("page", ""))
        chapter = meta.get("chapter", "")

        citation_parts = [source]
        if chapter:
            citation_parts.append(f"Chapter {chapter}")
        if page:
            citation_parts.append(f"page {page}")

        citation_str = " | ".join(citation_parts)

        # Truncate chunk to avoid token overflow
        chunk_text = node["text"][:MAX_CHARS_PER_CHUNK]

        context_parts.append(f"[{i}] {chunk_text}")
        citations.append(
            {
                "index": i,
                "source": citation_str,
                "score": node["score"],
            }
        )

    context = "\n\n".join(context_parts)
    # Hard cap on total context sent to LLM
    context = context[:MAX_TOTAL_CONTEXT]
    citations_block = "\n".join(f"- **Source {c['index']}**: {c['source']}" for c in citations)

    # LangChain ChatPromptTemplate assembles the final prompt string
    template = ChatPromptTemplate.from_messages([("human", GROUNDED_RESPONSE_PROMPT)])
    grounded_prompt = template.format_messages(
        question=question,
        context=context,
        citations=citations_block,
    )[0].content

    logger.info(f"✅ Prompt assembled — {len(nodes)} chunks, {len(context)} chars")
    logger.info("✨ Exiting build_grounded_prompt\n")

    return {
        "grounded_prompt": grounded_prompt,
        "context": context,
        "citations": citations,
    }


# ===========================================================================
# NODE 5 — Generate Response  (raw Groq — ONLY Groq call in the pipeline)
# ===========================================================================


async def generate_response_node(state: QAGraphState) -> dict:
    """Send the grounded prompt to Groq and get the final answer.

    This is the ONLY node that uses raw Groq (llm_client).
    All other LLM calls go through LlamaIndex (_li_generate).

    Returns:
        answer — markdown-formatted response with citations
    """
    logger.info("=" * 60)
    logger.info("🤖 NODE: generate_response  [RAW GROQ]")
    logger.info("=" * 60)

    grounded_prompt = state.get("grounded_prompt", "")

    # RAW GROQ — the only place llm_client is called
    answer = llm_client.generate(grounded_prompt)

    logger.info(f"✅ Answer generated ({len(answer)} chars)")
    logger.info(f"   Preview: {answer[:120]}…")
    logger.info("✨ Exiting generate_response\n")

    return {"answer": answer}


# ===========================================================================
# NODE 6 — Out of Scope  (static response, no LLM)
# ===========================================================================


async def out_of_scope_node(state: QAGraphState) -> dict:
    """Return a static out-of-scope message. No LLM call needed."""
    logger.info("=" * 60)
    logger.info("🚫 NODE: out_of_scope")
    logger.info("=" * 60)
    logger.info(f"Question: {state['question'][:100]}")
    logger.info("✨ Exiting out_of_scope\n")

    return {"answer": OUT_OF_SCOPE_RESPONSE, "citations": []}
