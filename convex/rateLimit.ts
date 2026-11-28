import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";

// A fixed-window limiter for the public HTTP endpoints and the recovery sign-in: at most `limit` hits per key
// in each window of `windowMs`, the window starting at the first hit after the last one ended.
// shortcut: one row per key ever seen (one per client IP and per key hash), never cleaned up; add a daily cron
// that deletes rows whose window ended long ago if the table grows past about 100k rows.
export async function checkRateLimit(ctx: MutationCtx, key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).unique();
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
  const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).unique();
  return row === null || Date.now() - row.windowStart >= windowMs || row.count < limit;
}

// For HTTP actions, which cannot write to the database themselves.
export const hit = internalMutation({
  args: { key: v.string(), limit: v.number(), windowMs: v.number() },
  handler: (ctx, { key, limit, windowMs }) => checkRateLimit(ctx, key, limit, windowMs),
});
