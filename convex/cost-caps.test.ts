/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

// Retries and album sorts are paid model calls the import cap never sees, so each has its own allowance.
vi.mock("./lib/albumModel", async (original) => ({ ...(await original<typeof import("./lib/albumModel")>()), matchAlbum: vi.fn(async () => []) }));
vi.mock("./lib/memoryClient", () => ({ addMemory: vi.fn(), searchMemory: vi.fn(), removeDocuments: vi.fn(), removeNamespace: vi.fn() }));
const modules = import.meta.glob("./**/*.ts");
afterEach(() => vi.unstubAllEnvs());

async function setup() {
  const t = convexTest(schema, modules);
  const userId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
  const failed = () =>
    t.run(async (ctx) =>
      ctx.db.insert("screenshots", { userId, deviceAssetId: crypto.randomUUID(), storageId: await ctx.storage.store(new Blob(["x"])), takenAt: 1, status: "failed" }),
    );
  return { t, userId, failed, me: t.withIdentity({ subject: `${userId}|s` }) };
}

describe("retry allowance", () => {
  test("a person can send back SHOTS_DAILY_RETRIES failed screenshots a day, one by one or all at once", async () => {
    vi.stubEnv("SHOTS_DAILY_RETRIES", "2");
    const { t, me, failed } = await setup();
    const a = await failed();
    const b = await failed();
    const c = await failed();
    await me.mutation(api.extract.retry, { screenshotId: a });
    await me.mutation(api.extract.retryAllFailed, {});
    const statuses = await t.run(async (ctx) => Promise.all([a, b, c].map(async (id) => (await ctx.db.get(id))!.status)));
    expect(statuses.filter((s) => s === "uploaded")).toHaveLength(2);
    expect(statuses.filter((s) => s === "failed")).toHaveLength(1);
  });
});

describe("album sort allowance", () => {
  test("SHOTS_HOURLY_ALBUM_SORTS sorts an hour, then a plain error and nothing changes", async () => {
    vi.stubEnv("SHOTS_HOURLY_ALBUM_SORTS", "2");
    const { t, me } = await setup();
    const albumId = await me.mutation(api.albums.create, { name: "Concert tickets", description: "" });
    await me.mutation(api.albums.resort, { albumId });
    await expect(me.mutation(api.albums.resort, { albumId })).rejects.toThrow();
    await expect(me.mutation(api.albums.create, { name: "Recipes", description: "" })).rejects.toThrow();
    const albums = await t.run((ctx) => ctx.db.query("albums").collect());
    expect(albums).toHaveLength(1);
  });
});
