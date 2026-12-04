import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { generate, synthesize } = vi.hoisted(() => ({ generate: vi.fn(), synthesize: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/perspectives.functions", () => ({ generatePerspectives: generate, synthesizeSolution: synthesize }));

import { Route } from "@/routes/index";

beforeEach(() => {
  generate.mockResolvedValue({ ok: true, result: {
    perspectives: [{ role: "Student", priorities: "Affordable learning", concerns: "Limited time", opportunities: "Practice skills", action: "Try a course" }],
    similarities: [], differences: [], challenges: [],
  } });
  synthesize.mockResolvedValue({ ok: true, solution: "Try a short course and review your progress.", rounds: [{ round: 1, approved: true, issues: [] }], agreed: true });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

async function startProblem() {
  const Page = Route.options.component;
  if (!Page) throw new Error("Missing index component");
  render(<Page />);
  fireEvent.change(screen.getByLabelText("Describe your problem or situation"), { target: { value: "How can I prepare for a changing job market?" } });
  fireEvent.click(screen.getByRole("button", { name: "Student" }));
  fireEvent.change(screen.getByLabelText("Custom perspective"), { target: { value: "Nurse" } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  fireEvent.change(screen.getByLabelText("Custom perspective"), { target: { value: "fgd" } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  fireEvent.click(screen.getByRole("button", { name: "Generate Perspectives" }));
  await screen.findByRole("button", { name: "New problem" });
}

describe("New problem", () => {
  it("rejects Student in the Add field before or after selecting the preset without generating", () => {
    const Page = Route.options.component;
    if (!Page) throw new Error("Missing index component");
    render(<Page />);
    fireEvent.change(screen.getByLabelText("Custom perspective"), { target: { value: "student" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("alert")).toHaveTextContent("already available above");
    expect(screen.getByRole("button", { name: "Student" })).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: "Student" }));
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("alert")).toHaveTextContent("already available above");
    expect(screen.getByRole("button", { name: "Student" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
    expect(generate).not.toHaveBeenCalled();
  });

  it("clears the problem, preset and custom perspectives, and custom warning", async () => {
    await startProblem();
    fireEvent.click(screen.getByRole("button", { name: "New problem" }));
    expect(screen.getByLabelText("Describe your problem or situation")).toHaveValue("");
    expect(screen.getByLabelText("Custom perspective")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Employer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Student" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("button", { name: /Nurse/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Generate Perspectives" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Please describe your problem or situation.");
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("clears notes, selected insights, final solution and feedback before another problem", async () => {
    await startProblem();
    fireEvent.click(screen.getByRole("button", { name: "Helpful" }));
    fireEvent.click(screen.getByRole("button", { name: "4. Build" }));
    const insight = screen.getAllByRole("checkbox").at(0);
    if (!insight) throw new Error("Missing selectable insight");
    fireEvent.click(insight);
    fireEvent.change(screen.getByLabelText("Your thoughts (optional)"), { target: { value: "Keep the course affordable." } });
    fireEvent.click(screen.getByRole("button", { name: "Draft a solution from my insights" }));
    await waitFor(() => expect(screen.getByLabelText("Final solution")).toHaveValue("Try a short course and review your progress."));
    fireEvent.click(screen.getByRole("button", { name: "New problem" }));
    fireEvent.click(screen.getByRole("button", { name: "Try the example" }));
    fireEvent.click(screen.getByRole("button", { name: "Generate Perspectives" }));
    await screen.findByRole("button", { name: "New problem" });
    expect(screen.getByRole("button", { name: "Helpful" })).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: "4. Build" }));
    expect(screen.getByLabelText("Your thoughts (optional)")).toHaveValue("");
    expect(screen.getByLabelText("Final solution")).toHaveValue("");
    expect(screen.getByText("0 insights selected")).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")[0]).not.toBeChecked();
  });

  it.each(["dog", "pizza", "toaster"])("rejects %s without retry or generation, and allows Dog Trainer", (label) => {
    const Page = Route.options.component;
    if (!Page) throw new Error("Missing index component");
    render(<Page />);
    fireEvent.change(screen.getByLabelText("Custom perspective"), { target: { value: label } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByLabelText("Custom perspective")).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
    expect(generate).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Custom perspective"), { target: { value: "Dog Trainer" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("button", { name: /Dog Trainer/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the reviewed draft editable and sends the generated perspectives to review", async () => {
    await startProblem();
    fireEvent.click(screen.getByRole("button", { name: "4. Build" }));
    const insight = screen.getAllByRole("checkbox")[0];
    if (!insight) throw new Error("Missing selectable insight");
    fireEvent.click(insight);
    fireEvent.click(screen.getByRole("button", { name: "Draft a solution from my insights" }));
    await waitFor(() => expect(screen.getByLabelText("Final solution")).toHaveValue("Try a short course and review your progress."));
    expect(synthesize).toHaveBeenCalledWith({ data: { problem: "How can I prepare for a changing job market?", insights: ["Affordable learning"], notes: "", perspectives: ["Student"] } });
    expect(screen.getByRole("region", { name: "Plan review" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Final solution"), { target: { value: "My own revised plan." } });
    expect(screen.getByLabelText("Final solution")).toHaveValue("My own revised plan.");
    expect(synthesize).toHaveBeenCalledTimes(1);
  });

  it("shows the remaining perspective arguments when the review limit is reached", async () => {
    synthesize.mockResolvedValueOnce({ ok: true, solution: "Latest reviewed plan.", agreed: false, rounds: [1, 2, 3].map((round) => ({ round, approved: false, issues: [{ perspective: "Student", argument: "Check course affordability." }] })) });
    await startProblem();
    fireEvent.click(screen.getByRole("button", { name: "4. Build" }));
    const insight = screen.getAllByRole("checkbox")[0];
    if (!insight) throw new Error("Missing selectable insight");
    fireEvent.click(insight);
    fireEvent.click(screen.getByRole("button", { name: "Draft a solution from my insights" }));
    await waitFor(() => expect(screen.getByLabelText("Final solution")).toHaveValue("Latest reviewed plan."));
    expect(screen.getAllByText("Check course affordability.", { exact: false })).toHaveLength(3);
    expect(screen.getByRole("button", { name: "See reflection summary" })).toBeEnabled();
  });

  it("preserves notes, selected insights and an existing plan when review fails", async () => {
    synthesize.mockResolvedValueOnce({ ok: false, error: "Couldn't draft and review a solution. Please try again." });
    await startProblem();
    fireEvent.click(screen.getByRole("button", { name: "4. Build" }));
    const insight = screen.getAllByRole("checkbox")[0];
    if (!insight) throw new Error("Missing selectable insight");
    fireEvent.click(insight);
    fireEvent.change(screen.getByLabelText("Your thoughts (optional)"), { target: { value: "Keep it affordable." } });
    fireEvent.change(screen.getByLabelText("Final solution"), { target: { value: "My existing plan." } });
    fireEvent.click(screen.getByRole("button", { name: "Redraft from my thoughts + insights" }));
    await screen.findByRole("alert");
    expect(screen.getByLabelText("Final solution")).toHaveValue("My existing plan.");
    expect(screen.getByLabelText("Your thoughts (optional)")).toHaveValue("Keep it affordable.");
    expect(insight).toBeChecked();
    expect(screen.getByRole("button", { name: "Redraft from my thoughts + insights" })).toBeEnabled();
  });
});