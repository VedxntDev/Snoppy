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
- **Agent** stages edits and commands. Review each diff before approving. Commands execute with your user permissions.
- **Telegram** requires `TELEGRAM_BOT_TOKEN` and a numeric `TELEGRAM_OWNER_ID`. Start a private chat with the bot, run `bun run index.ts doctor --telegram`, then launch `bun run index.ts hi` and choose Telegram.

Prompts and code excerpts may be sent to model providers. Provider fees may apply. Only work in trusted projects you have permission to share. Set `FIRECRAWL_API_KEY` only if you want web tools. Keep secrets out of the workspace and review commands before execution.

## Development

Run `bun run check` for type checking and offline tests. Open [the homepage](index.html), [Command Club](commands.html) or [the searchable guide](docs.html). Its examples are scripted and do not contact an AI provider. The build in vercel.json publishes the three pages, styles, browser scripts and artwork.

See [the product strategy and implementation plan](PRODUCT.md) for rollout gates, GTM experiments and remaining reliability work.

## Local recovery in 0.1.0

Run `bun run setup` from the clone to install and link. Run `bun run demo` to create a disposable Git repo with one overlap. Use `bun unlink` from the clone to unregister it. Keep Git installed. The compiled CLI from `bun run build:cli` runs without Bun on the matching OS and architecture.

| Command | Behavior |
|---|---|
| `snoopy resume` | Shows dirty paths and last commit even with no note. Available in the launcher before AI setup. |
| `snoopy resume --diff [path]` | Shows at most 8,000 characters for a selected repository-relative path. Defaults to the first overlap, then local work, then another committed change. Untracked file contents are omitted. |
| `snoopy resume --all` or `--json` | Full collected paths or version 1 structured data. May contain private names and notes. Respect warnings about partial scans. |
| `snoopy pause` | Prompt or stdin. Replaces one note per branch in the current worktree. |
| `snoopy list` | Local records across branches, including older records with unknown labels. |
| `snoopy check -- git diff --check` | Executes exactly the supplied program and arguments. Records latest historical outcome and revision, never command arguments or logs. Uses the child's exit status. |
| `snoopy handoff` | Counts and historical check preview. No automatic publishing. |
| `snoopy forget` | Removes both current records. `snoopy prune --days 30` removes all records older than 30 days in this worktree. |
| `snoopy ask "Where are modes selected?"` | Direct AI question with read tools. File reads include line numbers. Verify model citations. |
| `snoopy resume --ask` | Preview the report before sending it to the provider without tools. Combining with --diff can include source text. |

Unborn branches support resume. Commit once before saving notes and checks. Local file detection uses size, mtime and Git status. It can miss edits or report timestamp-only changes. A historical result does not verify today’s working tree. The scanner warns on partial results and refuses to replace a note after an incomplete scan. A branch rename does not move records.

### Integrations and project controls

- Source `integrations/snoopy.sh` in Bash or Zsh for the optional `snoopy_switch branch` function. Blank input cancels. Remove with `unset -f snoopy_switch`. No profile hooks are installed.
- Package `integrations/vscode` with VSCE and use Install from VSIX in VS Code or Cursor. Set the machine-level executable path if necessary. The two command palette actions use the selected trusted local workspace.
- Telegram starts read-only. Only `snoopy telegram --allow-edits` enables remote file proposals for the session. Only the private owner can respond. Buttons expire in five minutes and remote shells are disabled. Use trusted workspaces and review the full changes locally when the Telegram preview is truncated.
- The current working directory can contain a shared `.snoopy-policy.json`. Example below. It narrows agent tool privileges, not direct Git utilities or user-run checks. Set `readOnly` to disable agent file mutations as well. This is an application setting, not OS isolation.

```json
{"disableShell":true,"excludeNames":["private"],"maxSteps":20,"maxTokens":50000}
```

Use `SNOOPY_MAX_STEPS` and `SNOOPY_MAX_TOKENS` to set local run limits (defaults 40 and 100000). The tighter project limit wins. Accounting uses reported usage after each step. Missing usage, provider pricing and in-flight requests prevent a hard currency cap. Each generation has a two-minute timeout. Local Plan shares limits across planning and execution. File approvals default to reject. Stale or unsafe targets stop application. Already applied files and arbitrary approved shell effects are not automatically rolled back.

See [the implementation roadmap](ROADMAP.md) for pilot criteria and the original product hypotheses.

For a conservative **estimated** spend threshold, set both `SNOOPY_BUDGET_USD` and `SNOOPY_USD_PER_MILLION` to positive numbers. Supply the higher applicable token rate for your chosen model. Snoopy converts this to a token allowance and stops if reported usage is missing. Other charges and a final request can still exceed the estimate. Set an account-side limit with your provider for billing control.
