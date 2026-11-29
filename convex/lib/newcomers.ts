import type { MutationCtx } from "../_generated/server";
import { DAY_MS, envCount, globalDailyCap, importsUnlimited, nextUtcMidnight, utcDay } from "./importPlan";
import { checkRateLimit, peekRateLimit } from "../rateLimit";

// docs/SECURITY.md M2: anonymous sign-in is free, so a script can make many accounts and each one gets a full
// allowance. Per-person caps can't stop that, and the global daily caps would let it use up the day for everyone.
// So accounts in their first 24 hours share one pool per deployment for each paid thing (reads, questions, album
// sorts), by default 30% of that thing's global cap. A sign-up script can use up the newcomers' share; people who
// joined before today keep the rest.
// shortcut: an attacker who makes accounts and waits a day gets past this (each aged account still has only its
// own small daily allowance). Closing that needs a scarce identity: a per-IP limit on sign-in, or email sign-in.
export const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;

// A paid account (or every account on a DEV_UNLIMITED_IMPORT deployment) is never held by a pool: it cost money to make.
export const isNewAccount = (user: { _creationTime: number; plan?: "free" | "paid" } | null, now: number) =>
  user !== null && now - user._creationTime < NEW_ACCOUNT_MS && !importsUnlimited(user.plan === "paid" ? "paid" : "free");

// The newcomers' pool for a global cap: SHOTS_NEWCOMER_PERCENT of it (default 30, at most 100), rounded down; a cap
// too small for a share (say 1) leaves newcomers none.
// Why 30 and not half: the reads pool is counted when a read is queued and the global cap when it starts, so reads
// queued just before UTC midnight that start after it count toward the day before. On one day newcomers can then
// start up to twice their share. At 30, people who joined earlier always keep at least 40% of the day's reads.
// shortcut: count a newcomer's queued read again on the day it starts (a poolDay on the row, checked in kick) to
// make it exact; that changes how the read queue holds rows, so it was left for a calmer day (docs/lanes/S1.md).
export function newcomerCap(globalCap: number) {
  const percent = Math.min(100, envCount(process.env.SHOTS_NEWCOMER_PERCENT, 30));
  return Math.floor((globalCap * percent) / 100);
}

// Each pool runs on the same window as the global cap it is half of (docs/lanes/S1.md, review finding 1): on its
// own first-hit window, newcomers could spend one pool just before the global window turned over and a fresh one
// just after, and so use up the whole cap. A pool's key names the global window it belongs to; rateLimit.sweep
// deletes old keys.

// Reads count per UTC day (dailyReads), so the reads pool does too. It covers imports, manual retries and the
// automatic re-reads of a failing upload, because each of those is a paid read.
export const readsPoolKey = (now: number) => `imports:new:${utcDay(now)}`;
export const readsPoolResetsAt = nextUtcMidnight;

// Whether a newcomer may have one more read, without counting it. True for anyone who isn't a newcomer.
export async function newcomerReadAllowed(ctx: MutationCtx, user: { _creationTime: number } | null, now: number) {
  return !isNewAccount(user, now) || (await peekRateLimit(ctx, readsPoolKey(now), newcomerCap(globalDailyCap()), DAY_MS));
}

// Counts one read against the pool when the user is a newcomer.
export async function countNewcomerRead(ctx: MutationCtx, user: { _creationTime: number } | null, now: number) {
  if (isNewAccount(user, now)) await checkRateLimit(ctx, readsPoolKey(now), newcomerCap(globalDailyCap()), DAY_MS);
}

// For a global cap on a first-hit window (questions, album sorts): the start of the window the next hit falls in.
export async function globalWindowStart(ctx: MutationCtx, key: string, windowMs: number, now: number) {
  const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).unique();
  return row !== null && now - row.windowStart < windowMs ? row.windowStart : now;
}
