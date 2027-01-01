import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { analyzeResume, type Analysis } from "./api";
import Results from "./Results";
import { SAMPLE } from "./sample";

const MAX_BYTES = 5 * 1024 * 1024;
const MIN_JOB_LENGTH = 30;
const REPO = "https://github.com/Muskanjarwal/ai-resume-analyzer";

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [job, setJob] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [dragging, setDragging] = useState(false);
  const report = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result) report.current?.scrollIntoView?.({ block: "start" });
  }, [result]);

  useEffect(() => {
    if (!loading) return setSlow(false);
    const timer = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(timer);
  }, [loading]);

  function chooseFile(next: File | undefined) {
    if (!next) return;
    if (!next.name.toLowerCase().endsWith(".pdf")) return setError("Please choose a PDF file.");
    if (next.size > MAX_BYTES) return setError("The file is larger than 5 MB.");
    setError("");
    setFile(next);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (!loading) chooseFile(event.dataTransfer.files[0]);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      setResult(await analyzeResume(file, job.trim()));
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function showSample() {
    setError("");
    setResult(SAMPLE);
  }

  const ready = file !== null && job.trim().length >= MIN_JOB_LENGTH && !loading;

  return (
    <>
      <nav>
        <span className="brand">AI Resume Analyzer</span>
        <a href={REPO}>View code on GitHub</a>
      </nav>

      <main>
        <header>
          <h1>
            See what your resume <mark>actually proves</mark>
          </h1>
          <p>
            Add a resume and a job description. You get a match score, and the exact line behind
            every skill it finds.
          </p>
        </header>

        <form onSubmit={onSubmit}>
          <label
            className={`drop${dragging ? " dragging" : ""}${file ? " chosen" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <span className="sheet" aria-hidden="true">
              <i /><i /><i /><i /><i />
            </span>
            <strong>{file ? file.name : "Choose or drop your resume"}</strong>
            <span>{file ? "Click to change" : "PDF, up to 5 MB"}</span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              aria-label="Resume PDF"
              disabled={loading}
              onChange={(e) => chooseFile(e.target.files?.[0])}
            />
          </label>

          <label className="job">
            Job description
            <textarea
              rows={10}
              maxLength={15000}
              value={job}
              disabled={loading}
              placeholder="Paste the full job description here"
              onChange={(e) => setJob(e.target.value)}
            />
          </label>

          <div className="actions">
            <button className="primary" disabled={!ready}>
              {loading ? "Analyzing…" : "Analyze resume"}
            </button>
            <button type="button" className="plain" onClick={showSample} disabled={loading}>
              View a sample report
            </button>
            <small>Your resume is sent to Google Gemini for analysis. This app does not save it.</small>
          </div>
        </form>

        <div role="status">
          {loading && <div className="bar" />}
          {slow && <p className="wait">Still working. The free server can take a minute to wake up.</p>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}

        <div ref={report}>
          {result && <Results result={result} sample={result === SAMPLE} />}
        </div>
      </main>

      <footer>Built by Muskan Jarwal with React, FastAPI and Gemini</footer>
    </>
  );
}
