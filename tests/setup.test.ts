import { expect, test } from "bun:test";
import { missingSettings } from "../ai/setup";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const configured = {
  OPENROUTER_API_KEY: "secret-test-token",
  OPENROUTER_DEFAULT_MODEL: "example/model",
};

test("Telegram is optional and owner must be numeric", () => {
  expect(missingSettings(configured)).toEqual([]);
  expect(
    missingSettings({ ...configured, TELEGRAM_OWNER_ID: "abc" }, true),
  ).toEqual(["TELEGRAM_BOT_TOKEN", "TELEGRAM_OWNER_ID"]);
});

test("doctor checks settings without disclosing their values", () => {
  for (const model of ["", " ", "your_model_id", "example/model"]) {
    const run = spawnSync(process.execPath, [resolve("index.ts"), "doctor"], {
      cwd: "tests",
      encoding: "utf8",
      env: { ...configured, OPENROUTER_DEFAULT_MODEL: model },
    });
    expect(run.status).toBe(model === "example/model" ? 0 : 1);
    expect(run.stdout + run.stderr).not.toContain(
      configured.OPENROUTER_API_KEY,
    );
    if (run.status) expect(run.stderr).toContain("OPENROUTER_DEFAULT_MODEL");
  }
});
