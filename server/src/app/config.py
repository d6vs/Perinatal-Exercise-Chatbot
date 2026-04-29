"""Application configuration management with Pydantic Settings."""

from pydantic_settings import BaseSettings
from typing import List


class APISettings(BaseSettings):
    """API configuration settings."""

    # App metadata
    app_name: str = "Book-Based Retrieval Chatbot"
    version: str = "0.1.0"
    debug: bool = False

    # Server configuration
    host: str = "localhost"
    port: int = 8000

    # API configuration
    api_prefix: str = "/api/v1"

    # LLM Configuration (Groq)
    groq_api_key: str
    llm_model: str
    llm_temperature: float = 0.0

    # Vector Database Configuration
    pinecone_api_key: str
    pinecone_index: str
    pinecone_namespace: str # The final parsed book namespace
    retrieval_k: int = 4  # Reduced to avoid Groq TPM limits (413 Payload Too Large)

    # Cohere has been entirely phased out.

    # Ingestion Configuration
    embedding_model: str  # kept for ingestion service backward compat
    ingestion_batch_size: int = 16
    ingestion_chunk_size: int = 512

    # CORS Configuration
    cors_allow_origins: List[str] = ["*"]
    cors_allow_credentials: bool = True
    cors_allow_methods: List[str] = ["*"]
    cors_allow_headers: List[str] = ["*"]

    # Logging
    log_level: str = "INFO"

    class Config:
        """Pydantic config."""

        env_file = ".env"
        case_sensitive = False
        extra = "ignore"
        json_schema_extra = {
            "example": {
                "app_name": "Book-Based Retrieval Chatbot",
                "version": "0.1.0",
                "debug": False,
            }
        }


# Load settings
api_settings = APISettings()
