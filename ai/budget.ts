import { policy } from "./policy";
// Shared by the planner and its selected local steps. Usage arrives after generation.
export function budget(env: NodeJS.ProcessEnv = process.env) {
  function limit(name: string, fallback: number) {
    const n = Number(env[name] ?? fallback);
    if (!Number.isSafeInteger(n) || n < 1)
      throw Error(name + " must be a positive integer");
    return n;
  }
  const rules = policy();
  const steps = Math.min(
    rules.maxSteps ?? Infinity,
    limit("SNOOPY_MAX_STEPS", 40),
  );
  let tokens = Math.min(
    rules.maxTokens ?? Infinity,
    limit("SNOOPY_MAX_TOKENS", 100000),
  );
  if (env.SNOOPY_BUDGET_USD !== undefined) {
    const usd = Number(env.SNOOPY_BUDGET_USD),
      rate = Number(env.SNOOPY_USD_PER_MILLION);
    if (
      !Number.isFinite(usd) ||
      usd <= 0 ||
      !Number.isFinite(rate) ||
      rate <= 0
    )
      throw Error(
        "Set positive SNOOPY_BUDGET_USD and SNOOPY_USD_PER_MILLION values.",
      );
    tokens = Math.min(tokens, Math.floor((usd * 1000000) / rate));
    if (tokens < 1) throw Error("Estimated budget is below one token.");
  }
  let count = 0,
    used = 0;
  return {
    maxRetries: 0,
    maxOutputTokens: Math.min(tokens, 8192),
    prepareStep: () => {
      if (++count > steps || used >= tokens)
        throw Error(
          "AI run stopped at the configured budget. No pending changes applied.",
        );
      return {};
    },
    onStepFinish: ({ usage }: { usage: { totalTokens?: number } }) => {
      if (
        usage.totalTokens === undefined &&
        env.SNOOPY_BUDGET_USD !== undefined
      )
        throw Error("Token usage unavailable. Cannot estimate cost.");
      used += usage.totalTokens ?? 0;
      if (used > tokens)
        throw Error(
          "AI run exceeded token budget. No pending changes applied.",
        );
    },
  };
}
