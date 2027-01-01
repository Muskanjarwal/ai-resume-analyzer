export type Skill = {
  skill: string;
  importance: "must" | "nice";
  status: "matched" | "missing" | "unverified";
  evidence: string;
};

export type Analysis = {
  score: number;
  summary: string;
  strengths: string[];
  suggestions: string[];
  skills: Skill[];
};

/** Empty when FastAPI serves the site itself; the full backend address on GitHub Pages. */
const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export async function analyzeResume(resume: File, jobDescription: string): Promise<Analysis> {
  const body = new FormData();
  body.append("resume", resume);
  body.append("job_description", jobDescription);

  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/analyze`, { method: "POST", body });
  } catch {
    throw new Error("The analysis server is not available right now. You can still view the sample report.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const detail = data?.detail;
    throw new Error(typeof detail === "string" ? detail : "Something went wrong. Please try again.");
  }
  return data;
}
