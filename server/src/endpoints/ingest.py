"""Document ingestion endpoints for textbook knowledge base."""

import logging
import os
import uuid
from fastapi import APIRouter, UploadFile, File, BackgroundTasks, HTTPException

from src.services.ingestion import ingestion_service
from src.services.ingestion_status import get_status, reset_status

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Ingestion"])

# Directory where uploaded books will be stored
UPLOAD_DIR = "uploaded_books"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("/ingest")
async def ingest_documents(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    """
    Upload a textbook and start asynchronous indexing.

    This endpoint does NOT wait for ingestion to complete.
    It starts the background pipeline and returns immediately.
    """

    if not file.filename.lower().endswith((".pdf", ".docx")):
        raise HTTPException(status_code=400, detail="Only PDF or DOCX files are allowed")

    try:
        # Reset previous ingestion progress
        reset_status()

        # Create unique filename to avoid collisions
        unique_id = uuid.uuid4().hex[:8]
        file_path = os.path.join(UPLOAD_DIR, f"{unique_id}_{file.filename}")

        # Save uploaded file
        with open(file_path, "wb") as f:
            contents = await file.read()
            f.write(contents)

        logger.info(f"Uploaded file saved to: {file_path}")

        # Start background ingestion job
        background_tasks.add_task(ingestion_service.ingest_documents, file_path)

        return {
            "status": "processing",
            "message": "Document uploaded. Indexing started."
        }

    except Exception as e:
        logger.error(f"Ingestion start failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to start ingestion")


@router.get("/ingest/status")
async def ingestion_status():
    """
    Returns the current ingestion pipeline status.

    Frontend polls this endpoint to update progress UI.
    """
    return get_status()