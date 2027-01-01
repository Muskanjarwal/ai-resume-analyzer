import pytest
from fastapi.testclient import TestClient

import llm
import main
from limits import UsageLimit
from models import LlmAnalysis, SkillCheck
from pdf_text import ResumeError, extract_text
from scoring import build_result, evidence_in_resume

JOB = "We need a backend engineer with Java, PostgreSQL and Kubernetes experience."


def make_pdf(pages: list[str]) -> bytes:
    """A tiny valid PDF with one line of text per page."""
    objects = ["<< /Type /Catalog /Pages 2 0 R >>", "",
               "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    kids = []
    for text in pages:
        stream = f"BT /F1 12 Tf 50 700 Td ({text}) Tj ET"
        objects.append(f"<< /Length {len(stream)} >>\nstream\n{stream}\nendstream")
        objects.append("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
                       f"/Resources << /Font << /F1 3 0 R >> >> /Contents {len(objects)} 0 R >>")
        kids.append(f"{len(objects)} 0 R")
    objects[1] = f"<< /Type /Pages /Kids [{' '.join(kids)}] /Count {len(kids)} >>"
    out, offsets = "%PDF-1.4\n", []
    for number, body in enumerate(objects, 1):
        offsets.append(len(out))
        out += f"{number} 0 obj\n{body}\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n"
    out += "".join(f"{o:010} 00000 n \n" for o in offsets)
    out += f"trailer << /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF"
    return out.encode()


def analysis(*skills: tuple[str, str, str]) -> LlmAnalysis:
    return LlmAnalysis(summary="s", strengths=[], suggestions=[],
                       skills=[SkillCheck(skill=a, importance=b, evidence=c) for a, b, c in skills])


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(main, "usage", UsageLimit())
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


def post(client, pdf: bytes, job: str = JOB):
    return client.post("/api/analyze", data={"job_description": job},
                       files={"resume": ("r.pdf", pdf, "application/pdf")})


def test_evidence_matches_whole_words_only():
    assert not evidence_in_resume("Java", "JavaScript developer")
    assert evidence_in_resume("spring   boot", "Used Spring\nBoot daily")
    assert evidence_in_resume("C#", "Languages: C#, SQL")
    assert evidence_in_resume("C++", "Languages: C++, SQL")
    assert evidence_in_resume("C", "Languages: C/C++")
    assert evidence_in_resume("Java", "Java+Spring")
    assert not evidence_in_resume("C", "Languages: C++, C#")
    assert evidence_in_resume("workflow", "Designed a work\ufb02ow")


def test_score_weights_must_have_double():
    result = build_result(analysis(("Java", "must", "Java"), ("Go", "nice", "")), "Java")
    assert result.score == 67


def test_invented_evidence_is_flagged_and_not_scored():
    result = build_result(analysis(("Kubernetes", "must", "Ran Kubernetes")), "Java developer")
    assert result.score == 0
    assert result.skills[0].status == "unverified"


def test_duplicate_skills_count_once_and_empty_list_is_zero():
    result = build_result(analysis(("Java", "must", "Java"), ("java ", "must", "")), "Java")
    assert [s.status for s in result.skills] == ["matched"]
    assert build_result(analysis(), "Java").score == 0


def test_reads_every_page():
    text = extract_text(make_pdf(["First page", "Second page"]))
    assert "First page" in text and "Second page" in text


@pytest.mark.parametrize("data", [b"not a pdf", make_pdf([""]), make_pdf(["x"] * 11)])
def test_bad_pdfs_are_rejected(data):
    with pytest.raises(ResumeError):
        extract_text(data)


def test_analyze_end_to_end_with_fake_llm(client):
    main.app.dependency_overrides[main.get_analyzer] = lambda: (
        lambda resume, job: analysis(("Java", "must", "Java"), ("Kubernetes", "must", "")))
    response = post(client, make_pdf(["Java developer"]))
    assert response.status_code == 200
    assert response.json()["score"] == 50


def test_error_responses(client, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    pdf = make_pdf(["Java"])
    assert post(client, pdf).status_code == 503
    assert post(client, b"nope").status_code == 422
    assert post(client, pdf, job="short").status_code == 422
    assert post(client, b"x" * (main.MAX_BYTES + 1)).status_code == 413

    def broken(resume, job):
        raise RuntimeError("secret detail")
    main.app.dependency_overrides[main.get_analyzer] = lambda: broken
    response = post(client, pdf)
    assert response.status_code == 502 and "secret" not in response.text


def test_llm_call_uses_structured_output(monkeypatch):
    seen = {}

    class FakeClient:
        def __init__(self, **kwargs):
            self.interactions = self

        def create(self, **kwargs):
            seen.update(kwargs)
            return type("R", (), {"output_text": analysis(("Java", "must", "Java")).model_dump_json()})

    monkeypatch.setenv("GEMINI_API_KEY", "test")
    monkeypatch.setattr(llm.genai, "Client", FakeClient)
    assert llm.analyze("Java {dev}", JOB).skills[0].skill == "Java"
    assert "Java {dev}" in seen["input"] and "schema" in seen["response_format"]


def test_usage_limits():
    limit = UsageLimit(per_visitor_hour=2, total_per_day=3)
    assert limit.allow("a", 0) and limit.allow("a", 1)
    assert not limit.allow("a", 2)
    assert limit.allow("b", 3)
    assert not limit.allow("c", 4)
    assert limit.allow("c", 86401)


def test_api_returns_429_when_limit_is_reached(client, monkeypatch):
    monkeypatch.setattr(main, "usage", UsageLimit(per_visitor_hour=0))
    assert post(client, make_pdf(["Java"])).status_code == 429


def test_backup_model_is_used_when_the_first_fails(monkeypatch):
    tried = []

    class FakeClient:
        def __init__(self, **kwargs):
            self.interactions = self

        def create(self, model, **kwargs):
            tried.append(model)
            if model == "busy-model":
                raise RuntimeError("503")
            return type("R", (), {"output_text": analysis().model_dump_json()})

    monkeypatch.setenv("GEMINI_API_KEY", "test")
    monkeypatch.setenv("GEMINI_MODEL", "busy-model")
    monkeypatch.setattr(llm.genai, "Client", FakeClient)
    llm.analyze("Java", JOB)
    assert tried == ["busy-model", llm.BACKUP_MODEL]


def test_only_the_website_may_call_from_a_browser(client):
    def allowed(origin):
        return client.get("/api/health", headers={"origin": origin}).headers.get("access-control-allow-origin")
    assert allowed("https://muskanjarwal.github.io") == "https://muskanjarwal.github.io"
    assert allowed("https://example.com") is None
