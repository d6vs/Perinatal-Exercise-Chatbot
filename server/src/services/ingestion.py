"""Document ingestion service for uploaded textbook documents.

This service builds a retrieval-ready knowledge base from an uploaded book.
It performs semantic chunking, embedding generation, and Pinecone storage.

It also annotates each chunk with inferred **chapter** and **sub-section**
headings so the search UI can display rich citation metadata (matching the
client sketch: 'Pg X, Chapter 1X, Subsection VI').
"""

import logging
import re
import uuid
from typing import Iterable, List, Optional, Tuple

from llama_index.core import VectorStoreIndex, StorageContext, SimpleDirectoryReader
from llama_index.core.node_parser import SentenceSplitter
from llama_index.core.settings import Settings
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from llama_index.vector_stores.pinecone import PineconeVectorStore
from pinecone import Pinecone, ServerlessSpec

from src.app.config import api_settings
from src.services.ingestion_status import set_status

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Heading detection regexes (used at ingest time to tag each chunk)
# ---------------------------------------------------------------------------

_CHAPTER_RE = re.compile(
    r"(?m)^\s*chapter\s+(\d+[a-z]?)(?:\s*[:\-\.]\s*(.+?))?\s*$",
    re.IGNORECASE,
)
_SUBSECTION_RE = re.compile(
    r"(?m)^\s*((?:\d+\.)+\d+)(?:\s*[\.\-:]?\s*)?\s*([A-Z][^\n]{2,80})\s*$"
)


def _scan_headings(text: str) -> Tuple[Optional[str], Optional[str]]:
    """Return the first (chapter, subsection) detected in the chunk text."""
    chapter: Optional[str] = None
    subsection: Optional[str] = None

    cm = _CHAPTER_RE.search(text)
    if cm:
        num = cm.group(1)
        title = (cm.group(2) or "").strip().strip(".")
        chapter = f"Chapter {num}" + (f" — {title}" if title else "")

    sm = _SUBSECTION_RE.search(text)
    if sm:
        subsection = f"{sm.group(1)} {sm.group(2).strip()}"

    return chapter, subsection


class DocumentIngestionService:
    """Service for ingesting uploaded textbook documents into Pinecone."""

    def __init__(self) -> None:
        """Initialize ingestion service."""
        self._setup_embeddings()
        self._setup_chunking()
        self._setup_pinecone()

    # ---------------------------------------------------------------------
    # Embedding configuration
    # ---------------------------------------------------------------------
    def _setup_embeddings(self) -> None:
        """Setup LOCAL embedding model (BGE-small)."""
        try:
            Settings.embed_model = HuggingFaceEmbedding(
                model_name=api_settings.embedding_model,
                embed_batch_size=api_settings.ingestion_batch_size,
                query_instruction="Represent this question for searching relevant passages: ",
            )
            logger.info("Local embedding model loaded: BGE-small-en-v1.5")
        except Exception as e:
            logger.error(f"Failed to setup embeddings: {e}")
            raise

    # ---------------------------------------------------------------------
    # Chunking configuration
    # ---------------------------------------------------------------------
    def _setup_chunking(self) -> None:
        """Setup semantic chunking for textbook content."""
        try:
            Settings.node_parser = SentenceSplitter(
                chunk_size=api_settings.ingestion_chunk_size,
                chunk_overlap=150,
            )
            logger.info("Semantic chunking configured")
        except Exception as e:
            logger.error(f"Failed to setup chunking: {e}")
            raise

    # ---------------------------------------------------------------------
    # Pinecone configuration
    # ---------------------------------------------------------------------
    def _setup_pinecone(self) -> None:
        """Setup Pinecone vector database connection."""
        try:
            self.pc = Pinecone(api_key=api_settings.pinecone_api_key)
            if api_settings.pinecone_index not in [i.name for i in self.pc.list_indexes()]:
                logger.info(f"Creating Pinecone index: {api_settings.pinecone_index}")
                self.pc.create_index(
                    name=api_settings.pinecone_index,
                    dimension=384,
                    metric="cosine",
                    spec=ServerlessSpec(cloud="aws", region="us-east-1"),
                )
            self.pinecone_index = self.pc.Index(api_settings.pinecone_index)
            logger.info("Pinecone configured successfully")
        except Exception as e:
            logger.error(f"Failed to setup Pinecone: {e}")
            raise

    # ---------------------------------------------------------------------
    # Document loading
    # ---------------------------------------------------------------------
    def _load_documents(self, file_path: str):
        """Load textbook from uploaded file."""
        try:
            set_status("reading")
            reader = SimpleDirectoryReader(input_files=[file_path])
            documents = reader.load_data()
            logger.info(f"Loaded {len(documents)} document pages")
            return documents
        except Exception as e:
            logger.error(f"Error loading document: {e}")
            raise

    # ---------------------------------------------------------------------
    # Metadata annotation (chapter + sub-section)
    # ---------------------------------------------------------------------
    def _annotate_nodes(self, nodes: Iterable) -> List:
        """Tag each chunk with the nearest preceding chapter / sub-section.

        Nodes come out of the SentenceSplitter in document order, so we keep
        a running 'current chapter' state and stamp it onto every chunk that
        follows a chapter heading until a new one is encountered.
        """
        current_chapter: Optional[str] = None
        annotated: List = []
        for node in nodes:
            text = node.get_content() if hasattr(node, "get_content") else str(node)
            chapter_here, subsection_here = _scan_headings(text)

            if chapter_here:
                current_chapter = chapter_here

            meta = dict(getattr(node, "metadata", {}) or {})
            if current_chapter:
                meta.setdefault("chapter", current_chapter)
            if subsection_here:
                meta.setdefault("subsection", subsection_here)

            if hasattr(node, "metadata"):
                node.metadata = meta

            annotated.append(node)

        tagged = sum(1 for n in annotated if (getattr(n, "metadata", {}) or {}).get("chapter"))
        logger.info(
            "Metadata annotation — %d/%d chunks tagged with a chapter heading",
            tagged,
            len(annotated),
        )
        return annotated

    # ---------------------------------------------------------------------
    # Main ingestion pipeline
    # ---------------------------------------------------------------------
    def ingest_documents(self, pdf_path: str) -> dict:
        """Build a vector knowledge base from the uploaded textbook."""
        try:
            logger.info(f"Starting ingestion: {pdf_path}")

            namespace = f"book_{uuid.uuid4().hex[:8]}"
            logger.info(f"Using Pinecone namespace: {namespace}")

            documents = self._load_documents(pdf_path)

            set_status("chunking")
            nodes = Settings.node_parser.get_nodes_from_documents(documents)
            logger.info(f"Created {len(nodes)} semantic chunks")

            # NEW — tag chunks with chapter + sub-section headings
            nodes = self._annotate_nodes(nodes)

            self.vector_store = PineconeVectorStore(
                pinecone_index=self.pinecone_index,
                namespace=namespace,
            )
            self.storage_context = StorageContext.from_defaults(vector_store=self.vector_store)

            set_status("embedding")
            index = VectorStoreIndex(
                nodes,
                storage_context=self.storage_context,
                show_progress=True,
            )
            self.index = index
            self.active_namespace = namespace

            set_status("indexing")
            logger.info("Textbook successfully indexed")
            set_status("completed")

            return {
                "status": "success",
                "chunks_processed": len(nodes),
                "namespace": namespace,
                "message": "Knowledge base ready",
            }

        except Exception as e:
            logger.error(f"Ingestion failed: {e}")
            set_status("failed")
            raise


# Singleton instance
ingestion_service = DocumentIngestionService()
