import { useState, type DragEvent, type FormEvent } from "react";
import { analyzeResume, type Analysis } from "./api";
import Results from "./Results";

const MAX_BYTES = 5 * 1024 * 1024;
const MIN_JOB_LENGTH = 30;

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [job, setJob] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function chooseFile(next: File | undefined) {
    if (!next) return;
    if (!next.name.toLowerCase().endsWith(".pdf")) return setError("Please choose a PDF file.");
    if (next.size > MAX_BYTES) return setError("The file is larger than 5 MB.");
    setError("");
    setFile(next);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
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

  const ready = file !== null && job.trim().length >= MIN_JOB_LENGTH && !loading;

  return (
    <main>
      <header>
        <h1>AI Resume Analyzer</h1>
        <p>See how well a resume matches a job, with proof from the resume for every skill.</p>
      </header>

      <form onSubmit={onSubmit}>
        <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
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
            rows={9}
            maxLength={15000}
            value={job}
            disabled={loading}
            placeholder="Paste the full job description here"
            onChange={(e) => setJob(e.target.value)}
          />
        </label>

        <button disabled={!ready}>{loading ? "Analyzing…" : "Analyze resume"}</button>
        <small>Your resume is sent to Google Gemini for analysis. This app does not save it.</small>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {result && <Results result={result} />}
    </main>
  );
}
