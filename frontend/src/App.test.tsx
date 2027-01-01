import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import App from "./App";

const JOB = "Backend engineer with Java and Kubernetes experience needed.";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fillForm(name = "resume.pdf") {
  render(<App />);
  fireEvent.change(screen.getByLabelText("Resume PDF"), { target: { files: [new File(["x"], name)] } });
  fireEvent.change(screen.getByLabelText("Job description"), { target: { value: JOB } });
}

test("shows the score and grouped skills", async () => {
  const body = {
    score: 50, summary: "Good backend fit.", strengths: ["APIs"], suggestions: ["Learn Kubernetes"],
    skills: [
      { skill: "Java", importance: "must", status: "matched", evidence: "Java developer" },
      { skill: "Kubernetes", importance: "must", status: "missing", evidence: "" },
    ],
  };
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body)));
  vi.stubGlobal("fetch", fetchMock);
  fillForm();
  fireEvent.click(screen.getByRole("button"));
  expect(await screen.findByText("50%")).toBeTruthy();
  expect(screen.getByText("Matched skills (1)")).toBeTruthy();
  expect(screen.getByText("Missing skills (1)")).toBeTruthy();
  expect(fetchMock.mock.calls[0][1].body.get("job_description")).toBe(JOB);
});

test("shows the server's error message", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ detail: "No text found." }), { status: 422 })));
  fillForm();
  fireEvent.click(screen.getByRole("button"));
  expect((await screen.findByRole("alert")).textContent).toBe("No text found.");
});

test("rejects files that are not PDFs", () => {
  fillForm("resume.docx");
  expect(screen.getByRole("alert").textContent).toBe("Please choose a PDF file.");
  expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(true);
});
