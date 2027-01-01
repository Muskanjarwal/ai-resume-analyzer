import type { Analysis, Skill } from "./api";

const STATUSES: { status: Skill["status"]; label: string }[] = [
  { status: "matched", label: "matched" },
  { status: "missing", label: "missing" },
  { status: "unverified", label: "not verified" },
];

const NO_QUOTE = "Nothing in the resume shows this.";
const CIRCUMFERENCE = 2 * Math.PI * 52;

function Score({ value }: { value: number }) {
  return (
    <div className="ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="52" />
        <circle
          cx="60" cy="60" r="52" className="value"
          strokeDasharray={`${(value / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
        />
      </svg>
      <p><b>{value}%</b>match</p>
    </div>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h3>{title}</h3>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </section>
  );
}

export default function Results({ result, sample }: { result: Analysis; sample: boolean }) {
  const groups = STATUSES.map((group) => ({
    ...group,
    skills: result.skills.filter((s) => s.status === group.status),
  })).filter((group) => group.skills.length > 0);

  return (
    <article className="report">
      {sample && <p className="sample">Sample report for a made-up candidate</p>}

      <div className="top">
        <Score value={result.score} />
        <div>
          <h2>Match report</h2>
          <p>{result.summary}</p>
          <p className="counts">
            {groups.map(({ status, label, skills }) => (
              <span key={status} className={status}>{skills.length} {label}</span>
            ))}
          </p>
        </div>
      </div>

      <ul className="skills">
        {groups.flatMap(({ status, skills }) =>
          skills.map((s) => (
            <li key={s.skill} className={status}>
              <div>
                <strong>{s.skill}</strong>
                <span>{s.importance === "must" ? "Must have" : "Nice to have"}</span>
              </div>
              <div>
                {status === "matched" && <q>{s.evidence}</q>}
                {status === "missing" && NO_QUOTE}
                {status === "unverified" && (
                  <>
                    <s>{s.evidence}</s>
                    <small>The AI quoted this, but it is not in the resume. Not counted.</small>
                  </>
                )}
              </div>
            </li>
          )),
        )}
      </ul>

      <div className="advice">
        <List title="Strengths" items={result.strengths} />
        <List title="How to improve" items={result.suggestions} />
      </div>

      <p className="method">
        The score is matched skills divided by all skills in the job. Must-have skills count double.
      </p>
    </article>
  );
}
