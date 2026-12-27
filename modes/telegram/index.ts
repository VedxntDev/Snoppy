import { Telegraf } from "telegraf";
import chalk from "chalk";
import { WELCOME } from "./constants";
import { checkSetup } from "../../ai/setup";
import { registerHandlers } from "./handlers";

export async function runTelegramMode(allowWrites = false) {
  if (!checkSetup(true)) {
    process.exitCode = 1;
    return;
  }
  const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN!.trim());
  registerHandlers(bot, allowWrites);
  const stop = () => bot.stop();
  try {
    await bot.telegram.sendMessage(
      process.env.TELEGRAM_OWNER_ID!.trim(),
      WELCOME,
      {
        parse_mode: "Markdown",
      },
    );
    await bot.launch(() => {
      process.once("SIGINT", stop);
      process.once("SIGTERM", stop);
      console.log(chalk.green("Telegram connected. Press Ctrl+C to stop."));
    });
  } catch {
    console.error(
      "Telegram disconnected. Check the bot token, owner ID, chat and network.",
    );
    process.exitCode = 1;
  } finally {
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
  }
}
