# AI Resume Analyzer

Upload a resume PDF and paste a job description. The app shows a match score, matched and missing skills, and suggestions.

**Website:** https://muskanjarwal.github.io/ai-resume-analyzer/

**Stack:** React, TypeScript, Python, FastAPI, Gemini API

## How it works

1. React sends the PDF and job description to FastAPI.
2. The backend reads the text from every page of the PDF.
3. Gemini returns JSON: the skills the job needs, and a resume quote as proof of each.
4. `scoring.py` checks that each quote is really in the resume. Invented quotes are flagged and not scored.
5. The same code calculates the score: matched skills ÷ all skills, with must-have skills counting double.

The AI finds the skills, but it does not decide the score.

## Run it

```sh
# Terminal 1
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env    # then add your Gemini API key
uvicorn main:app --reload

# Terminal 2
cd frontend
npm install
npm run dev             # open http://localhost:5173
```

## Put it online

GitHub Actions publishes the React site to GitHub Pages on every push to `main`. The FastAPI backend runs on Render, which keeps the Gemini key off the public page.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Muskanjarwal/ai-resume-analyzer)

Render asks for `GEMINI_API_KEY`. If its address is not `ai-resume-analyzer.onrender.com`, save the real one as a repository variable called `API_URL`. Usage is limited to 5 analyses per visitor per hour and 100 a day in total.

## Test it

```sh
cd backend && python -m pytest
cd frontend && npm test && npm run build
```

## Limits

- Scanned PDFs (images with no text) are not supported.
- The AI can list slightly different skills on each run, which can change the score.
- The quote check proves the text exists, not that it fully proves the skill.
