#!/usr/bin/env bun

import { Command } from "commander";
import { runHello } from "./tui/runHello"

const program = new Command();

program
    .name("Snoppy")
    .description("OpenClaw CLI")
    .version("0.0.1")

program
    .command("hello")
    .description("Show the banner and pick cli or telegram")
    .action(async () => {
        await runHello();
    });

program
    .command("hi")
    .description("Open the main Snoppy menu")
    .action(async () => {
        await runHello();
    });

program
    .command("cli")
    .description("Start Snoppy directly in CLI mode")
    .action(async () => {
        await runHello("cli");
    });

program.action(async () => {
    await runHello();
});

await program.parseAsync(process.argv);

   