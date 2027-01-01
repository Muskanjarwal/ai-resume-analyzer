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

export async function analyzeResume(resume: File, jobDescription: string): Promise<Analysis> {
  const body = new FormData();
  body.append("resume", resume);
  body.append("job_description", jobDescription);

  let response: Response;
  try {
    response = await fetch("/api/analyze", { method: "POST", body });
  } catch {
    throw new Error("Could not reach the server. Is the backend running?");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const detail = data?.detail;
    throw new Error(typeof detail === "string" ? detail : "Something went wrong. Please try again.");
  }
  return data;
}
