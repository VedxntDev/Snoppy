import { test, expect } from "bun:test";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import fs from "node:fs";
import { tmpdir } from "node:os";
function repo(
  fn: (
    run: (...args: string[]) => string,
    git: (...args: string[]) => string,
    cwd: string,
  ) => void,
) {
  const cwd = fs.mkdtempSync(join(tmpdir(), "snoopy-"));
  function exec(args: string[]) {
    const r = spawnSync(args[0]!, args.slice(1), {
      cwd,
      encoding: "utf8",
      input: "check the cart\n",
    });
    if (r.status !== 0) throw Error(r.stderr || "exit " + r.status);
    return r.stdout;
  }
  const git = (...args: string[]) =>
    exec([
      "git",
      "-c",
      "user.name=fixture",
      "-c",
      "user.email=test@example.org",
      "-c",
      "commit.gpgsign=false",
      ...args,
    ]);
  const run = (...args: string[]) =>
    exec([process.execPath, resolve("index.ts"), ...args]);
  try {
    git("init", "-b", "main");
    fn(run, git, cwd);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}
test("resume before first commit and bounded scoped diff without a note", () =>
  repo((run, git, cwd) => {
    expect(JSON.parse(run("resume", "--json")).commit).toBe("");
    fs.writeFileSync(join(cwd, "file a"), "first");
    git("add", ".");
    git("commit", "-m", "demo");
    fs.writeFileSync(join(cwd, "file a"), "second");
    const report = JSON.parse(run("resume", "--json", "--diff", "file a"));
    expect(report.dirty).toEqual(["file a"]);
    expect(report.diff).toContain("+second");
    expect(() => run("resume", "--diff", "other")).toThrow();
  }));
test("stdin pause, legacy data, list, redacted handoff and forget", () =>
  repo((run, git, cwd) => {
    git("commit", "--allow-empty", "-m", "demo");
    fs.writeFileSync(join(cwd, "private.ts"), "secret");
    run("pause");
    expect(run("list")).toContain("check the cart");
    const dir = join(cwd, ".git", "snoopy");
    const path = join(dir, fs.readdirSync(dir)[0]!);
    const data = JSON.parse(fs.readFileSync(path, "utf8"));
    delete data.branch;
    delete data.version;
    fs.writeFileSync(path, JSON.stringify(data));
    expect(run("resume")).toContain("check the cart");
    expect(run("handoff")).not.toMatch(/private|cart/);
    run("forget");
    expect(run("list")).toContain("No records");
  }));
test("record exit status without storing arguments and detect stale revision", () =>
  repo((run, git, cwd) => {
    git("commit", "--allow-empty", "-m", "demo");
    run("check", "--", process.execPath, "-e", "process.exit(0)");
    expect(JSON.parse(run("resume", "--json")).check.status).toBe("passed");
    expect(() =>
      run("check", "--", process.execPath, "-e", "process.exit(7)"),
    ).toThrow();
    git("commit", "--allow-empty", "-m", "next");
    const report = JSON.parse(run("resume", "--json"));
    expect(report.check.status).toBe("failed");
    expect(report.check.revisionChanged).toBe(true);
    expect(run("list")).not.toContain("process.exit");
  }));
test("worktrees and detached HEAD have independent local records", () =>
  repo((run, git, cwd) => {
    git("commit", "--allow-empty", "-m", "demo");
    run("pause", "main task");
    git("worktree", "add", "--detach", join(cwd, "other"));
    const r = spawnSync(process.execPath, [resolve("index.ts"), "resume"], {
      cwd: join(cwd, "other"),
      encoding: "utf8",
    });
    expect(r.stdout).toContain("No note");
    expect(run("resume")).toContain("main task");
  }));
test("unknown record versions survive a replacement attempt, prune respects age", () =>
  repo((run, git, cwd) => {
    git("commit", "--allow-empty", "-m", "demo");
    run("pause", "keep");
    const dir = join(cwd, ".git/snoopy");
    const path = join(dir, fs.readdirSync(dir)[0]!);
    const data = JSON.parse(fs.readFileSync(path, "utf8"));
    data.version = 99;
    fs.writeFileSync(path, JSON.stringify(data));
    expect(() => run("pause", "replace")).toThrow();
    expect(JSON.parse(fs.readFileSync(path, "utf8")).next).toBe("keep");
    data.version = 1;
    data.time = "2020-01-01T00:00:00.000Z";
    fs.writeFileSync(path, JSON.stringify(data));
    run("prune", "--days", "30");
    expect(fs.existsSync(path)).toBe(false);
  }));
