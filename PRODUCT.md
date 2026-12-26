# Snoopy | Product strategy and implementation plan

Decision memo for the next 90 days · Source baseline VedxntDev/Snoppy at 0280539 · December 2026

## Current decision

Make task recovery the front door. The [shareable brief](BRIEF.md) covers the current build. Ask, Plan and Agent remain the core AI workflows. The local utility gives developers a reason to open Snoopy between AI sessions, even when another editor or assistant is already open.

**Primary pilot outcome** is the number of developers who use Resume on at least three separate days in a week and report that it helped them choose a next action. Start with ten developers who switch branches daily. Collect a voluntary diary for one baseline week and one trial week. For ten interruptions per person, capture time from opening the project to the first intentional edit or check. Compare each person with their own baseline and report the median paired change, missing observations and false alerts. Count time spent writing notes as part of the cost. No source or private notes in the diary.

**Decision rule** is provisional. If six of ten return on three days and the median net time improves, fund an opt-in handoff to Ask. If the bottleneck is remembering to pause, test a shell shortcut first. If review warnings are noisy, separate local status changes from committed overlap in the display before expanding the feature. Interview dropouts either way. These counts cannot establish broad market demand.

**Release order** starts with a private source pilot. Verify installation, name and illustration rights, then publish a versioned build before driving visitors to the repository. Demonstrate a real interruption and a changed file in a short screen recording. Link to the playground and the exact installation steps. Use the feedback form for public feature requests and reproducible bugs. Triage weekly, link fixes to reports and answer the original reporter after release. Never route secrets or private project details through public issues.

The implementation below concerns the AI expansion. Gate that work on the recovery pilot and the reliability checks. In the first week add branch isolation, worktree and large-repository fixtures to CI. In week two measure cold-start latency, abandoned notes and how often users follow the first highlighted path. Avoid an always-on background service until the cost of manual capture is demonstrated.

## AI workflow bet

Win the first change in an unfamiliar TypeScript repo. A maintainer gets an issue, asks where behavior lives, reviews a small plan, then approves a patch with evidence. The repeatable outcome is a change the developer can explain. Count that outcome before optimizing downloads. Start with solo maintainers and small teams already comfortable with a terminal and hosted models. Defer enterprise administration, autonomous deployment and an IDE suite.

The proposed differentiator is continuity. A question, a plan and a reviewed edit should share the same evidence and decision history. Today the menu makes developers reintroduce context. The mascot can get a smile on first contact. Accurate file references, predictable cost and recoverable failures have to earn the next session.

## Original repository audit before this draft

| Observed in the source | User consequence | Priority and decision |
|---|---|---|
| The root HTML is a to-do list. The package is private and called openclaw. The binary and banner say Snoppy. | People cannot reconcile a link, product and command. | P0. Replace the page and align the display name. Keep the repo URL and legacy binary. Verify name and artwork clearance before public distribution. |
| ai/ai.config.ts requires two variables. The check happens inside a workflow. Ask and Plan construct web tools even without a Firecrawl key. | A developer can spend time on a question before learning setup failed. | P0. Add an offline configuration check, hide unavailable tools, explain optional setup only when relevant. |
| modes/agent/types.ts uses process.cwd(). The launcher starts a menu. | Cloning and running there analyzes Snoopy itself. | P0. Teach a first question against the clone, then show how to launch from a second checkout. Test both paths. |
| Ask can save Markdown. Plan has its own selection flow. Agent has an action tracker, approval flow and staged filesystem changes. | Useful work can survive in a file, but the next mode lacks a common record. | P1. Introduce an explicit handoff with refreshed evidence. Keep standalone modes. |
| Telegram has owner checks and separate approval sessions. Shell execution is enabled in agent defaults. | Remote control increases the cost of ambiguous scope and stale decisions. | P1. Gate remote writes behind local opt-in and scope each approval. Keep remote access out of onboarding. |
| No test suite at the baseline. The planner and agent depend on external services. | A successful demo says little about cancellation or partial failure. | P0. Run deterministic fixtures before any live provider smoke test. |

This is a code review and a set of hypotheses. There are no verified adoption, retention, latency or revenue figures here. The landing page examples are illustrative. The local draft now includes the website, setup checks and branch checkpoints. The following milestones describe proposed work.

## Optional AI onboarding

1. A visitor clicks through a scripted Ask → Plan → Agent example without giving the website code, credentials or a prompt. Clearly mark the example. Offer the exact clone command and show where the keys belong.
2. In a fresh clone, run the setup check. Missing configuration should print only variable names and one next step. A successful offline check says what remains unverified. An explicit online probe can later test a model with a tiny synthetic prompt after disclosing cost.
3. Ask “Where does the CLI choose a mode?” A useful answer cites modes/cli.ts and the launcher, and distinguishes observed behavior from inference. Offer to open the evidence or plan a change. No automatic writes.
4. For a second project, show its resolved root and model before the first request. If the root is a home directory or unclear, ask the developer to choose a folder. Never silently fall back to the install directory.
5. Offer a short plan with files, tests and uncertainty. Show the proposed diff and command separately. End with applied files, checks run, checks skipped and a recovery command. A declined change is a successful exit.

## Delivery sequence

Assume one full-time engineer with fractional design and developer relations support. Time boxes are estimates. Stop at each gate if a critical failure remains.

| Window and owner | Implementation | Release gate |
|---|---|---|
| Days 1–7, engineering + design | Website, setup check, consistent display name, prerequisite docs, optional web tool gating. Add frozen install, type check and smoke tests to CI. Prototype direct Ask once these pass. | Fresh clone launches on macOS and Linux. Missing keys produce actionable output. Keyboard and mobile journeys reach setup. No keys in output. |
| Days 8–21, CLI owner | Finish direct Ask with an explicit root, noninteractive output and cancellation. Resolve configuration once. Extract a provider interface and fixture model. Return path and line ranges with answers. | 20 labeled questions across three fixture repos. At least 17 point to the expected file, all referenced paths exist. Missing evidence produces an explicit unknown. |
| Days 22–40, agent owner | Share a typed run record across modes. Add per-run token and step caps, cancel, diff review, conflict detection and a test receipt. | Run a matrix of accept, reject, partial approval, concurrent edit, timeout and interruption. No unapproved filesystem mutation. Replaying a completed run cannot repeat an action. |
| Days 41–60, reliability owner | Add retry policy, scoped Git diffs and conflict warnings. Exercise on clean and dirty trees. Test existing remote approvals for expiry and revocation. | No remote mutation without a current scoped confirmation. A failed command never appears as passed. The CLI stops on conflicts and preserves pre-existing edits. |
| Days 61–90, maintainer + DevRel | Pilot with 20 maintainers. Publish anonymized fixture results, issue templates and a versioned install path after validating distribution. | Expand only after activation and repeat-use gates below. Keep the prior release and source install documented. |

## Target architecture beyond the pilot

- Store a versioned run ID, root identity, base revision, evidence paths and content hashes, plan steps, estimated budget, approval state and verification results. Keep raw prompts and outputs in memory by default. Persist resumable state only on request outside the checkout with restrictive permissions, a deletion command and expiry.
- Start with lexical search and a bounded import walk. Read relevant ranges, cite lines and refresh changed files. Invalidate evidence on content change, including uncommitted edits. Introduce embeddings only if the benchmark shows recurring retrieval misses worth their latency and storage cost.
- Separate model suggestions from executable actions. Validate schemas, canonicalize paths including symlinks and apply exclusions to every read and write. Show exact arguments, working directory and affected files. Bind approval to the reviewed content and reject stale revisions. Never treat repository or fetched instructions as permission.
- Before mutation, retain the affected preimages. Write via temporary files and record individual outcomes. On interruption, offer a scoped reverse patch only when current content matches the recorded postimage. Explain manual repair otherwise. Shell effects may be irreversible and need separate consent.
- Retry bounded transient read failures with jitter and a deadline. For auth errors preserve input and point to configuration. Respect rate-limit delays within budget. Do not retry mutations or unknown outcomes automatically. Reject malformed tool results. Stop on empty final output and report the last completed step.
- Show provider, model and proposed context before sending sensitive material. Keep web access opt-in. Treat Telegram as an additional recipient. Bind remote decisions to owner, private chat, run, action digest and expiry. Invalidate pending prompts on restart. Offer a local kill switch.

## Go to market

Lead with “Find the file behind a bug, then review the fix.” Record a 45-second example against a tagged fixture, showing one refusal and one successful test. Use the same example in the README, homepage and release post. Keep the source install free and bring-your-own-key. Revisit paid shared policies or team receipts only after teams request them. Avoid a hosted prompt store.

| Experiment | Audience and channel | Decision rule |
|---|---|---|
| Watch five fresh installs per week | Invite maintainers from Bun and TypeScript communities with consent | If two participants hit the same blocker, fix that step before buying traffic. Separate time spent obtaining a key. |
| Compare a bug walkthrough with a generic feature tour | Alternate landing links in matched community posts, each with a distinct campaign code | After 100 qualified visits per variant, use setup starts as directional evidence. Check first successful answers in follow-up interviews before switching. |
| Offer a shareable test receipt | Pilot maintainers reviewing real pull requests | Interview sharers if at least 5 of 20 share a redacted receipt voluntarily and reviewers find it useful. Never post automatically. |
| After the pilot, try a remote read-only digest | Returning users who explicitly request Telegram | If 5 of 10 return in week two, investigate why. Pause immediately on unexpected disclosure. |

## Measurement and operating rules

The downstream AI metric is weekly developers completing at least one reviewed change with a passing user-selected check. Separately track useful Ask-only sessions so research users remain visible. Start with a consented pilot diary. Website clicks cannot establish CLI success. Proposed opt-in events are setup_checked, answer_rated, plan_accepted, change_applied and check_finished with coarse duration, version, mode and error class only. Exclude code, paths, chat IDs, model responses and credentials. Use a random pilot identifier with consent for cohort counts, delete raw events after 30 days and offer immediate opt-out.

Initial targets are hypotheses. Of 20 enrolled developers with credentials, aim for 15 useful answers within five minutes and 8 returning on a different day in the first week. Report counts and missing observations. Track p50 and p95 time to first useful result, cost per accepted change where provider usage is available, cancellations and unexpected writes. Unknown cost stays unknown. A single unauthorized write, exposed secret or false passing test blocks release. Disable the affected capability, preserve redacted diagnostics, restore the last known good build and add a regression fixture before retrying.

At day 30, prioritize retrieval if answers miss the right files. Prioritize setup if users fail before asking. If answers are useful but users avoid edits, interview them about review clarity before adding autonomy. At day 90, fund the workflow with repeat usage and remove unused menu choices from the default path.

## Review decisions and release checklist

Antigravity Gemini 4 Hydrogen reviewed the draft against the source. The review produced two confirmed Plan defects. The original confirmation value went unused, and a text response returned from the whole function. This branch now requires an explicit yes and continues through all selected steps to the final review. The offline suite checks cancellation, multi-step completion, optional web gating in Plan and credential-safe diagnostics. It uses doubles for model and approval behavior. It does not establish that a provider will return a correct patch.

| Decision | Implementation or next test |
|---|---|
| Choose a single visible name | Snoopy is the display name, snoopy-cli is private package metadata, and snoopy is the proposed primary executable. Keep Snoppy as an alias and retain the GitHub URL. Verify name and art clearance before a wider launch. |
| Make the optional services truly optional | Local diagnostics and Telegram configuration checks now run before requests. Ask and Plan omit the web tool group without a key. The basic URL fetch also stays off in that case to avoid unexpected network access. Test Telegram punctuation, revoked access and expired callbacks with a fake transport before promoting remote use. |
| Keep provider choice explicit | Defaulting a model could change cost or data handling. Retain the model ID and add an interactive picker with price and tool support in a later iteration. Bring a quoted, noninteractive Ask command into the first sprint if the setup gate passes. |
| Make failures diagnosable | Before public beta, test failed and interrupted child processes, local bounded diagnostics and redaction before remote display. Check real paths on reads and writes, excluded files, symlink boundaries, partial approval and edits to an already dirty file. Block beta if any fixture writes beyond the intended scope. |
| Make citations possible | Add start and end line inputs to the shared reader, cap search bytes, return numbered excerpts and align analysis descriptions with actual counts. Verify against the labeled fixtures before promising citations. Replace full-file rewrites with validated edits after this gate. |
| Keep scope realistic | Use Git status and scoped diffs for the pilot. Refuse automatic rollback on dirty files. Defer durable cross-session storage, custom recovery, automated analytics and remote expansion until repeat use supports the investment. In the first 90 days, keep handoffs in memory, stop on conflicts and use a manual pilot diary. |

Treat the small GTM samples as prompts for follow-up interviews. They cannot establish statistical superiority. Run the website walkthrough on a clean clone before recording it. Label every scripted example and show a refusal. Never imply the web page ran a real provider session.
