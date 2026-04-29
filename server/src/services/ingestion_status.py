"""Ingestion status tracker.

This module tracks the current indexing progress so the frontend
can display real-time pipeline steps.
"""

import threading
from typing import Dict


class IngestionStatusManager:
    """Thread-safe ingestion status manager."""

    def __init__(self):
        self._lock = threading.Lock()
        self._status: Dict[str, str] = {
            "status": "idle"
        }

    # ------------------------------------------------------------------
    # Set status
    # ------------------------------------------------------------------
    def set_status(self, value: str):
        """Update ingestion state."""
        with self._lock:
            self._status["status"] = value

    # ------------------------------------------------------------------
    # Get status
    # ------------------------------------------------------------------
    def get_status(self) -> Dict[str, str]:
        """Retrieve current ingestion state."""
        with self._lock:
            return dict(self._status)

    # ------------------------------------------------------------------
    # Reset
    # ------------------------------------------------------------------
    def reset(self):
        """Reset state before a new ingestion."""
        with self._lock:
            self._status = {"status": "idle"}


# Singleton instance (important)
ingestion_status_manager = IngestionStatusManager()


# Convenience functions (what your code imports)
def set_status(value: str):
    ingestion_status_manager.set_status(value)


def get_status():
    return ingestion_status_manager.get_status()


def reset_status():
    ingestion_status_manager.reset()