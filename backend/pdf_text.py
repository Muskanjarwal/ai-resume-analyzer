"""Reads text from every page of a PDF."""
from io import BytesIO

from pypdf import PdfReader
from pypdf.errors import PyPdfError

MAX_PAGES = 10


class ResumeError(ValueError):
    """A problem with the uploaded file that the user can fix."""


def extract_text(data: bytes) -> str:
    try:
        reader = PdfReader(BytesIO(data))
        if reader.is_encrypted:
            raise ResumeError("This PDF is password protected.")
        if len(reader.pages) > MAX_PAGES:
            raise ResumeError(f"Please upload a resume of {MAX_PAGES} pages or fewer.")
        text = "\n".join(page.extract_text() or "" for page in reader.pages).strip()
    except PyPdfError as error:
        raise ResumeError("This file could not be read as a PDF.") from error
    if not text:
        raise ResumeError("No text found. The PDF may be a scanned image.")
    return text
