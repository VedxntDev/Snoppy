import { test, expect } from "bun:test";
import { ActionTracker } from "../modes/agent/action-tracker";
import { ToolExecutor } from "../modes/agent/tool-executor";
import { defaultAgentConfig } from "../modes/agent/types";
import { join } from "node:path";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { budget } from "../ai/budget";
function fixture(fn: (e: ToolExecutor, cwd: string, t: ActionTracker) => void) {
  const cwd = fs.mkdtempSync(join(tmpdir(), "review-"));
  const t = new ActionTracker();
  const e = new ToolExecutor(t, { ...defaultAgentConfig(), codebasePath: cwd });
  try {
    fn(e, cwd, t);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}
function approve(t: ActionTracker) {
  for (const a of t.getPendingMutations())
    t.updateStatus(a.id, "approved", true);
}
test("staged reads respect order and rejected file blocks shell", () =>
  fixture((e, cwd, t) => {
    e.createFile("a", "one");
    expect(e.readFile("a")).toBe("one");
    e.modifyFile("a", "two");
    expect(e.readFile("a")).toBe("two");
    e.queueShell("touch marker");
    approve(t);
    for (const a of t.getActions())
      if (a.path === "a") t.updateStatus(a.id, "rejected", false);
    expect(e.applyApprovedFromTracker().errors.join()).toContain("skipped");
    expect(fs.readdirSync(cwd)).toEqual([]);
  }));
test("changed file and symlink parent fail before mutation", () =>
  fixture((e, cwd, t) => {
    const f = join(cwd, "file");
    fs.writeFileSync(f, "base");
    e.modifyFile("file", "agent");
    approve(t);
    fs.writeFileSync(f, "user");
    expect(e.applyApprovedFromTracker().errors.length).toBeGreaterThan(0);
    expect(fs.readFileSync(f, "utf8")).toBe("user");
    e.createFile("dir/a", "new");
    approve(t);
    fs.symlinkSync(cwd, join(cwd, "dir"));
    expect(e.applyApprovedFromTracker().errors.join()).toContain("Symlink");
    expect(() => e.readFile(".env")).toThrow();
    expect(() => e.readFile("../other")).toThrow();
  }));
test("approved changes apply once and failures are observable", () =>
  fixture((e, cwd, t) => {
    e.createFile("test", "first");
    e.modifyFile("test", "last");
    e.queueShell("echo failed >&2; exit 3");
    e.queueShell("touch marker");
    approve(t);
    expect(e.applyApprovedFromTracker().errors.join()).toContain("failed");
    expect(fs.readFileSync(join(cwd, "test"), "utf8")).toBe("last");
    expect(e.applyApprovedFromTracker().outcomes).toEqual([]);
    expect(fs.existsSync(join(cwd, "marker"))).toBe(false);
  }));
test("shared token budget stops further work", () => {
  const limits = budget();
  expect(() =>
    limits.onStepFinish({ usage: { totalTokens: Number.MAX_SAFE_INTEGER } }),
  ).toThrow();
});
test("run budget permits one completed step and blocks the next", () => {
  const limits = budget({ SNOOPY_MAX_STEPS: "1" });
  limits.prepareStep();
  limits.onStepFinish({ usage: { totalTokens: 5 } });
  expect(() => limits.prepareStep()).toThrow();
  const estimated = budget({
    SNOOPY_BUDGET_USD: "0.01",
    SNOOPY_USD_PER_MILLION: "10",
  });
  expect(estimated.maxOutputTokens).toBe(1000);
  expect(() => estimated.onStepFinish({ usage: {} })).toThrow();
});
test("changed create target is never overwritten", () =>
  fixture((e, cwd, t) => {
    e.createFile("new", "agent");
    approve(t);
    fs.writeFileSync(join(cwd, "new"), "user");
    expect(e.applyApprovedFromTracker().errors.length).toBeGreaterThan(0);
    expect(fs.readFileSync(join(cwd, "new"), "utf8")).toBe("user");
  }));
