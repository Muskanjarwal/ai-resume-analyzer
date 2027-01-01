"""HTTP API. Run with: uvicorn main:app --reload"""
import logging
from pathlib import Path
from typing import Annotated, Callable

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

import llm
from limits import UsageLimit
from models import AnalysisResult, LlmAnalysis
from pdf_text import ResumeError, extract_text
from scoring import build_result

load_dotenv()
logger = logging.getLogger("resume-analyzer")
app = FastAPI(title="AI Resume Analyzer")
# The website is on GitHub Pages, so the browser needs permission to call this server.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://muskanjarwal.github.io"],
    allow_methods=["POST"],
)

MAX_BYTES = 5 * 1024 * 1024
usage = UsageLimit()
Analyzer = Callable[[str, str], LlmAnalysis]


def get_analyzer() -> Analyzer:
    return llm.analyze


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/analyze")
def analyze(
    request: Request,
    resume: Annotated[UploadFile, File()],
    job_description: Annotated[str, Form(min_length=30, max_length=15000)],
    analyzer: Annotated[Analyzer, Depends(get_analyzer)],
) -> AnalysisResult:
    data = resume.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "The file is larger than 5 MB.")
    try:
        resume_text = extract_text(data)
    except ResumeError as error:
        raise HTTPException(422, str(error)) from error
    # Behind a hosting proxy the visitor's address is in this header. It can be faked,
    # which is why there is also a daily total.
    visitor = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    if not usage.allow(visitor or (request.client.host if request.client else "unknown")):
        raise HTTPException(429, "Usage limit reached. Please try again later.")
    try:
        analysis = analyzer(resume_text, job_description)
    except llm.LlmNotConfigured as error:
        raise HTTPException(503, str(error)) from error
    except Exception as error:
        logger.exception("LLM call failed")
        raise HTTPException(502, "The AI service failed. Please try again.") from error
    return build_result(analysis, resume_text)


# In production this server also serves the built React app.
DIST = Path(__file__).resolve().parents[1] / "frontend" / "dist"
if DIST.is_dir():
    app.mount("/", StaticFiles(directory=DIST, html=True))
