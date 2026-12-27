# Snoopy | The first minute back

Product and engineering decision memo · 27 December 2026 · reviewed baseline 9376d31

## Decision

Keep Snoopy small. Own one recurring job for developers who switch branches to handle reviews, support and urgent fixes. On return, answer three questions in one screen. What was I trying to do? Which of my files changed? What is the smallest useful check I can run?

The current checkpoint covers the first two when a note exists. Build **snoopy resume without a prior pause** as the next product experiment. Recover useful context when the developer forgot to pause, then let them attach a failing check to the next checkpoint. The promise is useful on the very first run without a model key, even for developers who use another coding agent.

This is a proposed direction, not a verified market advantage. The biggest competitor to test against is the developer's own combination of Git, open editor tabs and a scratchpad. This memo supersedes the order of work in PRODUCT.md. It does not claim the additions have shipped.

## What exists and where it falls short

| Evidence in the current checkout | Consequence |
|---|---|
| index.ts and modes/checkpoint.ts implement pause, resume, forget, hi, hello, cli and doctor. Resume exits early without a note. | The least prepared user gets the least help at precisely the moment of interruption. |
| A checkpoint is a single JSON record per hashed ref inside the worktree Git directory. It records plain text, commit, time and dirty path metadata. | Another pause replaces the note. There is no human-readable index for finding the right branch or old note. |
| Status enumerates all nonignored untracked files and calls lstat per path. Each Git subprocess has a 16 MiB output cap. Names are truncated to eight per list on display. | Large repos need measurements, explicit partial results and a way to inspect the rest. Time and size can mislead. |
| Agent approval offers approve-all first. The executor stages edits, resolves paths lexically and applies approved changes before running shell commands. | Review can be skipped, files may change after staging, and a later failure can leave partial edits. |
| The executor checks a truthy child status and drops captured output. Telegram buttons use generic callbacks and chat-scoped state. | A terminated process can be missed. An old approval must never apply to a newer run. |
| The private package uses Bun and local linking. The website simulates tasks. There is no checked-in CI workflow. | Visitors can play without reaching a working install. The site is a teaching surface, not evidence of activation. |

## Checks performed on the baseline

The local type check and all eight offline tests passed. Coverage includes branch isolation, subdirectory use, note replacement and removal, overlap detection, setup validation and simulated Plan cancellation and completion. Live providers, bot delivery, concurrency and real user retention remain unverified.

A disposable Git repo with an edited tracked file and no note produced only a suggestion to pause. That is a reproduced first-use gap. An additional local benchmark ran 30 fresh Bun processes per case after writing a checkpoint. Each case had one edited tracked file plus the specified number of empty untracked TypeScript files. The timings include process launch, Git calls and rendering. Host was macOS arm64, Git 2.54.0, Bun 1.3.14. Filesystem caches were warm.

| Extra files | Median resume | p95 resume | Checkpoint bytes |
|---:|---:|---:|---:|
| 0 | 39.8 ms | 48.4 ms | 156 |
| 1,000 | 43.2 ms | 47.1 ms | 35,783 |
| 10,000 | 68.3 ms | 77.5 ms | 366,305 |

This does not justify a background indexer. Prioritize usefulness and bounded failure behavior. A large monorepo with nested directories, slow storage or long filenames can behave differently. Measure those separately before promising latency.

Two more source findings affect delivery. In modes/telegram/handlers.ts the accept callback announces success even when the executor returns errors. Return a summary based on actual outcomes and test a mixed batch. In modes/agent/tool-executor.ts the staged view used by modifyFile and the disk view used by readFile differ. A local createFile followed by readFile on the same staged path reproduced “File not found” before approval. A second planning step may see outdated text. Route reads through a bounded, exclusion-aware staged view and test create → read → edit → reject without disk changes. Reserve two days from the optional integration allocation.

## First session design

From an existing Git repo, the proposed command prints an example like this.

```text
$ snoopy resume
fix/login · no saved note
Last local commit   Tighten token expiry checks
Uncommitted         src/auth.ts, tests/login.test.ts
Preview available   src/auth.ts · 2 lines added, 1 removed
```

With a saved checkpoint, show the exact next step, committed overlaps and the last explicitly recorded check. Label old results with their time and revision. A previously passing test never implies the current checkout passes. Offer a bounded preview of the developer-selected diff. Never guess intent from file order. No remote fetch, inference about the author, source upload or command execution on read. With a clean tree and no note, show the last local commit and say there is no unfinished work visible to Git. For a new repo, explain the missing commit. For a non-repo, show how to choose a project.

## Prioritized backlog

P0 items protect the existing product or test the core promise. P1 items depend on pilot evidence. P2 items are options. Costs are rough engineering days including fixture tests, with one experienced Bun/TypeScript developer. These estimates are planning assumptions.

| ID | Addition and why | Acceptance test | Days |
|---|---|---|---|
| P0.1 | Default to individual review. Present the patch, working directory and shell action separately so approval is informed. | Rejecting a file prevents dependent commands. Cancel runs nothing. | 3–4 |
| P0.2 | Recheck canonical paths, exclusions and reviewed file state just before apply. Prevent writes over unexpected edits. | Reject an out-of-root symlink, modified file, changed parent or unexpected create target. Preserve dirty work. | 4–6 |
| P0.3 | Report each action as applied, failed, skipped or unknown. Surface bounded local diagnostics and stop dependent work after failure. | Nonzero exit, signal, timeout and spawn error never display success. Interrupted runs list files already applied. | 3–4 |
| P0.4 | Make Telegram read-only by default. Bind approvals to user, private chat, message, run and expiry before reopening remote writes. | Stale, duplicate and wrong-session callbacks do nothing. Restart invalidates pending approvals. | 2 to restrict, 4–6 to reopen |
| P0.5 | Run frozen install, type checks, offline tests, linked CLI smoke tests and static web build in CI. | Fresh macOS and Linux jobs run without paid keys. A failed job blocks the release process. | 2–3 |
| P0.6 | Extend empty resume with a bounded diff preview and evidence. Make first use useful without a note. | Dirty, clean, detached, unborn, nested and missing-history fixtures each explain their limits. | 3–4 |
| P0.7 | Separate committed changes, local metadata signals and overlapping paths. Add full output and measure large repos. | No overlap labeled a conflict. Show partial scan warning and never replace a good note after a failed scan. | 3–5 |
| P0.8 | Offer snoopy pause with an interactive prompt or stdin. Keep the quoted form. | Empty input and cancellation preserve the prior note. Interactive input stays out of shell history. | 1–2 |
| P0.9 | Ship a tagged Bun install, homepage setup link, tested uninstall and a local example repo. Align product, command and repo naming in docs. | A new user gets a useful result without credentials and can remove the link without deleting project files. | 2–3 |
| P1.1 | Add snoopy list and an explicit branch label to versioned records. Find forgotten tasks across branches. | Old records remain readable. Unknown refs stay labeled unknown. No automatic branch checkout or deletion. | 3–4 |
| P1.2 | Offer an optional shell shortcut to pause before switching. Reduce the capture tax. | Explicit installation and removal, no silent profile edits, exit cleanly on cancellation. | 2–3 |
| P1.3 | Add snoopy check -- followed by a user-chosen executable and arguments. Remember one verification result per branch. | Pass, fail, interruption and stale states tested. Never replay automatically. Store no raw logs or sensitive arguments by default. | 4–6 |
| P1.4 | Add a scoped, read-only diff for the first overlap. Show why a file matters. | Handle deleted, binary, renamed and missing revisions without inventing a diff. Cap output. | 2–3 |
| P1.5 | Add direct quoted Ask with file and line evidence. Let a user preview exactly what a checkpoint contributes. | No provider request before consent. All cited ranges resolve on fixtures. Missing evidence returns an explicit unknown. | 5–8 |
| P1.6 | Add abort, provider error categories, step and cost limits shared across Plan steps. | No retry of a mutation. Preserve the user’s input on recoverable failure. Show unknown cost when pricing is unavailable. | 4–6 |
| P1.7 | Add snoopy resume --json for shell and editor integrations. | Versioned schema, stable exit codes, no color escapes, no prompts or hidden network work. | 2–3 |
| P1.8 | Offer a local handoff preview for standup and review. Keep sharing manual. | Exclude notes, sensitive paths and logs by default. Copy only after preview. Never post automatically. | 2–3 |
| P2.1 | Prototype a command-palette integration only if switching to terminal costs usage. | Reuse JSON output and test with five returning users before maintaining an extension. | 3–5 |
| P2.2 | Package standalone builds if Bun is the dominant install blocker. | Versioned artifacts, verification instructions, clean machine tests and rollback before claiming support. | 5–8 |
| P2.3 | Explore shared team policies only after teams repeatedly request them. | Three independent teams agree to a scoped pilot with a named buyer. No central source collection. | Discovery only |

## Engineering sequence and operating limits

1. Split checkpoint collection, comparison, persistence and rendering. Return typed evidence with revision, scope, source, age and completeness. Resume uses one result model with or without a note. Collect local Git data first. Apply a timeout to Git itself and fall back to grouped untracked directories with an explicit incomplete marker. Skip directory-wide per-file metadata outside a bounded budget and expose omitted counts when known.
2. Keep the existing record readable. Validate schema and dates. Write a new version atomically after successful collection. Preserve unknown versions. Do not run an old command merely because it is stored in a record. Add a retention and deletion policy before storing more than one note per ref.
3. Keep agent execution separate from local reads. Validate at review and apply, stop on mismatch, present a new diff, require fresh approval. Do not reset an entire working tree. File operations and shell effects are not a transaction.
4. Benchmark cold starts on a named machine against three fixture sizes, including many untracked files. Record 30 runs per case, p50, p95, peak memory and Git version. Try a 500 ms p95 budget on the small fixture. For the large case show a partial result within two seconds or revise the design. Use the local baseline above only for comparison.
5. Release behind a tagged build. Use one known-good previous tag for rollback. Never downgrade checkpoint files silently. Stop rollout on lost notes, writes without approval, false success or unexpected disclosure.

## 90-day delivery plan

Capacity assumption is about 60 engineering days over 13 weeks. Reserve ten for support, fixes and review. The backlog is larger than capacity. Cut optional features before cutting readiness tests.

| Window | Engineer | Founder or DevRel | Gate |
|---|---|---|---|
| Week 1 | Restrict remote writes, label mutation flows experimental, add CI and fix false success reporting. | Recruit Bun users and prepare one example project. | Keep the pilot local and read-only except for checkpoint metadata. |
| Weeks 2–3 | Implement P0.6–7, the smallest useful scoped diff and P0.9. | Run the install test after the tagged build exists. | Eight of ten get a useful result unaided in three minutes. |
| Weeks 4–6 | Add P0.8 and harden the existing mutation path with P0.1–3 and consistent staged reads. | Collect five baseline days then ten unprompted working days. | No mutation promotion before safety fixtures pass. Report learning effects and task mix. |
| Weeks 7–9 | Pick one of list, shortcut, check or deeper diff support from observed failures. | Interview returners and dropouts. | Apply the repeat-use decision below. |
| Weeks 10–13 | Stabilize the winner, retest rollback and use remaining capacity for reliability. | Prepare a narrow beta or revise the core loop. | No remote writes until separately verified. |

Budget 8 engineering days for containment, truthful results and CI, 12 for recovery and installation, 14 for capture and remaining safety work, 6 for a pilot winner and 10 for stabilization. These allocations total 50 days. If the estimates run long, remove the optional winner and narrow the release to local reads. Keep unsafe capabilities disabled.

## Go to market

**Initial audience.** Maintainers, freelance developers and small-team engineers who use Git branches and get interrupted at least twice per day. Start with Bun users. Do not spend acquisition budget on users who cannot install the pilot build.

**Message.** “Back from a review? See what you were doing and which files changed.” Show the same task before and after a branch switch. Use an unedited 30-second terminal clip, then link the exact version and a disposable fixture. Use the homepage to explain, Command Club to practice and Docs to get the first real run. Label simulations clearly. Keep Bug Break optional and measure it separately.

| Test | Method | Decision |
|---|---|---|
| Install friction | Watch ten clean installs. Record missing tool, PATH, permission and checkout errors separately. | Fix repeated blockers before increasing traffic. Try a binary only when Bun repeatedly stops installation. |
| Utility versus AI message | After the pilot, compare homepage install links with identical setup flows only if traffic supports a pre-sized test. Do not split ten people into two arms. | Compare first useful results and return interviews. Clicks and stars are weak secondary signals. |
| Habit | Recruit ten branch switchers. Collect five baseline days and ten trial workdays. No usage reminders. Compare similar interruption types. | Use the thresholds below as directional pilot decisions. |
| Distribution | Start with maintainers already using the tool, then one Bun community walkthrough and one repository-specific tutorial. | Continue the channel producing returning users per founder hour. Avoid mass outreach. |
| Feedback | Offer issue templates for setup, incorrect overlap and feature requests. Include a separate private reporting path before broad promotion. | Triage weekly, acknowledge reproducible reports within two working days and attach regression tests to fixes. |

**Primary measure.** Count participants who voluntarily return on at least three distinct days in the second trial week and can name a helpful next action. Record time from reopening to the first intentional edit or check. Add note-writing time to the Snoopy condition. Compare per-person medians with baseline. Include missed pauses, unsuccessful sessions and dropouts separately. Keep slower sessions in the results.

**Pilot thresholds.** Proceed if at least six of ten return on three days in week two and median paired net recovery time falls by at least 20%. If installs fail, fix distribution. If people forget to pause, improve note-free resume or the shortcut. If they open the wrong files, improve evidence ranking. If they repeatedly reconstruct a test, prioritize check. If recovery shows no benefit after two iterations, pause expansion. These thresholds are hypotheses, not statistical proof.

**Data and economics.** Start with a voluntary diary. No default telemetry, source collection or account. Keep the local workflow free and AI bring-your-own-key. Budget 20 founder hours for the first cohort. No payment or rewards for repeated use. Do not pay for acquisition yet. Explore paid team policy and shared receipts only after recurring team demand. No price recommendation without buyer evidence.

## Explicitly deferred

Cross-device sync, permanent background monitoring, an all-editor suite, autonomous deployments, a hosted chat archive, social streaks and another homepage redesign. Each adds maintenance or trust costs without answering whether Snoopy saves time on the next real task.

## Pilot worksheet

Use an anonymous participant code. Keep the worksheet with the participant until they choose to share counts. Do not collect filenames, branch names, screenshots or terminal contents.

| Field | Record |
|---|---|
| Trial day and condition | Baseline or Snoopy, day number, normal work or practice |
| Interruption | Review, urgent fix, meeting or end of day |
| Capture cost | Seconds spent recording context, including existing baseline habits |
| Recovery cost | Seconds from reopening to the first purposeful edit or test |
| Result | Useful next action, wrong lead, abandoned, no opportunity or installation blocked |
| Return | Voluntary or prompted, with or without a note |
| Friction | One sentence about what the developer still had to reconstruct |

For each participant, compute the median of capture plus recovery seconds in each condition. Divide the improvement by their baseline median. Report median improvement across paired participants with nonzero baselines. Report the denominator, missing pairs and abandonment in both groups. Never turn an abandoned attempt into a zero-second success. Keep the ten-person denominator for the return gate. Ask participants who stopped what they used instead.

### First three work items to open

1. **Truthful results across CLI and Telegram.** Engineer owns the executor result type, handler rendering and failure fixtures. A mixed batch must show exactly which work was skipped. Restrict remote mutation while fixing this.
2. **Recovery without a checkpoint.** Engineer owns a read-only fallback in modes/checkpoint.ts and a clean-room CLI fixture. Founder watches the first five users and records whether the fallback produces a more useful next step than Git alone.
3. **Evidence from a real interruption.** Founder owns an opt-in pilot script and one versioned demo repo. Run both a forgotten pause and a recorded pause. Publish the tested build revision beside every demo so users can reproduce it.


## Independent review and final calls

Antigravity Gemini 4 Hydrogen reviewed the draft against the code at 9376d31. The provider reported gemini-4-hydrogen-high. The following decisions incorporate that review. The revised schedule and local measurements are the author’s follow-up.

- **Accepted** the objection that a second return command, originally called `snoopy last`, would split an existing habit. Use resume and add evidence beyond Git status.
- **Adjusted** the suggestion to change bare `snoopy`. Keep the existing launcher compatible and surface a local Resume option above the AI choices. Check model configuration only when entering AI workflows. Test the default with existing users first.
- **Accepted** early distribution testing with an explicitly Bun-only pilot, bounded Git calls, and a longer unprompted retention window. Separate marketing experiments from the pilot.
- **Adjusted** the proposal to defer all Agent fixes. Users already have access to these features. Contain risky operations and correct misleading results immediately, then finish safeguards before promoting them.
- **Evidence boundary.** The review supports the code-level diagnosis. It does not establish uniqueness, willingness to pay or retention. Treat the percentages as investment rules and report raw observations.

## Implementation update for 0.1.0

The audit and estimates above describe the starting point. See README for the implemented commands, policy settings, binary build, editor integration and current limits. Use the included disposable demo for the pilot. The software now includes the optional integrations for evaluation, without waiting for retention results. No participants were recruited, no incentives were spent and no usage telemetry was added. The team policy is a local project file. It is not a hosted service. Treat external provider, remote edits and editor support as experimental until exercised with real accounts and editor hosts.
