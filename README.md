 Snoppy

Snoppy is a Bun-powered AI command line assistant for working with codebases through a simple interactive CLI. It helps with planning, repository Q&A, agent-driven edits, and optional Telegram-based interaction.

The project is built around a small launcher that routes you into one of several focused workflows:

- `CLI` for local work with `agent`, `plan`, and `ask` modes
- `Telegram` for remote interaction through a bot
- `Snoppy hi` for opening the main menu quickly
- `Snoppy cli` for jumping straight into the CLI sub-menu

## What it does

- Interactive CLI with `agent`, `plan`, and `ask` modes
- Optional Telegram bot workflow with commands for `/ask`, `/agent`, and `/plan`
- Codebase-aware tooling for searching files, generating plans, and applying edits
- AI-powered workflows backed by OpenRouter and Firecrawl where enabled
- Built with Bun, TypeScript, Commander, and Clack for a fast terminal experience

## Requirements

- Bun 1.3 or newer
- A valid OpenRouter API key for AI features
- A Firecrawl API key for web-powered plan tools, if you want web search and scraping support
- A Telegram bot token and owner ID if you want Telegram mode

## Install

```bash
bun install
```

## Environment Variables

Create a local `.env` file with the values you need:

```bash
OPENROUTER_API_KEY=your_openrouter_key
OPENROUTER_DEFAULT_MODEL=your_model_id
FIRECRAWL_API_KEY=your_firecrawl_key
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_OWNER_ID=your_telegram_numeric_user_id
```

`OPENROUTER_API_KEY` and `OPENROUTER_DEFAULT_MODEL` are required for AI features. `FIRECRAWL_API_KEY` unlocks web tools inside planning flows. Telegram mode requires both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_OWNER_ID`.

## Run

Open the main launcher and choose a mode:

```bash
bun run index.ts hi
```

Start directly in CLI mode:

```bash
bun run index.ts cli
```

You can also run the app without a subcommand to open the same launcher menu.

## CLI Modes

- `agent` runs the codebase agent workflow
- `plan` generates a step-by-step plan for a goal
- `ask` answers questions about the repository

## Telegram Mode

Telegram mode starts a bot that can respond to `/ask`, `/agent`, and `/plan`. It is intended for remote access to the same core workflows that are available in the CLI.

## Project Structure

- `index.ts` handles the top-level command routing
- `tui/` contains the interactive terminal launcher and banner
- `modes/cli.ts` contains the CLI sub-mode selector
- `modes/agent/` contains the agent workflow and tool execution layer
- `modes/plan/` contains planning logic and web tools
- `modes/ask/` contains the question-answering workflow
- `modes/telegram/` contains the Telegram bot integration

## GitHub description

Snoppy is an interactive Bun-based AI CLI for codebase planning, Q&A, agent-driven workflows, and Telegram access.
description

Snoppy is an interactive Bun-based AI CLI for codebase planning, Q&A, agent-driven workflows, and Telegram access.
