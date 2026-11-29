import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";

// A fixed-window limiter for the public HTTP endpoints and the recovery sign-in: at most `limit` hits per key
// in each window of `windowMs`, the window starting at the first hit after the last one ended.
// One row per key ever seen (one per client IP and per key hash). The daily sweep below deletes rows whose
// window started more than two days ago; the longest window is a day, so a deleted row was no longer limiting.
export async function checkRateLimit(ctx: MutationCtx, key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).unique();
  // A limit of 0 (an env cap set to "0") allows nothing, not one hit per window.
  if (limit <= 0) return { ok: false, retryAfterMs: row ? Math.max(0, row.windowStart + windowMs - now) : windowMs };
  if (row === null || now - row.windowStart >= windowMs) {
    if (row === null) await ctx.db.insert("rateLimits", { key, windowStart: now, count: 1 });
    else await ctx.db.patch(row._id, { windowStart: now, count: 1 });
    return { ok: true, retryAfterMs: 0 };
  }
  if (row.count >= limit) return { ok: false, retryAfterMs: row.windowStart + windowMs - now };
  await ctx.db.patch(row._id, { count: row.count + 1 });
  return { ok: true, retryAfterMs: 0 };
}

// Would one more hit be allowed? Counts nothing.
export async function peekRateLimit(ctx: MutationCtx, key: string, limit: number, windowMs: number) {
  if (limit <= 0) return false;
  const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).unique();
  return row === null || Date.now() - row.windowStart >= windowMs || row.count < limit;
}

// For HTTP actions, which cannot write to the database themselves.
export const hit = internalMutation({
  args: { key: v.string(), limit: v.number(), windowMs: v.number() },
  handler: (ctx, { key, limit, windowMs }) => checkRateLimit(ctx, key, limit, windowMs),
});

// Rows deleted per run of the sweep; when there were more, it schedules itself again.
export const SWEEP_BATCH = 500;
export const SWEEP_AGE_MS = 2 * 24 * 60 * 60 * 1000;

// Deletes rows whose window started more than SWEEP_AGE_MS ago (crons.ts runs it daily). Returns how many it deleted.
export const sweep = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - SWEEP_AGE_MS;
    const old = await ctx.db
      .query("rateLimits")
      .withIndex("by_windowStart", (q) => q.lt("windowStart", cutoff))
      .take(SWEEP_BATCH + 1);
    for (const row of old.slice(0, SWEEP_BATCH)) await ctx.db.delete(row._id);
    if (old.length > SWEEP_BATCH) await ctx.scheduler.runAfter(0, internal.rateLimit.sweep, {});
    return Math.min(old.length, SWEEP_BATCH);
  },
});
