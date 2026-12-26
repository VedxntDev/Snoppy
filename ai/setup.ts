type Settings = Record<string, string | undefined>;

export function missingSettings(env: Settings, telegram = false) {
  const keys = ["OPENROUTER_API_KEY", "OPENROUTER_DEFAULT_MODEL"];
  if (telegram) keys.push("TELEGRAM_BOT_TOKEN", "TELEGRAM_OWNER_ID");
  return keys.filter((key) => {
    const value = env[key]?.trim();
    return (
      !value ||
      value.startsWith("your_") ||
      (key === "TELEGRAM_OWNER_ID" && !/^[1-9]\d*$/.test(value))
    );
  });
}

export function checkSetup(telegram = false) {
  const missing = missingSettings(process.env, telegram);
  if (!missing.length) return true;
  console.error(
    "Set valid values in .env or your shell for " + missing.join(", "),
  );
  return false;
}
