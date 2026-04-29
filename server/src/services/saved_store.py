"""Saved searches — lightweight JSON-file persistence.

The sketch asks for a 'Save' button that lets the user keep a search +
its retrieved result. Runs entirely off disk so nothing else is needed —
no DB, no auth — matching the single-book scope of the project.
"""

import json
import logging
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List

from src.models.schemas import SaveRequest, SavedItem

logger = logging.getLogger(__name__)

# ~/Book-Based Retrieval Chatbot/server/saved_searches.json
_STORE_PATH = Path(__file__).resolve().parents[2] / "saved_searches.json"


class SavedStore:
    """Thread-safe JSON-backed saved-search store."""

    def __init__(self, path: Path = _STORE_PATH) -> None:
        self._path = path
        self._lock = threading.Lock()
        self._path.parent.mkdir(parents=True, exist_ok=True)
        if not self._path.exists():
            self._path.write_text("[]", encoding="utf-8")
            logger.info("Initialised saved-search store at %s", self._path)

    # ------------------------------------------------------------------ read
    def _read(self) -> List[dict]:
        try:
            raw = self._path.read_text(encoding="utf-8")
            data = json.loads(raw) if raw.strip() else []
            return data if isinstance(data, list) else []
        except (json.JSONDecodeError, OSError) as exc:
            logger.warning("Saved store read failed (%s) — starting empty", exc)
            return []

    # ------------------------------------------------------------------ write
    def _write(self, items: List[dict]) -> None:
        tmp = self._path.with_suffix(".tmp")
        tmp.write_text(json.dumps(items, indent=2, ensure_ascii=False), encoding="utf-8")
        tmp.replace(self._path)

    # ------------------------------------------------------------------ ops
    def list_all(self) -> List[SavedItem]:
        with self._lock:
            return [SavedItem(**r) for r in self._read()]

    def add(self, req: SaveRequest) -> SavedItem:
        item = SavedItem(
            id=uuid.uuid4().hex,
            question=req.question,
            result=req.result,
            note=req.note,
            saved_at=datetime.now(timezone.utc).isoformat(timespec="seconds"),
        )
        with self._lock:
            items = self._read()
            items.insert(0, json.loads(item.model_dump_json()))
            self._write(items)
        logger.info("Saved search '%s' (id=%s)", req.question[:50], item.id)
        return item

    def delete(self, saved_id: str) -> bool:
        with self._lock:
            items = self._read()
            new_items = [i for i in items if i.get("id") != saved_id]
            if len(new_items) == len(items):
                return False
            self._write(new_items)
            logger.info("Deleted saved search id=%s", saved_id)
            return True

    def clear(self) -> int:
        with self._lock:
            n = len(self._read())
            self._write([])
            return n


# Singleton
saved_store = SavedStore()
