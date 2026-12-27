import { expect, mock, test, beforeEach, afterAll } from "bun:test";

let answer: boolean | symbol;
const events: string[] = [];
const steps = ["one", "two"].map((title) => ({
  title,
  description: title,
  id: title,
}));
const previous = process.env.FIRECRAWL_API_KEY;
beforeEach(() => {
  events.length = 0;
  delete process.env.FIRECRAWL_API_KEY;
});
afterAll(() => {
  if (previous !== undefined) process.env.FIRECRAWL_API_KEY = previous;
  mock.restore();
});
mock.module("@clack/prompts", () => ({
  text: async () => "goal",
  confirm: async () => answer,
  isCancel: (v: unknown) => typeof v === "symbol",
}));
mock.module("../modes/plan/planner", () => ({
  generatePlan: async () => ({ goal: "goal", steps }),
}));
mock.module("../modes/plan/selection", () => ({
  printPlan: () => {},
  selectSteps: async () => steps,
}));
mock.module("../modes/agent/approval", () => ({
  runApprovalFlow: async () => {
    events.push("review");
    return true;
  },
}));
mock.module("../modes/agent/agent-tools", () => ({
  createAgentTools: () => ({}),
}));
import { ToolExecutor } from "../modes/agent/tool-executor";
import { spyOn } from "bun:test";
spyOn(ToolExecutor.prototype, "applyApprovedFromTracker").mockImplementation(
  () => {
    events.push("apply");
    return { errors: [], outcomes: [] };
  },
);
spyOn(ToolExecutor.prototype, "clearStaging").mockImplementation(() => {
  events.push("clear");
});
mock.module("../ai/ai.config", () => ({ getAgentModel: () => ({}) }));
mock.module("../modes/plan/web-tools", () => ({
  createWebTools: () => {
    events.push("web");
    return {};
  },
}));
mock.module("ai", () => ({
  stepCountIs: () => 30,
  ToolLoopAgent: class {
    async generate({ prompt }: { prompt: string }) {
      events.push(prompt.split("\n").at(-1)!);
      return { text: "step complete" };
    }
  },
}));
const { runPlanMode } = await import("../modes/plan/orchestrator");
test("No and Escape stop before execution", async () => {
  for (answer of [false, Symbol("escape")]) {
    await runPlanMode();
    expect(events).toEqual([]);
  }
});
test("text from a step does not skip later steps or review", async () => {
  answer = true;
  await runPlanMode();
  expect(events).toEqual(["one", "two", "review", "apply", "clear"]);
});
