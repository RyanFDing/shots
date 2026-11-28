import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { countImport, importsUnlimited } from "./lib/importPlan";

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUserId(ctx);
    return await ctx.storage.generateUploadUrl();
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

// The ids the phone should upload: not already in Shots, and not removed from it by the person.
export const unknownDeviceAssetIds = query({
  args: { deviceAssetIds: v.array(v.string()) },
  handler: async (ctx, { deviceAssetIds }) => {
    const userId = await requireUserId(ctx);
    const unknown: string[] = [];
    for (const deviceAssetId of deviceAssetIds) {
      const existing = await ctx.db
        .query("screenshots")
        .withIndex("by_user_deviceAssetId", (q) =>
          q.eq("userId", userId).eq("deviceAssetId", deviceAssetId),
        )
        .first();
      if (existing === null && !(await wasRemoved(ctx, userId, deviceAssetId))) unknown.push(deviceAssetId);
    }
    return unknown;
  },
});

export type AddResult =
  | { kind: "added"; id: Id<"screenshots"> }
  | { kind: "exists"; id: Id<"screenshots"> }
  | { kind: "removed" }
  | { kind: "capped"; resetsAt: number };

// The one way a screenshot comes into Shots, from the app or from /upload: skips one already here or removed by
// the person, counts it against their allowance, and queues it to be read. Every refusal deletes the upload.
export async function addScreenshot(
  ctx: MutationCtx,
  userId: Id<"users">,
  { deviceAssetId, storageId, takenAt }: { deviceAssetId: string; storageId: Id<"_storage">; takenAt: number },
): Promise<AddResult> {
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
  // Removed by the person: drop the upload and create nothing.
  if (await wasRemoved(ctx, userId, deviceAssetId)) {
    await discardUpload(ctx, storageId);
    return { kind: "removed" };
  }
  // Over the free allowance (see lib/importPlan.ts): nothing is imported.
  const user = await ctx.db.get(userId);
  if (!importsUnlimited(user?.plan === "paid" ? "paid" : "free")) {
    const { allowed, resetsAt, counter } = countImport(user ?? {}, Date.now());
    await ctx.db.patch(userId, counter);
    if (!allowed) {
      await discardUpload(ctx, storageId);
      return { kind: "capped", resetsAt };
    }
  }
  const id = await ctx.db.insert("screenshots", {
    userId,
    deviceAssetId,
    storageId,
    takenAt,
    status: "uploaded",
  });
  await ctx.scheduler.runAfter(0, internal.extract.kick, {});
  return { kind: "added", id };
}

// Returns the screenshot's id, or null when it was not imported (removed by the person, or over the allowance).
export const create = mutation({
  args: {
    deviceAssetId: v.string(),
    storageId: v.id("_storage"),
    takenAt: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const result = await addScreenshot(ctx, userId, args);
    return result.kind === "added" || result.kind === "exists" ? result.id : null;
  },
});
