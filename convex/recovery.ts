import { getAuthSessionId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { sha256Hex } from "./lib/hash";
import { checkRateLimit } from "./rateLimit";

// "Open Shots on another device": a one-time code that signs a second browser in as the same person.
// Like the Siri key, it is made from 32 random bytes, shown once, and only its SHA-256 hash is stored.
// A person has at most one; making a new one ends the old one, and using one ends it.
// The sign-in itself is the "recovery" provider in auth.ts, which calls redeem below.

export const USED_OR_REPLACED = "This link has already been used or replaced.";
export const TOO_MANY_TRIES = "Too many tries. Wait a minute and try again.";
// The sign-in is a Convex action called over the app's connection, which carries no client IP. So the limit is
// one bucket for the whole deployment, per minute. With 256-bit codes guessing is hopeless anyway; this only
// stops a flood from costing database writes.
// shortcut: one busy caller can make everyone wait up to a minute to use a link; move the sign-in behind an
// HTTP route that sees x-forwarded-for if that ever happens.
export const RECOVERY_LIMIT = { key: "recovery:global", limit: 30, windowMs: 60_000 };

const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

// Makes the person's code, replacing any earlier one. Returns it: it cannot be shown again.
// An action, not a mutation, so the random bytes come from the system and not from a mutation's replayable seed.
export const create = action({
  args: {},
  handler: async (ctx): Promise<{ code: string }> => {
    const userId = await requireUserId(ctx);
    const code = base64url(crypto.getRandomValues(new Uint8Array(32)));
    await ctx.runMutation(internal.recovery.replace, { userId, codeHash: await sha256Hex(code) });
    return { code };
  },
});

export const replace = internalMutation({
  args: { userId: v.id("users"), codeHash: v.string() },
  handler: async (ctx, { userId, codeHash }) => {
    const old = await ctx.db.query("recoveryCodes").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    for (const row of old) await ctx.db.delete(row._id);
    await ctx.db.insert("recoveryCodes", { codeHash, userId, createdAt: Date.now() });
  },
});

// The person's live sessions other than this one: each is another browser or phone signed in to the same
// library, through a link that was used. A session lasts ten years (auth.ts), so this is how one is ended.
async function otherSessions(ctx: QueryCtx, userId: Id<"users">) {
  const current = await getAuthSessionId(ctx);
  const now = Date.now();
  const sessions = await ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", userId)).collect();
  return sessions.filter((s) => s._id !== current && s.expirationTime > now);
}

// Whether the person has a code, and since when, and how many other devices are signed in. Never the code.
export const status = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const row = await ctx.db.query("recoveryCodes").withIndex("by_user", (q) => q.eq("userId", userId)).first();
    return { exists: row !== null, since: row?.createdAt ?? null, otherDevices: (await otherSessions(ctx, userId)).length };
  },
});

// Signs every other device out of this library, and ends the link too. Their sessions and refresh tokens are
// deleted, so they cannot renew; a token they already hold stops working when it expires, within an hour.
// This device's session (getAuthSessionId) stays. Also used by "Delete everything" (shots.removeAll).
export async function endOtherSessions(ctx: MutationCtx, userId: Id<"users">) {
  const sessions = await otherSessions(ctx, userId);
  for (const session of sessions) {
    const tokens = await ctx.db.query("authRefreshTokens").withIndex("sessionId", (q) => q.eq("sessionId", session._id)).collect();
    for (const token of tokens) await ctx.db.delete(token._id);
    await ctx.db.delete(session._id);
  }
  const codes = await ctx.db.query("recoveryCodes").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
  for (const row of codes) await ctx.db.delete(row._id);
  return { signedOut: sessions.length };
}

export const signOutOthers = mutation({
  args: {},
  handler: async (ctx) => endOtherSessions(ctx, await requireUserId(ctx)),
});

// Ends the person's code: the link stops working.
export const revoke = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const rows = await ctx.db.query("recoveryCodes").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    for (const row of rows) await ctx.db.delete(row._id);
    return null;
  },
});

// Uses up a code: returns its owner and deletes it, or null for a code that is unknown, used or replaced.
// Every try counts against RECOVERY_LIMIT, in the same transaction, so a refused try is still counted.
export const redeem = internalMutation({
  args: { codeHash: v.string() },
  handler: async (ctx, { codeHash }) => {
    const { key, limit, windowMs } = RECOVERY_LIMIT;
    if (!(await checkRateLimit(ctx, key, limit, windowMs)).ok) return { limited: true, userId: null };
    const row = codeHash === "" ? null : await ctx.db.query("recoveryCodes").withIndex("by_codeHash", (q) => q.eq("codeHash", codeHash)).unique();
    if (row === null) return { limited: false, userId: null };
    await ctx.db.delete(row._id);
    const user = await ctx.db.get(row.userId);
    return { limited: false, userId: user === null ? null : row.userId };
  },
});
