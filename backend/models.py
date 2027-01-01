"""Data shapes shared by the LLM step, the scoring step and the API."""
from typing import Literal

from pydantic import BaseModel, Field


class SkillCheck(BaseModel):
    skill: str = Field(description="One skill or requirement from the job description")
    importance: Literal["must", "nice"] = Field(description="must = required, nice = preferred")
    evidence: str = Field(
        description="Short exact quote from the resume proving the skill, or an empty string if absent"
    )


class LlmAnalysis(BaseModel):
    """What the LLM returns. It does not return a score: scoring.py calculates that."""

    summary: str = Field(description="2-3 sentence summary of how the resume fits the job")
    strengths: list[str] = Field(description="Up to 4 strengths relevant to this job")
    suggestions: list[str] = Field(description="Up to 5 specific, honest resume improvements")
    skills: list[SkillCheck] = Field(description="Up to 20 distinct skills from the job description")


class SkillResult(BaseModel):
    skill: str
    importance: Literal["must", "nice"]
    status: Literal["matched", "missing", "unverified"]
    evidence: str


class AnalysisResult(BaseModel):
    score: int
    summary: str
    strengths: list[str]
    suggestions: list[str]
    skills: list[SkillResult]
