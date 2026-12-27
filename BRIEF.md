# Snoopy · Right where you left off

Snoopy is a terminal assistant for developers who switch tasks. Leave one sentence on a Git branch. When you return, see your next step, what changed and which files deserve a second look. The basic workflow runs locally without a model or account.

## A two-minute walkthrough

You are debugging an expired login token. An incident pulls you away. You have unfinished edits in the login test and authentication code.

```sh
snoopy pause "Test login after the token expires"
```

Later, after switching back to the same branch and integrating a commit that changes the authentication file, run this.

```sh
snoopy resume
```

An illustrative result, with the time and commit IDs omitted, looks like this.

```text
Next: Test login after the token expires
Review first · committed changes to paths you had in progress (1)
  src/auth.ts
Changed since pause (1)
  src/auth.ts
Still in progress (1)
  tests/login.test.ts
```

Start by checking the new version of auth.ts against your intended test. Snoopy highlights the overlap even when Git reports no merge conflict. It cannot tell who made the change or whether the code is wrong. Nothing runs automatically.

## What you can use today in this draft

| Need | Command | Result |
|---|---|---|
| Switch tasks | `snoopy pause "next step"` | Saves or replaces one local note per branch in this worktree |
| Return after a break | `snoopy resume` | Shows the note and a short list of Git signals |
| Remove the note | `snoopy forget` | Clears the current branch’s checkpoint |
| Understand unfamiliar code | `snoopy cli` → Ask | Explore files and optionally save the answer as Markdown |
| Plan and edit | `snoopy cli` → Plan or Agent | Select steps or review proposed edits and commands before approval |
| Check setup | `snoopy doctor` | Check required settings offline |
| Use a phone | `snoopy hi` → Telegram | Optional remote AI workflows with a configured bot |

The first three need Git with an initial commit and Bun 1.3+. AI features require an OpenRouter key and model. Web tools and Telegram require separate configuration. The website playground uses examples. It cannot see your repository.

## Why developers might come back

The daily moment is getting back to work after review, a meeting or another bug. Git already shows history and status. The extra value is combining **what I meant to do** with **what happened to those files**. It works alongside any editor or coding assistant. A developer can get that value without moving their main coding workflow.

This is a differentiation hypothesis. Validate it with developers who actually switch repositories. Watch whether they use it a second time without a reminder. Ask what they used to reconstruct the task, how long that took and whether the highlighted file changed their next action.

## What to validate next

1. **Forgetting to pause.** Test an optional shell shortcut that offers to save a next step before a branch switch. Keep hooks off by default.
2. **The right amount of context.** Test an opt-in handoff from Resume to Ask with a preview of which paths and note would go to the model. No background uploads.
3. **A reason to check back.** Offer to record a user-selected failing test and show whether its inputs have changed. Ask before rerunning anything.
4. **Feedback in context.** The site opens a prefilled public GitHub issue for review. Ask users to describe the point they got stuck. Never attach a repository or transcript automatically.

## Boundaries

Pause stores plaintext notes, commit ID, time and file metadata under the worktree’s Git directory. It does not save source snapshots, stash changes, fetch a remote or sync devices. Shell history may retain a note. Avoid secrets. Resume compares the two committed trees and local path metadata. Timestamps can create false positives and metadata can miss edits. Renames appear as separate paths. Each list shows up to eight paths and an overflow count. Switching branches, deleting a branch or renaming one does not migrate its note. Use forget before removing a branch.

For setup see [README](README.md). For rollout, pilot design and engineering work see [the product plan](PRODUCT.md).

## 0.1.0 update

Resume also works when you forgot to pause. It shows the current local commit and working changes without guessing what you intended. Ask directly with `snoopy ask`, preview a handoff with `snoopy handoff`, or record a historical result with `snoopy check -- git diff --check`. The CLI supports an interactive pause, a shell shortcut and an optional checkpoint-only AI preview. The [current installation guide](README.md) supersedes the earlier prototype assumptions. Telegram defaults to read-only.
