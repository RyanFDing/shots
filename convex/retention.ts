import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { envCount } from "./lib/importPlan";
import { startDeleteEverything } from "./shots";

// Anonymous accounts nobody has touched for this many days lose their screenshots and readings (docs/PRO-BAR.md B2:
// "deletes the screenshots and readings"). The account itself stays, so a device that comes back keeps its session
// and is told its library was cleared. SHOTS_ANON_ERASE_ACCOUNT=1 also deletes the account (sign-in records and the
// user row). SHOTS_ANON_RETENTION_DAYS; unset, blank, 0 or not a number means the default.
export const DEFAULT_RETENTION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
export const retentionDays = () => envCount(process.env.SHOTS_ANON_RETENTION_DAYS, 0) || DEFAULT_RETENTION_DAYS;
const eraseAccounts = () => process.env.SHOTS_ANON_ERASE_ACCOUNT === "1";
// Already cleared since the person was last here: nothing more to do.
const cleared = (u: Doc<"users">, touched: number) => (u.libraryClearedAt ?? 0) >= touched;

// Users looked at per run, and deleted rows per erase run. A run that has more to do schedules itself again.
export const SWEEP_BATCH = 50;
const ERASE_BATCH = 1000;

// When an account was last touched: the latest of
// - lastOpenedAt: set by today.appOpened, which the app (web included) calls at launch and on every return to the foreground;
// - createdAt, or the row's own creation time for users made before createdAt existed;
// - its newest screenshot, newest question and newest sign-in session, by creation time.
// The extra signals cover the server doing work for someone whose app did not report an open (a share-sheet
// upload, the Siri key, an old client). Taking the latest means any sign of life keeps the account.
export async function lastTouched(ctx: MutationCtx, user: Doc<"users">): Promise<number> {
  const [shot, question, session] = await Promise.all([
    ctx.db.query("screenshots").withIndex("by_user", (q) => q.eq("userId", user._id)).order("desc").first(),
    ctx.db.query("questions").withIndex("by_user_createdAt", (q) => q.eq("userId", user._id)).order("desc").first(),
    ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", user._id)).order("desc").first(),
  ]);
  return Math.max(
    user.lastOpenedAt ?? 0,
    user.createdAt ?? user._creationTime,
    user._creationTime,
    shot?._creationTime ?? 0,
    question?.createdAt ?? 0,
    session?._creationTime ?? 0,
  );
}

// An account that never brought in a screenshot has nothing to lose, so the sweep deletes it whole, whatever
// SHOTS_ANON_ERASE_ACCOUNT says: otherwise every account a script makes and leaves (docs/SECURITY.md M2, P2-L2)
// would be kept, and read by every daily run, forever. A device that comes back just signs in again.
// An account cleared before this rule (libraryClearedAt) is left as it is: its emptiness says nothing.
async function neverImported(ctx: MutationCtx, u: Doc<"users">) {
  if (u.firstImportAt !== undefined || u.importWindowStart !== undefined || u.libraryClearedAt !== undefined) return false;
  return (await ctx.db.query("screenshots").withIndex("by_user", (q) => q.eq("userId", u._id)).first()) === null;
}

// Only anonymous, unpaid accounts are ever deleted. An account with an email or phone was upgraded on purpose.
const deletable = (u: Doc<"users">) => u.isAnonymous === true && u.plan !== "paid" && u.email === undefined && u.phone === undefined;

// Looks at one page of users (oldest first), starts deleting the abandoned ones, and queues the next page.
// shortcut: every run walks all users older than the cutoff, 50 at a time, so the daily cost grows with the
// number of kept accounts; add a lastTouched index if that gets large.
export const sweep = internalMutation({
  args: { cursor: v.optional(v.union(v.string(), v.null())) },
  handler: async (ctx, { cursor }) => {
    const now = Date.now();
    const cutoff = now - retentionDays() * DAY_MS;
    const page = await ctx.db
      .query("users")
      .withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff))
      .paginate({ numItems: SWEEP_BATCH, cursor: cursor ?? null });
    for (const user of page.page) {
      if (!deletable(user)) continue;
      const touched = await lastTouched(ctx, user);
      if (touched >= cutoff || cleared(user, touched)) continue;
      // Each account's first delete pass runs in its own transaction: up to 50 of them (200 screenshots each, with
      // their texts, files and reminders) in this one would pass Convex's per-mutation limits, and then this page,
      // and every page after it, would fail every day.
      await ctx.scheduler.runAfter(0, internal.retention.startErase, { userId: user._id });
    }
    if (!page.isDone) await ctx.scheduler.runAfter(0, internal.retention.sweep, { cursor: page.continueCursor });
    return null;
  },
});

// Starts deleting one abandoned account. Checks again first: the person may have come back since the sweep ran.
export const startErase = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    const cutoff = Date.now() - retentionDays() * DAY_MS;
    if (user === null || !deletable(user)) return null;
    const touched = await lastTouched(ctx, user);
    if (touched >= cutoff || cleared(user, touched)) return null;
    const erase = eraseAccounts() || (await neverImported(ctx, user));
    if (!erase) await ctx.db.patch(userId, { libraryClearedAt: Date.now() });
    await startDeleteEverything(ctx, userId, erase);
    return null;
  },
});

// The last step, after every screenshot and the rest are gone: the sign-in records and the user row.
// Keeps the account if the person came back since the delete began (`before`).
export const eraseAccount = internalMutation({
  args: { userId: v.id("users"), before: v.number() },
  handler: async (ctx, { userId, before }) => {
    const user = await ctx.db.get(userId);
    // Any sign of life since the delete began (an open, an import, a question, a new sign-in) keeps the account.
    if (user === null || !deletable(user) || (await lastTouched(ctx, user)) > before) return null;
    let left = ERASE_BATCH;
    const sessions = await ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", userId)).collect();
    for (const s of sessions) {
      const tokens = await ctx.db.query("authRefreshTokens").withIndex("sessionId", (q) => q.eq("sessionId", s._id)).take(left);
      for (const t of tokens) await ctx.db.delete(t._id);
      left -= tokens.length;
      if (left <= 0) {
        await ctx.scheduler.runAfter(0, internal.retention.eraseAccount, { userId, before });
        return null;
      }
      await ctx.db.delete(s._id);
    }
    const accounts = await ctx.db.query("authAccounts").withIndex("userIdAndProvider", (q) => q.eq("userId", userId)).collect();
    for (const a of accounts) {
      const codes = await ctx.db.query("authVerificationCodes").withIndex("accountId", (q) => q.eq("accountId", a._id)).collect();
      for (const c of codes) await ctx.db.delete(c._id);
      await ctx.db.delete(a._id);
    }
    await ctx.db.delete(userId);
    return null;
  },
});
