"""LLM client for Groq API."""

import logging
from typing import Iterator, Optional

from groq import Groq

from src.app.config import api_settings

logger = logging.getLogger(__name__)

# Max output tokens for RAG answers (limits huge outputs to prevent Groq 413)
_MAX_OUTPUT_TOKENS = 800


class LLMClient:
    """Groq LLM client wrapper."""

    def __init__(self) -> None:
        """Initialise the Groq client."""
        self.client = Groq(api_key=api_settings.groq_api_key)
        self.model = api_settings.llm_model
        self.temperature = api_settings.llm_temperature

    def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: Optional[float] = None,
    ) -> str:
        """Generate text using Groq.

        Args:
            prompt: The user prompt.
            system_prompt: Optional system instruction prepended to the prompt.
            temperature: Optional temperature override.

        Returns:
            Generated text response.
        """
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=temperature if temperature is not None else self.temperature,
                max_completion_tokens=_MAX_OUTPUT_TOKENS,
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            logger.error(f"LLM generation error: {e}")
            raise

    def generate_stream(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: Optional[float] = None,
    ) -> Iterator[str]:
        """Generate text using Groq with streaming.

        Args:
            prompt: The user prompt.
            system_prompt: Optional system instruction.
            temperature: Optional temperature override.

        Yields:
            Streamed content chunks.
        """
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        try:
            stream_response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=temperature if temperature is not None else self.temperature,
                max_completion_tokens=_MAX_OUTPUT_TOKENS,
                stream=True,
            )
            for chunk in stream_response:
                if chunk.choices and chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content
        except Exception as e:
            logger.error(f"LLM streaming error: {e}")
            raise


# Singleton instance
llm_client = LLMClient()
