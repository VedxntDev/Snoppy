import type { Telegraf } from "telegraf";
import { isOwner } from "./auth";
import { WELCOME } from "./constants";
import { clip, commandArg } from "./text";
import { runAgent, runAsk, runPlanSteps } from "./agent-run";
import { generatePlan } from "../plan/planner";
import {
  planKeyboard,
  planMessage,
  planSessions,
  refreshPlanUi,
  type PlanSession,
} from "./plan-sessions";
import { approvalDiff, approvalSessions } from "./approval-session";

import { currentMessage } from "./session";
export function registerHandlers(bot: Telegraf, allowWrites = false) {
  bot.use(async (ctx, next) => {
    if (
      ctx.chat?.type !== "private" ||
      !ctx.from ||
      !isOwner(ctx.from.id) ||
      !isOwner(ctx.chat.id)
    )
      return;
    const cb = ctx.callbackQuery;
    if (cb && "data" in cb) {
      const sessions = cb.data.startsWith("plan_")
        ? planSessions
        : approvalSessions;
      if (
        !allowWrites ||
        !currentMessage(sessions.get(ctx.chat.id), cb.message?.message_id)
      )
        return ctx
          .answerCbQuery("Expired or disabled. Start again.")
          .catch(() => {});
    }
    return next();
  });
  bot.command("start", async (ctx) => {
    if (!isOwner(ctx.chat.id)) return;
    await ctx.reply(WELCOME, { parse_mode: "Markdown" });
  });

  bot.command("ask", async (ctx) => {
    if (!isOwner(ctx.chat.id)) return;
    const q = commandArg(ctx.message.text, "ask");
    if (!q)
      return ctx.reply("Usage: `/ask <your question>`", {
        parse_mode: "Markdown",
      });

    await ctx.reply("🔍 Researching your question…");
    void runAsk(ctx, q).catch(() =>
      ctx.reply("Request failed. Check setup and connection.").catch(() => {}),
    );
  });

  bot.command("agent", async (ctx) => {
    if (!isOwner(ctx.chat.id)) return;
    if (!allowWrites) return ctx.reply("Read-only mode. Use /ask or /plan.");
    const goal = commandArg(ctx.message.text, "agent");
    if (!goal)
      return ctx.reply("Usage: `/agent <task description>`", {
        parse_mode: "Markdown",
      });
    await ctx.reply("🤖 Agent is working on your task…");
    void runAgent(ctx, ctx.chat.id, goal).catch(() =>
      ctx.reply("Request failed. Check setup and connection.").catch(() => {}),
    );
  });

  bot.command("plan", async (ctx) => {
    if (!isOwner(ctx.chat.id)) return;
    const goal = commandArg(ctx.message.text, "plan");

    if (!goal)
      return ctx.reply("Usage: `/plan <your goal>`", {
        parse_mode: "Markdown",
      });

    await ctx.reply("🧭 Generating a plan…");

    void (async () => {
      const plan = await generatePlan(goal);
      const session: PlanSession = {
        plan,
        selected: new Set(plan.steps.map((s) => s.id)),
      };
      if (!allowWrites)
        return ctx.reply(
          clip(
            plan.steps
              .map(
                (s, i) => String(i + 1) + ". " + s.title + "\n" + s.description,
              )
              .join("\n"),
          ),
        );
      const sent = await ctx.reply(planMessage(session), planKeyboard(session));
      session.messageId = sent.message_id;
      session.expires = Date.now() + 300000;
      planSessions.set(ctx.chat.id, session);
    })().catch(() =>
      ctx.reply("Request failed. Check setup and connection.").catch(() => {}),
    );
  });

  bot.action(/^plan_toggle:(.+)$/, async (ctx) => {
    if (!isOwner(ctx.chat!.id)) return ctx.answerCbQuery().catch(() => {});
    const s = planSessions.get(ctx.chat!.id);
    if (!s) return ctx.answerCbQuery().catch(() => {});

    const id = ctx.match[1]!;
    if (s.selected.has(id)) s.selected.delete(id);
    else s.selected.add(id);

    await refreshPlanUi(ctx, s);
    await ctx.answerCbQuery().catch(() => {});
  });

  bot.action("plan_all", async (ctx) => {
    if (!isOwner(ctx.chat!.id)) return ctx.answerCbQuery().catch(() => {});
    const s = planSessions.get(ctx.chat!.id);
    if (!s) return ctx.answerCbQuery().catch(() => {});
    for (const step of s.plan.steps) s.selected.add(step.id);
    await refreshPlanUi(ctx, s);
    await ctx.answerCbQuery().catch(() => {});
  });

  bot.action("plan_none", async (ctx) => {
    if (!isOwner(ctx.chat!.id)) return ctx.answerCbQuery().catch(() => {});
    const s = planSessions.get(ctx.chat!.id);
    if (!s) return ctx.answerCbQuery().catch(() => {});
    s.selected.clear();
    await refreshPlanUi(ctx, s);
    await ctx.answerCbQuery().catch(() => {});
  });

  bot.action("plan_proceed", async (ctx) => {
    if (!isOwner(ctx.chat!.id)) return ctx.answerCbQuery().catch(() => {});
    const s = planSessions.get(ctx.chat!.id);
    if (!s) return ctx.answerCbQuery().catch(() => {});

    const steps = s.plan.steps.filter((step) => s.selected.has(step.id));
    if (steps.length === 0) return ctx.answerCbQuery().catch(() => {});

    const { plan } = s;
    planSessions.delete(ctx.chat!.id);
    const list = steps.map((step, i) => `${i + 1}. ${step.title}`).join("\n");
    await ctx.editMessageText(
      `🚀 Executing ${steps.length} step(s)…\n\n${list}`,
    );
    await ctx.answerCbQuery().catch(() => {});

    void runPlanSteps(ctx, ctx.chat!.id, plan, steps).catch(() =>
      ctx.reply("Request failed. Check setup and connection.").catch(() => {}),
    );
  });

  bot.action("approval_diff", async (ctx) => {
    if (!isOwner(ctx.chat!.id)) return ctx.answerCbQuery().catch(() => {});
    const s = approvalSessions.get(ctx.chat!.id);
    if (!s) return ctx.answerCbQuery().catch(() => {});
    await ctx.answerCbQuery().catch(() => {});
    await ctx.reply(clip(approvalDiff(s.pending)));
  });

  bot.action("approval_accept", async (ctx) => {
    if (!isOwner(ctx.chat!.id)) return ctx.answerCbQuery().catch(() => {});
    const s = approvalSessions.get(ctx.chat!.id);
    if (!s) return ctx.answerCbQuery().catch(() => {});

    approvalSessions.delete(ctx.chat!.id);
    for (const a of s.pending) s.tracker.updateStatus(a.id, "approved", true);
    const { errors } = s.executor.applyApprovedFromTracker();
    s.executor.clearStaging();

    await ctx.editMessageText(
      errors.length
        ? "Some actions failed or were skipped. Check the local terminal before retrying."
        : "✅ All changes applied.",
    );
    await ctx
      .answerCbQuery(errors.length ? "Review errors" : "Applied!")
      .catch(() => {});
    if (errors.length) console.error(errors);
  });

  bot.action("approval_reject", async (ctx) => {
    if (!isOwner(ctx.chat!.id)) return ctx.answerCbQuery().catch(() => {});
    const s = approvalSessions.get(ctx.chat!.id);
    if (!s) return ctx.answerCbQuery().catch(() => {});

    approvalSessions.delete(ctx.chat!.id);
    for (const a of s.pending) s.tracker.updateStatus(a.id, "rejected", false);
    s.executor.clearStaging();

    await ctx.editMessageText("❌ All changes rejected. Nothing was applied.");
    await ctx.answerCbQuery("Rejected").catch(() => {});
  });
}
