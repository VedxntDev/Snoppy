const get = (id) => document.getElementById(id);
const shelf = document.querySelector(".shelf");
const cmd = get("cmd"),
  log = get("log"),
  options = get("options");
const sample = "Test login after the token expires";
let note = sample;
let current;
const lessons = {
  hi: [
    "hi",
    "Say hello",
    "Open the launcher with snoopy hi, snoopy hello or just snoopy. In the real terminal, move with the arrow keys and press Enter. Pick CLI for your repository or Telegram to start the bot.",
    "Choose a mode",
    {
      "Resume local Git task": "resume",
      CLI: "cli",
      Telegram: "telegram",
      Exit: "exit",
    },
  ],
  cli: [
    "cli",
    "Straight to the code",
    "Skip the launcher. Run this in the project you want to explore. The real CLI checks your OpenRouter key and model before showing these choices.",
    "Choose CLI sub-mode",
    {
      "Agent Mode": "agent",
      "Plan Mode": "plan",
      "Ask Mode": "ask",
      Exit: "exit",
    },
  ],
  pause: [
    'pause "' + sample + '"',
    "Leave a breadcrumb",
    "Run this inside a Git repository with a commit. A new note replaces the old one on this branch in this worktree. The note is plain text, so leave secrets out.",
    "What will you tackle next?",
    {},
  ],
  resume: [
    "resume",
    "Find your place",
    "Review first lists committed changes to paths you were editing when you paused. It signals an overlap, not a conflict. Resume reads local Git history and file metadata without fetching or editing files.",
    "",
    { "Pause again": "pause", "Forget note": "forget" },
  ],
  forget: [
    "forget",
    "Clear the note",
    "Clear the current branch’s note and historical check. The real command takes effect immediately. It leaves your files, commits and other branches alone.",
    "No saved note remains for fix/login.",
    { "Check with resume": "resume", "Save a new note": "pause" },
  ],
  doctor: [
    "doctor",
    "Check your settings",
    "Run this before AI setup to find missing values. Add --telegram to check the bot token and numeric owner ID too. This offline check cannot test credentials, connectivity or credits.",
    "Set valid values in .env or your shell for OPENROUTER_API_KEY, OPENROUTER_DEFAULT_MODEL",
    { "Simulate configured keys": "ready", "Check Telegram": "botcheck" },
  ],
  list: [
    "list",
    "Find an unfinished task",
    "See notes and historical checks in this worktree. Switching branches does not move a note.",
    "",
    { "Resume this branch": "resume" },
  ],
  check: [
    "check -- git diff --check",
    "Remember a check",
    "Run an executable you trust. Snoopy stores the result and revision without saving arguments or output. A past pass is never a fresh result.",
    "Recorded check: passed",
    { "See handoff": "handoff" },
  ],
  handoff: [
    "handoff",
    "Preview a handoff",
    "Only local counts and check history are shown. Nothing is sent or copied automatically.",
    "Local handoff preview\n1 unfinished paths\nHistorical check: passed",
    { "List notes": "list" },
  ],
  question: [
    'ask "Where are modes selected?"',
    "Ask in one line",
    "Direct Ask uses your configured model and workspace tools. For checkpoint-only advice, preview the report with snoopy resume --ask.",
    "Mode selection starts in tui/runHello.ts.",
    { "Open the menu": "hi" },
  ],
  help: [
    "--help",
    "Find a shortcut",
    "Use --help after a command for its arguments. Use --version to check the installed release.",
    "Commands\n  hi, hello       Open the menu\n  cli             Choose an AI mode\n  pause [next]    Save a note\n  resume          Review changes\n  forget          Remove a note\n  doctor          Check settings",
    { "Help for pause": "usage", "Show version": "version" },
  ],
};
const scenes = {
  ask: [
    "cli",
    "Ask about a repository",
    "Choose Ask Mode and type a question. Snoopy can search files and read code. Save a useful answer as Markdown after reviewing the proposed file.",
    "Where does the CLI choose a mode?\n\nThe launcher in tui/runHello.ts calls runCliMode() in modes/cli.ts.",
    { "Save answer": "save", "Back to CLI": "cli" },
  ],
  save: [
    "cli",
    "Keep the answer",
    "In the CLI, give your answer a Markdown filename and approve the proposed file. This demo never writes anything.",
    "Create ask.md in the current directory?",
    { "Approve in demo": "saved", Cancel: "cli" },
  ],
  saved: [
    "cli",
    "Answer saved in the example",
    "Only the real CLI can write the approved file. Your browser has not changed anything.",
    "✓ Sample file created: ask.md",
    { "Back to CLI": "cli" },
  ],
  plan: [
    "cli",
    "Turn a goal into steps",
    "In Plan Mode, enter a goal, select steps with Space and confirm with Enter. You can cancel before execution. Staged actions still need approval.",
    "Goal: Make login errors clearer\n\n1. Find the expired token check.\n2. Update the error message.\n3. Add a regression test.",
    { "Execute sample steps": "review", Cancel: "cancel" },
  ],
  agent: [
    "cli",
    "Review a proposed change",
    "Agent Mode takes a task and proposes actions. Choose individual review to inspect each diff and shell command. Approved commands run with your permissions.",
    "Task: Make the login error clearer.\n\nA change to src/auth.ts is ready.",
    { "Show diff": "review", Cancel: "cancel" },
  ],
  review: [
    "cli",
    "Check the diff",
    "Check the affected files before accepting a change. In the real tool you can review actions individually.",
    "src/auth.ts\n− Session error\n+ Your session expired. Sign in again.",
    { "Approve in demo": "applied", Reject: "cancel" },
  ],
  applied: [
    "cli",
    "Sample edit approved",
    "A real approval can change your working tree. Check your Git diff and run relevant tests afterwards.",
    "✓ Applied in the example only.",
    { "Back to CLI": "cli" },
  ],
  cancel: [
    "cli",
    "You’re in control",
    "Declining leaves the proposed change unapplied.",
    "Cancelled. No files changed.",
    { "Back to CLI": "cli" },
  ],
  telegram: [
    "hi",
    "Work from Telegram",
    "Start a private chat with your bot. Set TELEGRAM_BOT_TOKEN and TELEGRAM_OWNER_ID alongside your AI settings. Keep the launcher running on the machine with the repo.",
    "Telegram bot menu\n/ask     Ask about the project\n/plan    Break down a task\n/agent   Requires telegram --allow-edits",
    { "Check setup": "botcheck", "Back to launcher": "hi" },
  ],
  botcheck: [
    "doctor --telegram",
    "Check bot setup",
    "Use the numeric owner ID, not a username. Start a private chat first so the bot can send its welcome message.",
    "Set valid values in .env or your shell for TELEGRAM_BOT_TOKEN, TELEGRAM_OWNER_ID",
    { "Back to doctor": "doctor" },
  ],
  ready: [
    "doctor",
    "Settings found",
    "Next, try Ask Mode on a project you have permission to share.",
    "Required settings present. Credentials and network access have not been tested.",
    { "Open CLI": "cli" },
  ],
  exit: [
    "hi",
    "Session closed",
    "Run snoopy hi to reopen the launcher.",
    "Catch you later!",
    { "Start again": "hi" },
  ],
  usage: [
    "pause --help",
    "One quoted note",
    "Wrap a multiword next step in quotes so your shell passes it as one argument.",
    "Usage: Snoopy pause [options] [next]",
    { "Try pause": "pause" },
  ],
  version: [
    "--version",
    "Installed version",
    "This example shows the version declared by the CLI.",
    "0.1.0",
    { "Back to help": "help" },
  ],
};
const all = { ...lessons, ...scenes };
for (const key of Object.keys(lessons)) {
  const b = document.createElement("button");
  b.textContent = "snoopy " + lessons[key][0].split(" ")[0];
  b.dataset.lesson = key;
  b.onclick = () => go(key);
  shelf.append(b);
}
function go(key) {
  if (location.hash === "#" + key) render(key);
  else location.hash = key;
}
function render(key) {
  if (!Object.hasOwn(all, key)) key = "hi";
  current = key;
  const [command, title, explanation, example, actions] = all[key];
  const active = command.split(" ")[0].replace(/^--/, "");
  for (const b of shelf.children)
    b.setAttribute(
      "aria-pressed",
      b.dataset.lesson ===
        (active === "version" ? "help" : key === "question" ? key : active),
    );
  get("what").textContent = title;
  get("why").textContent = explanation;
  cmd.textContent = "snoopy " + command;
  options.replaceChildren();
  log.textContent = example;
  if (key === "list")
    log.textContent =
      (note ? "fix/login · " + note + "\n" : "") +
      "feature/setup · Review install docs";
  if (key === "forget") note = "";
  if (key === "resume")
    log.textContent = note
      ? "fix/login\nNext: " +
        note +
        "\nReview first · src/auth.ts\nChanged since pause (1)\n  src/auth.ts\nStill in progress (1)\n  tests/login.test.ts"
      : "No note for fix/login.\nLast commit: Tighten token checks\nUncommitted (1)\n  tests/login.test.ts";
  if (key === "pause") {
    const form = document.createElement("form");
    const input = document.createElement("input");
    input.value = note || sample;
    input.required = true;
    input.maxLength = 100;
    input.setAttribute("aria-label", "Sample next step");
    const update = () => {
      cmd.textContent =
        "snoopy pause '" + input.value.replaceAll("'", "'\\''") + "'";
    };
    input.oninput = update;
    update();
    const save = document.createElement("button");
    save.textContent = "Save sample note";
    form.append(input, save);
    options.append(form);
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!input.value.trim()) return input.focus();
      note = input.value.trim();
      go("resume");
    };
  }
  for (const [label, target] of Object.entries(actions)) {
    const b = document.createElement("button");
    b.textContent = label;
    b.setAttribute("aria-label", label);
    b.onclick = () => go(target);
    options.append(b);
  }
  pop(document.querySelector(".lesson"));
  if (!reduced.matches) {
    cmd.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], {
      duration: 400,
      easing: "steps(12,end)",
    });
    [log, ...options.children].forEach((el, i) =>
      el.animate(
        [
          { opacity: 0, transform: "translateX(-14px)" },
          { opacity: 1, transform: "translateX(0)" },
        ],
        { duration: 200, delay: 150 + i * 75, fill: "backwards" },
      ),
    );
  }
}
get("restart").onclick = () => render(current);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && current !== "hi") {
    go("hi");
    return;
  }
  if (e.target === document.body && ["ArrowDown", "ArrowUp"].includes(e.key)) {
    e.preventDefault();
    const list = options.querySelectorAll("button");
    list[e.key === "ArrowDown" ? 0 : list.length - 1]?.focus();
  }
});
options.onkeydown = (e) => {
  const buttons = [...options.querySelectorAll("button")];
  if (!["ArrowDown", "ArrowUp"].includes(e.key) || e.target.tagName === "INPUT")
    return;
  e.preventDefault();
  buttons[
    (buttons.indexOf(document.activeElement) +
      (e.key === "ArrowDown" ? 1 : -1) +
      buttons.length) %
      buttons.length
  ].focus();
};
addEventListener("hashchange", () => {
  const inside = options.contains(document.activeElement);
  render(location.hash.slice(1));
  if (inside)
    options.querySelector("input,button")?.focus({ preventScroll: true });
});
render(location.hash.slice(1));
