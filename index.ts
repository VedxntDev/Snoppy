#!/usr/bin/env bun

import { checkSetup } from "./ai/setup";
import { Command } from "commander";
import { checkpoint } from "./modes/checkpoint";

const program = new Command();

async function launch(mode?: "cli") {
  const { runHello } = await import("./tui/runHello");
  await runHello(mode);
}

program
  .name("Snoopy")
  .description("Resume Git tasks, ask about code and review AI edits")
  .version("0.0.1");

function runCheckpoint(action: "pause" | "resume" | "forget", note?: string) {
  try {
    console.log(checkpoint(process.cwd(), action, note));
  } catch (error) {
    const message =
      error instanceof Error && !("code" in error) && !("status" in error)
        ? error.message
        : "Check Git access, directory permissions and that this repo has a commit.";
    console.error(message);
    process.exitCode = 1;
  }
}

program
  .command("pause <next>")
  .description("Save or replace this branch’s local next step")
  .action((next) => runCheckpoint("pause", next));
program
  .command("resume")
  .description("Recall the next step and compare Git changes")
  .action(() => runCheckpoint("resume"));
program
  .command("forget")
  .description("Remove this branch’s local note")
  .action(() => runCheckpoint("forget"));

program
  .command("doctor")
  .description("Check local configuration without contacting providers")
  .option("--telegram", "Check Telegram settings too")
  .action(({ telegram }) => {
    if (!checkSetup(telegram)) {
      process.exitCode = 1;
      return;
    }
    console.log(
      "Required settings present. Credentials and network access have not been tested.",
    );
  });

program
  .command("hello")
  .description("Show the banner and pick cli or telegram")
  .action(async () => {
    await launch();
  });

program
  .command("hi")
  .description("Open the main Snoopy menu")
  .action(async () => {
    await launch();
  });

program
  .command("cli")
  .description("Start Snoopy directly in CLI mode")
  .action(async () => {
    await launch("cli");
  });

program.action(async () => {
  await launch();
});

await program.parseAsync(process.argv);
