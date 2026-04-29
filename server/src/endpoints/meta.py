"""Meta endpoint — returns book info displayed on the landing page.

The client's landing-page sketch shows 'Book', 'References' and
'Disclaimer' fields. This endpoint provides the values so the UI isn't
hard-coded.
"""

from fastapi import APIRouter

from src.app.config import api_settings
from src.models import BookMetaResponse

router = APIRouter(tags=["Meta"])


# NOTE: this metadata is static for the single-book deployment described in
# the Routledge proposal. When a new book is ingested, update these values
# (or wire them to the ingestion pipeline's extracted metadata).
_BOOK_TITLE = "The Perinatal Exercise Specialist"
_BOOK_AUTHORS = ["Dr Marlize De Vivo", "Prof Dane Vishnubala"]
_BOOK_REFERENCES = [
    "De Vivo, M. & Vishnubala, D. (Eds.). (Forthcoming). The Perinatal Exercise Specialist: Evidence, Practice and Applied Skills. Routledge Book Proposal.",
    "Regulated Qualifications Framework (RQF) & Framework for Higher Education Qualifications (FHEQ) Standards.",
    "Active Pregnancy Foundation Principles and UK Educational Frameworks.",
]
_DISCLAIMER = (
    "This Knowledge Companion retrieves content directly from the indexed textbook. "
    "Answers are for educational use only and do not replace clinical judgement or the "
    "advice of a qualified healthcare professional. Always defer to your physician or "
    "midwife for medical decisions."
)


@router.get("/meta", response_model=BookMetaResponse)
async def book_meta() -> BookMetaResponse:
    """Return the book metadata used by the landing page."""
    return BookMetaResponse(
        title=_BOOK_TITLE,
        authors=_BOOK_AUTHORS,
        references=_BOOK_REFERENCES,
        disclaimer=_DISCLAIMER,
        namespace=api_settings.pinecone_namespace,
    )
