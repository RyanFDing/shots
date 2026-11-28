import { query } from "./_generated/server";
import { FREE_IMPORT_LIMIT, globalDailyCap, importAllowance, importsUnlimited, nextUtcMidnight } from "./lib/importPlan";
import { requireUserId } from "./lib/auth";
import { getPlan } from "./lib/plan";
import { readsToday } from "./extract";

// limit: how many of the newest library screenshots the app offers this user. null means no cap.
// remaining: how many more the server accepts now (null: unlimited). resetsAt: when the current allowance
// window ends and more can come in (null: unlimited, or no window running). globalPaused: the deployment has
// read its daily total, so new screenshots wait, still uploaded, until after the next UTC midnight.
// shortcut: Date.now() in a query is fixed when the query runs, so an open screen does not tick over at resetsAt
// by itself; the app should re-run the query (or compare resetsAt to its own clock) if that matters.
export const importInfo = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const plan = await getPlan(ctx, userId);
    const now = Date.now();
    const unlimited = importsUnlimited(plan);
    const user = await ctx.db.get(userId);
    const allowance = unlimited ? { remaining: null, resetsAt: null } : importAllowance(user ?? {}, now);
    const globalPaused = (await readsToday(ctx, now)) >= globalDailyCap();
    return { plan, limit: unlimited ? null : FREE_IMPORT_LIMIT, ...allowance, globalPaused };
  },
});

// Whether the deployment has read its daily total, for people who have no account yet (bring) and for the
// import and Today screens. Public and unauthenticated on purpose: it is one answer for everyone and says
// nothing about any person. resetsAt is the next UTC midnight while paused, else null.
export const globalStatus = query({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const paused = (await readsToday(ctx, now)) >= globalDailyCap();
    return { paused, resetsAt: paused ? nextUtcMidnight(now) : null };
  },
});

// Live count for "12 of 50 read". total is every screenshot not yet hidden; read is the ones with a result.
export const progress = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const rows = await ctx.db
      .query("screenshots")
      .withIndex("by_user_takenAt", (q) => q.eq("userId", userId))
      .collect();
    const visible = rows.filter((r) => r.hidden !== true);
    const count = (status: string) => visible.filter((r) => r.status === status).length;
    return {
      total: visible.length,
      read: count("ready"),
      failed: count("failed"),
      pending: count("uploaded") + count("processing"),
      uploaded: visible.length,
    };
  },
});
