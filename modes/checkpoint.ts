import { execFileSync, spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import { join } from "node:path";

type Snapshot = {
  version?: number;
  branch?: string;
  next: string;
  commit: string;
  time: string;
  files: Record<string, string>;
};
type Check = {
  version: 1;
  branch: string;
  commit: string;
  time: string;
  status: string;
};
type Options = {
  json?: boolean;
  all?: boolean;
  diff?: string | boolean;
  days?: number;
};
const clean = (s: string) =>
  s.replace(/[\x00-\x1f\x7f-\x9f]/g, (c) =>
    JSON.stringify(c)
      .slice(1, -1)
      .replace(/[\x7f-\x9f]/g, "?"),
  );
const revision = (v: string) => /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(v);

function store(cwd: string) {
  const run = (...args: string[]) =>
    execFileSync(
      "git",
      ["--no-optional-locks", "--literal-pathspecs", ...args],
      {
        cwd,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 2200,
        maxBuffer: 16 * 1024 * 1024,
      },
    ).replace(/\n$/, "");
  let root: string;
  try {
    root = run("rev-parse", "--show-toplevel");
  } catch {
    throw Error("Open a Git working directory with Git installed.");
  }
  const git = (...args: string[]) => run("-C", root, ...args);
  const dir = join(git("rev-parse", "--absolute-git-dir"), "snoopy");
  if (fs.lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink())
    throw Error("Unsafe checkpoint directory");
  let branch = "",
    commit = "";
  try {
    commit = git("rev-parse", "--verify", "HEAD");
  } catch {}
  let ref = "";
  try {
    ref = git("symbolic-ref", "--quiet", "HEAD");
    branch = ref.replace(/^refs\/heads\//, "");
  } catch {
    if (!commit) throw Error("Cannot determine Git branch");
    branch = ref = "detached@" + commit;
  }
  const id = createHash("sha256").update(ref).digest("hex");
  const note = join(dir, id + ".json"),
    check = join(dir, id + ".check.json");
  return { root, dir, git, branch, commit, note, check };
}
function read(file: string): Snapshot | Check | undefined {
  const st = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!st) return;
  if (!st.isFile() || st.size > 32 * 1024 * 1024)
    throw Error("Invalid local record");
  const v = JSON.parse(fs.readFileSync(file, "utf8"));
  if (
    !v ||
    typeof v.time !== "string" ||
    !Number.isFinite(Date.parse(v.time)) ||
    typeof v.commit !== "string" ||
    !revision(v.commit) ||
    (v.branch !== undefined && typeof v.branch !== "string") ||
    (v.version !== undefined && v.version !== 1)
  )
    throw Error("Invalid or newer record. Back it up before using forget.");
  if (file.endsWith(".check.json")) {
    if (!["passed", "failed", "interrupted"].includes(v.status))
      throw Error("Invalid check");
    return v as Check;
  }
  if (
    typeof v.next !== "string" ||
    !v.files ||
    typeof v.files !== "object" ||
    Array.isArray(v.files) ||
    Object.values(v.files).some((x) => typeof x !== "string")
  )
    throw Error("Invalid note");
  return v as Snapshot;
}
function write(dir: string, file: string, data: Snapshot | Check) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  read(file);
  const tmp = join(dir, randomUUID() + ".tmp");
  try {
    fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600, flag: "wx" });
    fs.renameSync(tmp, file);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}
export function runCheck(cwd: string, argv: string[]) {
  if (!argv.length) throw Error("Use snoopy check -- executable [arguments]");
  const { dir, branch, commit, check } = store(cwd);
  if (!commit) throw Error("Make a first commit before recording checks.");
  const result = spawnSync(argv[0]!, argv.slice(1), {
    cwd,
    stdio: "inherit",
    timeout: 300000,
    shell: false,
  });
  const status =
    result.error || result.signal
      ? "interrupted"
      : result.status === 0
        ? "passed"
        : "failed";
  write(dir, check, {
    version: 1,
    branch,
    commit,
    time: new Date().toISOString(),
    status,
  });
  console.error(
    "Recorded check: " +
      status +
      (result.error ? " (" + result.error.message + ")" : ""),
  );
  return result.error ? 1 : (result.status ?? 1);
}
export function checkpoint(
  cwd: string,
  action: "pause" | "resume" | "forget" | "list" | "handoff" | "prune",
  next = "",
  options: Options = {},
) {
  const { root, dir, git, branch, commit, note, check } = store(cwd);
  if (action === "forget") {
    for (const f of [note, check]) fs.rmSync(f, { force: true });
    return "Cleared local note and check for " + clean(branch);
  }
  if (action === "list" || action === "prune") {
    const lines: string[] = [];
    for (const name of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
      if (!/^[a-f0-9]{64}(?:\.check)?\.json$/.test(name)) continue;
      const file = join(dir, name),
        data = read(file);
      if (!data) continue;
      if (action === "prune") {
        const days = options.days ?? 0;
        if (!Number.isInteger(days) || days < 1)
          throw Error("Choose a positive number of days.");
        if (Date.now() - Date.parse(data.time) < days * 86400000) continue;
        fs.rmSync(file);
      }
      lines.push(
        clean(
          data.time +
            " · " +
            (data.branch ??
              (file === note ? branch : "legacy " + name.slice(0, 8))) +
            " · " +
            ("next" in data ? data.next : "check " + data.status),
        ),
      );
    }
    return (
      (action === "prune" ? "Removed records:\n" : "") +
      (lines.sort().reverse().join("\n") || "No records.")
    );
  }
  if (action === "pause" && (!next.trim() || next.length > 500))
    throw Error("Give your next step in 1 to 500 characters.");
  if (!commit && action === "pause")
    throw Error("Make your first commit before saving a note.");
  const warnings: string[] = [];
  const saved =
    action === "pause" ? undefined : (read(note) as Snapshot | undefined);
  const files: Record<string, string> = Object.create(null);
  const scan = (mode: string) =>
    git(
      "status",
      "--porcelain=v1",
      "-z",
      "--no-renames",
      "--untracked-files=" + mode,
    );
  const started = Date.now();
  let status = "";
  try {
    status = scan("all");
  } catch {
    warnings.push("Partial scan: untracked directories grouped.");
    try {
      status = scan("normal");
    } catch {
      warnings.push("Working tree unavailable.");
    }
  }
  const rows = status.split("\0").filter(Boolean);
  if (rows.length > 25000)
    warnings.push("Partial scan: first 25000 paths only.");
  for (const row of rows.slice(0, 25000)) {
    if (Date.now() - started > 2000) {
      warnings.push("Partial scan: metadata time limit reached.");
      break;
    }
    const path = row.slice(3),
      st = fs.lstatSync(join(root, path), { throwIfNoEntry: false });
    files[path] = [row.slice(0, 2), st?.size, st?.mtimeMs].join("|");
  }
  if (action === "pause") {
    if (warnings.length)
      throw Error("Incomplete scan. Previous note preserved.");
    write(dir, note, {
      version: 1,
      branch,
      commit,
      next: next.trim(),
      time: new Date().toISOString(),
      files,
    });
    return "Saved on " + clean(branch) + ". Run snoopy resume when you return.";
  }
  const previous = saved?.files ?? {};
  const dirty = Object.keys(files);
  const local = saved
    ? [...new Set([...Object.keys(previous), ...dirty])].filter(
        (f) => previous[f] !== files[f],
      )
    : dirty;
  let committed: string[] = [];
  if (saved && commit && saved.commit !== commit) {
    try {
      committed = git(
        "diff",
        "--no-ext-diff",
        "--no-renames",
        "--name-only",
        "-z",
        saved.commit,
        commit,
        "--",
      )
        .split("\0")
        .filter(Boolean);
    } catch {
      warnings.push("Commit comparison unavailable.");
    }
  }
  const overlap = committed.filter((f) => Object.hasOwn(previous, f));
  const changed = [...new Set([...local, ...committed])];
  const unfinished = dirty.filter((f) => Object.hasOwn(previous, f));
  const last = read(check) as Check | undefined;
  const subject = commit
    ? git("log", "-1", "--format=%s", commit)
    : "No commits yet";
  if (action === "handoff")
    return [
      "Local handoff preview",
      dirty.length + " unfinished paths",
      committed.length +
        " committed paths since pause" +
        (!saved ? " (no checkpoint)" : ""),
      last
        ? "Historical check: " + last.status + " at " + last.time
        : "No recorded check",
      ...warnings,
    ].join("\n");
  let diff = "";
  if (options.diff) {
    const path =
      typeof options.diff === "string"
        ? options.diff
        : (overlap[0] ?? dirty[0] ?? committed[0]);
    if (path) {
      if (!changed.includes(path) && !dirty.includes(path))
        throw Error("Choose an exact path from resume --all.");
      const refs =
        committed.includes(path) && saved
          ? [saved.commit, commit]
          : commit
            ? [commit]
            : [];
      try {
        const raw = git(
          "diff",
          "--no-ext-diff",
          "--no-textconv",
          "--no-color",
          ...refs,
          "--",
          path,
        );
        diff =
          (refs.length === 2 ? "Committed" : "Local") +
          " diff · " +
          clean(path) +
          "\n" +
          (raw
            ? raw.slice(0, 8000).split("\n").map(clean).join("\n") +
              (raw.length > 8000 ? "\n[truncated]" : "")
            : "No tracked diff. Untracked contents omitted.");
      } catch {
        warnings.push("Diff unavailable or too large.");
      }
    } else diff = "No changed path to preview.";
  }
  const report = {
    version: 1,
    branch,
    commit,
    subject,
    next: saved?.next ?? null,
    pausedAt: saved?.time ?? null,
    previousCommit: saved?.commit ?? null,
    dirty,
    committed,
    local,
    overlap,
    unfinished,
    check: last
      ? {
          status: last.status,
          time: last.time,
          commit: last.commit,
          revisionChanged: last.commit !== commit,
        }
      : null,
    warnings,
    diff,
  };
  if (options.json) return JSON.stringify(report);
  const lines = [
    clean(branch) + " · " + (commit.slice(0, 8) || "no HEAD"),
    "Last commit: " + clean(subject),
    ...warnings,
  ];
  if (saved) lines.push("Next: " + clean(saved.next), "Paused: " + saved.time);
  else lines.push("No note. Use snoopy pause to save your next step.");
  if (last)
    lines.push(
      "Historical check: " +
        last.status +
        " · " +
        last.time +
        " · " +
        last.commit.slice(0, 8) +
        (commit !== last.commit ? " (revision changed)" : " (not rerun)"),
    );
  function list(title: string, paths: string[]) {
    const shown = options.all ? paths : paths.slice(0, 8);
    lines.push(
      title + " (" + paths.length + ")",
      ...shown.map((f) => "  " + clean(f)),
    );
    if (shown.length < paths.length)
      lines.push("  + " + (paths.length - shown.length) + " more · --all");
  }
  if (overlap.length)
    list(
      "Review first · committed changes to paths you had in progress",
      overlap,
    );
  if (saved) {
    list("Changed since pause", changed);
    if (committed.length) list("Committed", committed);
    if (local.length) list("Local status or metadata changed", local);
    list("Still in progress", unfinished);
  } else list("Uncommitted", dirty);
  if (diff) lines.push(diff);
  else if (changed.length || dirty.length)
    lines.push("Inspect a path with snoopy resume --diff [path]");
  return lines.join("\n");
}
