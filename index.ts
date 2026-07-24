#!/usr/bin/env bun

import { Command } from "commander";
import { runHello } from "./tui/runHello"


const program = new Command();

program
    .name("VedX-Build")
    .description("OpenClaw CLI")
    .version("0.0.1")


program
    .command("hello")
    .description("Show the banner and pick cli or telegram")
    .action(
        async()=>{
            await runHello()

        }
    );

await program.parseAsync(process.argv);    

   