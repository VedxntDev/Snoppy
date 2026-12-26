import { expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  readFileSync,
  readdirSync,
} from "node:fs";
import { join } from "node:path";
import { checkpoint } from "../modes/checkpoint";

function fixture(run: (dir: string, git: (...args: string[]) => void) => void) {
  const dir = mkdtempSync(join(process.cwd(), ".cache-test-"));
  const git = (...args: string[]) => {
    execFileSync(
      "git",
      [
        "-c",
        "user.name=Fixture",
        "-c",
        "user.email=fixture@example.org",
        "-c",
        "commit.gpgsign=false",
        ...args,
      ],
      { cwd: dir, stdio: "ignore" },
    );
  };
  try {
    git("init", "-b", "main");
    git("commit", "--allow-empty", "-m", "initial");
    run(dir, git);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
test("notes follow branches, can be replaced and deleted", () =>
  fixture((dir, git) => {
    checkpoint(dir, "pause", "first");
    checkpoint(dir, "pause", "second");
    git("switch", "-c", "feature/other");
    expect(checkpoint(dir, "resume")).toContain("No note");
    git("switch", "main");
    expect(checkpoint(dir, "resume")).toContain("Next: second");
    checkpoint(dir, "forget");
    expect(checkpoint(dir, "resume")).toContain("No note");
  }));
test("resume separates unfinished files from later changes across subdirectories", () =>
  fixture((dir, git) => {
    mkdirSync(join(dir, "sub"));
    writeFileSync(join(dir, "file a"), "private contents");
    checkpoint(join(dir, "sub"), "pause", "retry");
    expect(checkpoint(dir, "resume")).toContain("Changed since pause (0)");
    writeFileSync(join(dir, "file a"), "updated");
    writeFileSync(join(dir, "b"), "committed");
    git("add", "b");
    git("commit", "-m", "add b");
    const output = checkpoint(join(dir, "sub"), "resume");
    expect(output).toContain("Changed since pause (2)");
    expect(output).toContain("Still in progress (1)");
    const store = join(dir, ".git/snoopy");
    expect(
      readFileSync(join(store, readdirSync(store)[0]!), "utf8"),
    ).not.toContain("private contents");
  }));
test("no automatic execution of notes, empty input rejected", () =>
  fixture((dir) => {
    expect(() => checkpoint(dir, "pause", " ")).toThrow();
    checkpoint(dir, "pause", "echo hello\nnext");
    expect(checkpoint(dir, "resume")).toContain("echo hello\\nnext");
  }));
test("committed changes to a previously dirty path are flagged first", () =>
  fixture((dir, git) => {
    writeFileSync(join(dir, "auth.ts"), "start");
    git("add", "auth.ts");
    checkpoint(dir, "pause", "review login");
    git("commit", "-m", "login update");
    const result = checkpoint(dir, "resume");
    expect(result).toContain(
      "Review first · committed changes to paths you had in progress (1)\n  auth.ts",
    );
    expect(result).toContain("Still in progress (0)");
  }));
