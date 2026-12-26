import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

type Snapshot = {
  next: string;
  commit: string;
  time: string;
  files: Record<string, string>;
};

// Keep terminal control sequences in filenames and notes out of the display.
function display(value: string) {
  return JSON.stringify(value)
    .slice(1, -1)
    .replace(/[\u007f-\u009f]/g, "?");
}

export function checkpoint(
  cwd: string,
  action: "pause" | "resume" | "forget",
  next = "",
) {
  const git = (...args: string[]) =>
    execFileSync("git", ["--no-optional-locks", ...args], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 16 * 1024 * 1024,
    });
  let root: string;
  try {
    root = git("rev-parse", "--show-toplevel").replace(/\n$/, "");
  } catch {
    throw new Error(
      "Open a Git working directory with Git installed, then try again.",
    );
  }
  const directory = join(
    git("rev-parse", "--absolute-git-dir").replace(/\n$/, ""),
    "snoopy",
  );
  const branch = git("rev-parse", "--abbrev-ref", "HEAD").trimEnd();
  const commit = git("rev-parse", "--verify", "HEAD").trim();
  const ref = branch === "HEAD" ? "detached@" + commit : branch;
  const id = createHash("sha256")
    .update(branch === "HEAD" ? ref : "refs/heads/" + branch)
    .digest("hex");
  const path = join(directory, id + ".json");
  const label = display(ref === branch ? branch : ref.slice(0, 16));
  if (action === "forget") {
    rmSync(path, { force: true });
    return "No saved note remains for " + label + ".";
  }
  if (action === "pause" && (!next.trim() || next.length > 500))
    throw new Error("Give your next step in 1 to 500 characters.");

  let saved: Snapshot | undefined;
  if (action === "resume") {
    try {
      saved = JSON.parse(readFileSync(path, "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT")
        return (
          "No note for " + label + '. Try snoopy pause "Fix the flaky test".'
        );
      throw new Error(
        "Cannot read this note. Save a new one with snoopy pause.",
      );
    }
    if (
      !saved ||
      typeof saved.next !== "string" ||
      !/^[a-f0-9]{40,64}$/.test(saved.commit) ||
      !saved.files ||
      typeof saved.time !== "string"
    )
      throw new Error("Invalid note. Save a new one with snoopy pause.");
  }

  // Git -z keeps spaces and newlines intact. Record metadata only, never file bodies.
  const files: Record<string, string> = Object.create(null);
  const status = git(
    "-C",
    root,
    "status",
    "--porcelain=v1",
    "-z",
    "--no-renames",
    "--untracked-files=all",
  );
  for (const row of status.split("\0").filter(Boolean)) {
    const file = row.slice(3);
    const stat = lstatSync(join(root, file), { throwIfNoEntry: false });
    files[file] = [row.slice(0, 2), stat?.size, stat?.mtimeMs].join("|");
  }
  if (action === "pause") {
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    const temp = join(directory, randomUUID() + ".tmp");
    try {
      writeFileSync(
        temp,
        JSON.stringify({
          next: next.trim(),
          commit,
          time: new Date().toISOString(),
          files,
        }),
        { mode: 0o600, flag: "wx" },
      );
      renameSync(temp, path);
    } finally {
      rmSync(temp, { force: true });
    }
    return "Saved on " + label + ". Run snoopy resume when you return.";
  }
  if (!saved) throw new Error("No saved note.");
  const previous = saved.files;
  const changed = new Set(
    [...Object.keys(previous), ...Object.keys(files)].filter(
      (file) => previous[file] !== files[file],
    ),
  );
  const overlaps: string[] = [];
  const lines = [
    label + " · " + new Date(saved.time).toLocaleString(),
    "Next: " + display(saved.next),
  ];
  if (commit !== saved.commit) {
    try {
      const diff = git(
        "-C",
        root,
        "diff",
        "--no-ext-diff",
        "--no-renames",
        "--name-only",
        "-z",
        saved.commit,
        commit,
        "--",
      );
      diff
        .split("\0")
        .filter(Boolean)
        .forEach((file) => {
          changed.add(file);
          if (Object.hasOwn(previous, file)) overlaps.push(file);
        });
      lines.push(
        "HEAD: " + saved.commit.slice(0, 7) + " → " + commit.slice(0, 7),
      );
    } catch {
      lines.push(
        "Commit comparison unavailable. Showing working tree signals only.",
      );
    }
  }
  function list(title: string, names: string[]) {
    lines.push(title + " (" + names.length + ")");
    for (const file of names.slice(0, 8)) lines.push("  " + display(file));
    if (names.length > 8) lines.push("  + " + (names.length - 8) + " more");
  }
  if (overlaps.length)
    list(
      "Review first · committed changes to paths you had in progress",
      overlaps,
    );
  list("Changed since pause", [...changed]);
  list(
    "Still in progress",
    Object.keys(files).filter((file) => Object.hasOwn(previous, file)),
  );
  return lines.join("\n");
}
