import type { Analysis } from "./api";

/** A made-up candidate, shown only when a visitor asks for the sample report. */
export const SAMPLE: Analysis = {
  score: 73,
  summary:
    "The candidate covers the core backend needs with solid Java and SQL work. Container and messaging experience is the main gap.",
  strengths: ["Owns APIs from design to release", "Tests and monitors production services"],
  suggestions: [
    "Put the payment API bullet first, because it is closest to this role",
    "Add a number to the monitoring bullet, such as time saved",
    "Learn Docker basics by packaging one existing project",
  ],
  skills: [
    { skill: "Java", importance: "must", status: "matched", evidence: "Built payment APIs in Java and Spring Boot" },
    { skill: "SQL", importance: "must", status: "matched", evidence: "Rewrote slow PostgreSQL queries" },
    { skill: "REST APIs", importance: "must", status: "matched", evidence: "Designed 12 REST endpoints" },
    { skill: "Docker", importance: "must", status: "missing", evidence: "" },
    { skill: "Testing", importance: "nice", status: "matched", evidence: "Raised unit test coverage to 90%" },
    { skill: "Monitoring", importance: "nice", status: "matched", evidence: "Set up Grafana alerts" },
    { skill: "Kafka", importance: "nice", status: "unverified", evidence: "Managed Kafka clusters" },
  ],
};
