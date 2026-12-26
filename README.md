# Snoopy

Snoopy remembers your next step on each Git branch and flags committed changes to files you had in progress. Optional AI modes answer questions, plan changes and propose edits.

## Start without a key

In this source checkout with Bun 1.3+ and Git installed, run the following.

```sh
bun install --frozen-lockfile
bun link
```

In any trusted Git repository with a commit, try this sequence. You can also run the commands with `bun run /absolute/path/to/Snoppy/index.ts` in place of `snoopy`.

```sh
snoopy pause "Test login after the token expires"
snoopy resume
snoopy forget
```

A new pause replaces the previous note on this branch in this worktree. Resume compares local commits and file metadata. It never fetches remote changes. Notes and paths are plaintext in the local Git directory, and shell history can retain notes. Keep secrets out. See [the product brief](BRIEF.md) for an example, caveats and feature overview.

## Optional AI setup

The repository name and legacy executable retain the spelling Snoppy.

Create a local, untracked `.env` in the clone. Replace the placeholders with your OpenRouter key and a model ID that supports tool calling.

```dotenv
OPENROUTER_API_KEY=your_key
OPENROUTER_DEFAULT_MODEL=your_model_id
```

```sh
bun run index.ts doctor
bun run index.ts cli
```

The offline check catches missing settings and placeholders. It cannot verify credentials or provider access. Choose Ask Mode and try “Where does the CLI choose a mode?” Look for `tui/runHello.ts` and `modes/cli.ts`.

For another repository, export those variables in your shell, switch to that directory and run `bun run /absolute/path/to/Snoppy/index.ts cli`. The current working directory determines which project is inspected.

## Workflows

- **Ask** explores the project and optionally saves the answer to Markdown after approval.
- **Plan** generates selectable steps. Confirm execution, then review proposed changes.
- **Agent** stages edits and commands. Choose individual review to inspect diffs before approving. Commands execute with your user permissions.
- **Telegram** requires `TELEGRAM_BOT_TOKEN` and a numeric `TELEGRAM_OWNER_ID`. Start a private chat with the bot, run `bun run index.ts doctor --telegram`, then launch `bun run index.ts hi` and choose Telegram.

Prompts and code excerpts may be sent to model providers. Provider fees may apply. Only work in trusted projects you have permission to share. Set `FIRECRAWL_API_KEY` only if you want web tools. Keep secrets out of the workspace and review commands before execution.

## Development

Run `bun run check` for type checking and offline tests. Open [the homepage](index.html), [Command Club](commands.html) or [the searchable guide](docs.html). Its examples are scripted and do not contact an AI provider. The build in vercel.json publishes the three pages, styles, browser scripts and artwork.

See [the product strategy and implementation plan](PRODUCT.md) for rollout gates, GTM experiments and remaining reliability work.
