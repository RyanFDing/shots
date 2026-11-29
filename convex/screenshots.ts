import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { DAY_MS, countImport, globalDailyCap, importsUnlimited } from "./lib/importPlan";
import { isNewAccount, newcomerCap } from "./lib/newcomers";
import { checkRateLimit, peekRateLimit } from "./rateLimit";

// The largest file a screenshot may be, the same as POST /upload's limit. The app sends about 150 KB.
export const MAX_SCREENSHOT_BYTES = 10 * 1024 * 1024;
// Upload addresses per person per hour. An upload address takes any file of any size, so this slows a script
// that fills storage without ever making a screenshot; sweepUploads deletes what such a script leaves behind.
export const UPLOAD_URL_LIMIT = { limit: 600, windowMs: 60 * 60 * 1000 };
export const TOO_MANY_UPLOADS = "Too many uploads at once. Wait a little and try again.";

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const { limit, windowMs } = UPLOAD_URL_LIMIT;
    if (!(await checkRateLimit(ctx, `uploadUrl:${userId}`, limit, windowMs)).ok) throw new Error(TOO_MANY_UPLOADS);
    return await ctx.storage.generateUploadUrl();
  },
});

// A file no screenshot uses is an upload that was never finished, or one sent only to fill storage.
// Files older than an hour (an upload address lasts about that long) with no screenshot are deleted.
// Runs from crons.ts on the last few hours; an operator can sweep everything once with
// npx convex run screenshots:sweepUploads '{"from":0}'
export const SWEEP_AGE_MS = 60 * 60 * 1000;
const SWEEP_LOOKBACK_MS = 3 * 60 * 60 * 1000;
const SWEEP_BATCH = 500;
export const sweepUploads = internalMutation({
  args: { from: v.optional(v.number()), to: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const to = args.to ?? Date.now() - SWEEP_AGE_MS;
    const from = args.from ?? to - SWEEP_LOOKBACK_MS;
    const files = await ctx.db.system
      .query("_storage")
      .withIndex("by_creation_time", (q) => q.gt("_creationTime", from).lte("_creationTime", to))
      .take(SWEEP_BATCH);
    let deleted = 0;
    for (const file of files) {
      const used = await ctx.db.query("screenshots").withIndex("by_storageId", (q) => q.eq("storageId", file._id)).first();
      if (used !== null) continue;
      await ctx.storage.delete(file._id);
      deleted++;
    }
    if (files.length === SWEEP_BATCH)
      await ctx.scheduler.runAfter(0, internal.screenshots.sweepUploads, { from: files[files.length - 1]._creationTime, to });
    return deleted;
  },
});

// True when the person removed this screenshot from Shots. It must not be imported again.
async function wasRemoved(ctx: QueryCtx, userId: Id<"users">, deviceAssetId: string) {
  const row = await ctx.db
    .query("removedAssets")
    .withIndex("by_user_deviceAssetId", (q) => q.eq("userId", userId).eq("deviceAssetId", deviceAssetId))
    .first();
  return row !== null;
}

// Deletes an upload that no screenshot uses. The id comes from the client, so check that nobody's
// screenshot points at it first: otherwise a caller could delete a file by naming it.
async function discardUpload(ctx: MutationCtx, storageId: Id<"_storage">) {
  const used = await ctx.db
    .query("screenshots")
    .withIndex("by_storageId", (q) => q.eq("storageId", storageId))
    .first();
  if (used === null) await ctx.storage.delete(storageId).catch(() => undefined);
}

// Bounds on what the client names. A web id is "web:" and a 64-character hash; an iPhone asset id is shorter.
export const MAX_ASSET_IDS = 500;
export const MAX_ASSET_ID_LENGTH = 200;

// The ids the phone should upload: not already in Shots, and not removed from it by the person.
export const unknownDeviceAssetIds = query({
  args: { deviceAssetIds: v.array(v.string()) },
  handler: async (ctx, { deviceAssetIds }) => {
    const userId = await requireUserId(ctx);
    // The app asks 100 at a time (src/lib/sync-plan.ts chunk); a much longer list would only run into read limits.
    if (deviceAssetIds.length > MAX_ASSET_IDS) throw new Error(`At most ${MAX_ASSET_IDS} ids at a time`);
    const unknown: string[] = [];
    for (const deviceAssetId of deviceAssetIds) {
      const existing = await ctx.db
        .query("screenshots")
        .withIndex("by_user_deviceAssetId", (q) =>
          q.eq("userId", userId).eq("deviceAssetId", deviceAssetId),
        )
        .first();
      if (deviceAssetId.length > MAX_ASSET_ID_LENGTH) continue;
      if (existing === null && !(await wasRemoved(ctx, userId, deviceAssetId))) unknown.push(deviceAssetId);
    }
    return unknown;
  },
});

export type AddResult =
  | { kind: "added"; id: Id<"screenshots"> }
  | { kind: "exists"; id: Id<"screenshots"> }
  | { kind: "removed" }
  | { kind: "refused" }
  | { kind: "capped"; resetsAt: number };

// Whether a client-named upload may become this screenshot: it exists, is image-sized and not some other type,
// and no screenshot already uses it. The id comes from the client, so without this a caller could keep any file
// at all, or point a screenshot of their own at someone else's file and then delete it by removing theirs.
async function usableUpload(ctx: MutationCtx, storageId: Id<"_storage">) {
  const file = await ctx.db.system.get(storageId);
  if (file === null || file.size > MAX_SCREENSHOT_BYTES) return false;
  if (file.contentType && !file.contentType.toLowerCase().startsWith("image/")) return false;
  const used = await ctx.db
    .query("screenshots")
    .withIndex("by_storageId", (q) => q.eq("storageId", storageId))
    .first();
  return used === null;
}

export const NEWCOMER_IMPORTS = "imports:new";

// When the window of a rateLimits key ends (now, when it has no row).
async function windowEnd(ctx: MutationCtx, key: string, windowMs: number, now: number) {
  const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).unique();
  return row === null ? now : row.windowStart + windowMs;
}

// The one way a screenshot comes into Shots, from the app or from /upload: skips one already here or removed by
// the person, counts it against their allowance, and queues it to be read. Every refusal deletes the upload.
export async function addScreenshot(
  ctx: MutationCtx,
  userId: Id<"users">,
  { deviceAssetId, storageId, takenAt, takenAtUnknown }: { deviceAssetId: string; storageId: Id<"_storage">; takenAt: number; takenAtUnknown?: boolean },
): Promise<AddResult> {
  if (deviceAssetId.length === 0 || deviceAssetId.length > MAX_ASSET_ID_LENGTH) {
    await discardUpload(ctx, storageId);
    return { kind: "refused" };
  }
  // takenAt orders the library and becomes dates on screen: a value that isn't a real time becomes now, unknown.
  if (!Number.isFinite(takenAt) || takenAt < 0 || takenAt > Date.now() + DAY_MS) {
    takenAt = Date.now();
    takenAtUnknown = true;
  }
  const existing = await ctx.db
    .query("screenshots")
    .withIndex("by_user_deviceAssetId", (q) =>
      q.eq("userId", userId).eq("deviceAssetId", deviceAssetId),
    )
    .first();
  if (existing !== null) {
    if (existing.storageId !== storageId) await discardUpload(ctx, storageId);
    return { kind: "exists", id: existing._id };
  }
  if (!(await usableUpload(ctx, storageId))) {
    await discardUpload(ctx, storageId);
    return { kind: "refused" };
  }
  // Removed by the person: drop the upload and create nothing.
  if (await wasRemoved(ctx, userId, deviceAssetId)) {
    await discardUpload(ctx, storageId);
    return { kind: "removed" };
  }
  // Over the free allowance (see lib/importPlan.ts): nothing is imported.
  const user = await ctx.db.get(userId);
  if (!importsUnlimited(user?.plan === "paid" ? "paid" : "free")) {
    const now = Date.now();
    // Accounts under a day old share one pool of imports (lib/newcomers.ts). A full pool refuses before the
    // person's own allowance is counted, and is counted only once the person's own allowance allows.
    const newcomer = isNewAccount(user, now);
    const pool = newcomerCap(globalDailyCap());
    if (newcomer && !(await peekRateLimit(ctx, NEWCOMER_IMPORTS, pool, DAY_MS))) {
      await discardUpload(ctx, storageId);
      return { kind: "capped", resetsAt: await windowEnd(ctx, NEWCOMER_IMPORTS, DAY_MS, now) };
    }
    const { allowed, resetsAt, counter } = countImport(user ?? {}, now);
    await ctx.db.patch(userId, counter);
    if (!allowed) {
      await discardUpload(ctx, storageId);
      return { kind: "capped", resetsAt };
    }
    if (newcomer) await checkRateLimit(ctx, NEWCOMER_IMPORTS, pool, DAY_MS);
  }
  const id = await ctx.db.insert("screenshots", {
    userId,
    deviceAssetId,
    storageId,
    takenAt,
    ...(takenAtUnknown ? { takenAtUnknown } : {}),
    status: "uploaded",
  });
  await ctx.scheduler.runAfter(0, internal.extract.kick, {});
  return { kind: "added", id };
}

// Returns the screenshot's id, or null when it was not imported (removed by the person, over the allowance, or not a usable upload).
export const create = mutation({
  args: {
    deviceAssetId: v.string(),
    storageId: v.id("_storage"),
    takenAt: v.number(),
    takenAtUnknown: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const result = await addScreenshot(ctx, userId, args);
    return result.kind === "added" || result.kind === "exists" ? result.id : null;
  },
});

// Same as create, but says why nothing was imported: { kind: "added" | "exists", id }, { kind: "removed" },
// { kind: "refused" }, or { kind: "capped", resetsAt } when the allowance is used up until resetsAt.
export const add = mutation({
  args: {
    deviceAssetId: v.string(),
    storageId: v.id("_storage"),
    takenAt: v.number(),
    takenAtUnknown: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    return await addScreenshot(ctx, userId, args);
  },
});
