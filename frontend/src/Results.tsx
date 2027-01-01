import type { Analysis, Skill } from "./api";

const GROUPS: { status: Skill["status"]; title: string; note?: string }[] = [
  { status: "matched", title: "Matched skills" },
  { status: "missing", title: "Missing skills" },
  {
    status: "unverified",
    title: "Could not verify",
    note: "The AI quoted text that is not in the resume, so these do not count towards the score.",
  },
];

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </section>
  );
}

export default function Results({ result }: { result: Analysis }) {
  return (
    <div className="results" aria-live="polite">
      <section className="score">
        <div>
          <b>{result.score}%</b>
          <span>match</span>
        </div>
        <div>
          <progress max={100} value={result.score} aria-label="Match score" />
          <p>{result.summary}</p>
          <small>Matched skills ÷ all skills in the job. Must-have skills count double.</small>
        </div>
      </section>

      {GROUPS.map(({ status, title, note }) => {
        const skills = result.skills.filter((s) => s.status === status);
        if (skills.length === 0) return null;
        return (
          <section key={status} className={status}>
            <h2>{title} ({skills.length})</h2>
            {note && <p>{note}</p>}
            <ul className="skills">
              {skills.map((s) => (
                <li key={s.skill}>
                  <strong>{s.skill}</strong>
                  <em>{s.importance === "must" ? "Must have" : "Nice to have"}</em>
                  {s.evidence && <q>{s.evidence}</q>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <List title="Strengths" items={result.strengths} />
      <List title="How to improve" items={result.suggestions} />
    </div>
  );
}
