import { checkSetup } from "../ai/setup";
import chalk from "chalk";
import { select, isCancel } from "@clack/prompts";
import { runAgentMode } from "./agent/orchestrator";
import { runAskMode } from "./ask/orchestrator";
import { runPlanMode } from "./plan/orchestrator";

export async function runCliMode() {
  if (!checkSetup()) {
    process.exitCode = 1;
    return;
  }
  while (true) {
    const mode = await select({
      message: "Choose CLI sub-mode",
      options: [
        { value: "agent", label: "Agent Mode (experimental)" },
        { value: "plan", label: "Plan Mode" },
        { value: "ask", label: "Ask Mode" },
        { value: "back", label: "Exit" },
      ],
    });

    if (isCancel(mode) || mode === "back") return;

    if (mode === "agent") {
      await runAgentMode();
    } else if (mode === "plan") {
      await runPlanMode();
    } else if (mode === "ask") {
      await runAskMode();
    } else {
      console.log(chalk.yellow("\nThat mode isn't implemented yet.\n"));
    }
  }
}
