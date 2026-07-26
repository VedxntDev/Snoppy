import {select, isCancel} from "@clack/prompts";
import chalk from "chalk"
import figlet from "figlet"
import { runCliMode } from "../modes/cli";
import { runTelegramMode } from "../modes/telegram";

export type StartupMode = "menu" | "cli" | "telegram";

const BANNER_FONT = 'ANSI Shadow';
const SHADOW = chalk.hex('#f7c850');
const FACE = chalk.hex('#e8dcf8').bold

function printBannerWithShadow(ascii: string) {

  const bannerLines = ascii.replace(/\s+$/, '').split('\n');
  const maxLen = Math.max(...bannerLines.map((l) => l.length), 0);
  const rowWidth = maxLen + 2;

  for (const line of bannerLines) {
    console.log(SHADOW(('  ' + line).padEnd(rowWidth)));
  }
  process.stdout.write(`\x1b[${bannerLines.length}A`);
  for (const line of bannerLines) {
    console.log(FACE(line.padEnd(rowWidth)));
  }
  console.log();
}

export async function runHello(defaultMode: StartupMode = "menu") {

    let ascii:string;
    try {
        ascii = figlet.textSync("Snoppy", {font:BANNER_FONT})

    } catch (error){

        ascii = figlet.textSync("Snoppy", {font:"Standard"})

    }
    printBannerWithShadow(ascii)

    let mode: string | symbol;

    if (defaultMode === "menu") {
        mode = await select({
            message:"Which mode you want to choose ?",
            options:[
                {value:"cli", label: "CLI"},
                {value: "telegram", label: "Telegram"},
                {value: "exit", label:"Exit"}
            ]
        });
    } else {
        mode = defaultMode;
    }

    if (isCancel(mode) || mode === "exit") {
        console.log(chalk.dim("\nGoodbye :<...\n"));
        return;
    }

    if (mode === "cli") {
        await runCliMode();
    } else if (mode === "telegram") {
        await runTelegramMode();
    }
}