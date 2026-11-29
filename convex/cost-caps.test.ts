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

describe("retry answers", () => {
  test("a retry over the day's allowance says it is limited and when it starts again", async () => {
    vi.stubEnv("SHOTS_DAILY_RETRIES", "2");
    const { t, me, failed } = await setup();
    const [a, b, c, d] = [await failed(), await failed(), await failed(), await failed()];
    const before = Date.now();
    const all = await me.mutation(api.extract.retryAllFailed, {});
    expect(all).toMatchObject({ queued: 2, limited: true });
    expect(all.resetsAt).toBeGreaterThanOrEqual(before + 24 * 60 * 60 * 1000 - 1000);
    // Tapping again changes nothing and says so.
    const left = await t.run(async (ctx) => (await Promise.all([a, b, c, d].map(async (id) => ({ id, s: (await ctx.db.get(id))!.status })))).find((r) => r.s === "failed")!.id);
    expect(await me.mutation(api.extract.retry, { screenshotId: left })).toMatchObject({ queued: 0, limited: true });
    expect(await me.mutation(api.extract.retryAllFailed, {})).toMatchObject({ queued: 0, limited: true });
  });

  test("within the allowance nothing is limited", async () => {
    const { me, failed } = await setup();
    const a = await failed();
    expect(await me.mutation(api.extract.retry, { screenshotId: a })).toEqual({ queued: 1, limited: false, resetsAt: null });
    expect(await me.mutation(api.extract.retryAllFailed, {})).toEqual({ queued: 0, limited: false, resetsAt: null });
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

  test("SHOTS_GLOBAL_DAILY_ALBUM_SORTS caps sorts across everyone, with its own message", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_ALBUM_SORTS", "2");
    // Every account here is under a day old; give newcomers the whole cap so this tests the global one (newcomers.test.ts).
    vi.stubEnv("SHOTS_NEWCOMER_PERCENT", "100");
    const { t, me } = await setup();
    const other = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
    const them = t.withIdentity({ subject: `${other}|s` });
    const albumId = await me.mutation(api.albums.create, { name: "Concert tickets", description: "" });
    await them.mutation(api.albums.create, { name: "Recipes", description: "" });
    await expect(me.mutation(api.albums.resort, { albumId })).rejects.toThrow(/sorting is paused/);
    await expect(them.mutation(api.albums.create, { name: "Trips", description: "" })).rejects.toThrow(/sorting is paused/);
    expect(await t.run((ctx) => ctx.db.query("albums").collect())).toHaveLength(2);
  });
});
