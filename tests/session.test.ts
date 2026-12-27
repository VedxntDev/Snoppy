import { test, expect } from "bun:test";
import { currentMessage } from "../modes/telegram/session";
test("Telegram decisions expire and are bound to the current message", () => {
  const pending = { messageId: 55, expires: Date.now() + 10000 };
  expect(currentMessage(pending, 55)).toBe(true);
  expect(currentMessage(pending, 54)).toBe(false);
  expect(currentMessage({ ...pending, expires: Date.now() - 1 }, 55)).toBe(
    false,
  );
  expect(currentMessage(undefined, 55)).toBe(false);
});
