"""Checks the LLM's evidence and calculates the score in plain code."""
import re
import unicodedata

from models import AnalysisResult, LlmAnalysis, SkillCheck, SkillResult

WEIGHTS = {"must": 2, "nice": 1}


def _normalise(text: str) -> str:
    # NFKC turns PDF ligatures such as the single character "\ufb02" into plain "fl".
    text = unicodedata.normalize("NFKC", text)
    return re.sub(r"\s+", " ", text).strip().lower()


def evidence_in_resume(evidence: str, resume_text: str) -> bool:
    """True if the quote is in the resume as whole words, so "Java" does not match "JavaScript" or "C" match "C++"."""
    quote = _normalise(evidence)
    if not quote:
        return False
    return re.search(rf"(?<!\w){re.escape(quote)}(?![\w#]|\+\+)", _normalise(resume_text)) is not None


def _check(skill: SkillCheck, resume_text: str) -> SkillResult:
    if not skill.evidence.strip():
        status = "missing"
    elif evidence_in_resume(skill.evidence, resume_text):
        status = "matched"
    else:
        status = "unverified"
    return SkillResult(
        skill=skill.skill, importance=skill.importance, status=status, evidence=skill.evidence
    )


def build_result(analysis: LlmAnalysis, resume_text: str) -> AnalysisResult:
    """Score = weight of matched skills / weight of all skills. Must-have skills count double."""
    unique = {_normalise(s.skill): s for s in reversed(analysis.skills)}
    skills = [_check(s, resume_text) for s in reversed(unique.values())]
    total = sum(WEIGHTS[s.importance] for s in skills)
    matched = sum(WEIGHTS[s.importance] for s in skills if s.status == "matched")
    return AnalysisResult(
        score=round(100 * matched / total) if total else 0,
        summary=analysis.summary,
        strengths=analysis.strengths,
        suggestions=analysis.suggestions,
        skills=skills,
    )
