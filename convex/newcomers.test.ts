/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { isNewAccount, newcomerCap } from "./lib/newcomers";
import schema from "./schema";

// docs/SECURITY.md M2: accounts in their first day share one pool per paid thing, so a script making new
// anonymous accounts can't use up the global daily caps for people who joined earlier.
vi.mock("./lib/albumModel", async (original) => ({ ...(await original<typeof import("./lib/albumModel")>()), matchAlbum: vi.fn(async () => []) }));
vi.mock("./lib/memoryClient", () => ({ addMemory: vi.fn(), searchMemory: vi.fn(async () => []), removeDocuments: vi.fn(), removeNamespace: vi.fn() }));
const modules = import.meta.glob("./**/*.ts");
const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 10, 28, 17, 0);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  // The tests below are written for half; the default (30) has its own test.
  vi.stubEnv("SHOTS_NEWCOMER_PERCENT", "50");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

// A user made `ageMs` ago, and a client signed in as them. convex-test keeps _creationTime increasing, so a test
// makes its older users first.
async function user(t: ReturnType<typeof convexTest>, ageMs: number) {
  vi.setSystemTime(T0 - ageMs);
  const id = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
  vi.setSystemTime(T0);
  return { id, as: t.withIdentity({ subject: `${id}|s` }) };
}

async function addOne(t: ReturnType<typeof convexTest>, as: ReturnType<ReturnType<typeof convexTest>["withIdentity"]>) {
  const storageId = await t.run((ctx) => ctx.storage.store(new Blob(["x"], { type: "image/png" })));
  return as.mutation(api.screenshots.add, { deviceAssetId: crypto.randomUUID(), storageId, takenAt: 1 });
}

describe("the newcomers' pool", () => {
  test("helpers: under 24 hours is new; the pool is SHOTS_NEWCOMER_PERCENT of the cap, default half, at most all", () => {
    expect(isNewAccount({ _creationTime: T0 - DAY + 1 }, T0)).toBe(true);
    expect(isNewAccount({ _creationTime: T0 - DAY }, T0)).toBe(false);
    expect(isNewAccount(null, T0)).toBe(false);
    expect(isNewAccount({ _creationTime: T0, plan: "paid" }, T0)).toBe(false);
    vi.stubEnv("SHOTS_NEWCOMER_PERCENT", "");
    expect(newcomerCap(1000)).toBe(300);
    vi.stubEnv("SHOTS_NEWCOMER_PERCENT", "50");
    expect(newcomerCap(1000)).toBe(500);
    vi.stubEnv("SHOTS_NEWCOMER_PERCENT", "10");
    expect(newcomerCap(1000)).toBe(100);
    vi.stubEnv("SHOTS_NEWCOMER_PERCENT", "500");
    expect(newcomerCap(1000)).toBe(1000);
  });

  test("imports: many new accounts stop at the pool, someone who joined before today still gets in", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "10"); // pool of 5
    const t = convexTest(schema, modules);
    const friend = await user(t, 2 * DAY);
    let added = 0;
    for (let i = 0; i < 4; i++) {
      const bot = await user(t, 0);
      for (let j = 0; j < 3; j++) if ((await addOne(t, bot.as)).kind === "added") added++;
    }
    expect(added).toBe(5);
    const late = await user(t, 0);
    const refused = await addOne(t, late.as);
    // The reads pool runs per UTC day, like the global read cap.
    const resetsAt = Date.UTC(2026, 10, 29);
    expect(refused).toEqual({ kind: "capped", resetsAt });
    // The refusal didn't spend the new person's own allowance, and the upload was deleted.
    expect((await t.run((ctx) => ctx.db.get(late.id)))?.importCount ?? 0).toBe(0);
    expect(await t.run((ctx) => ctx.db.system.query("_storage").collect())).toHaveLength(5);
    // The import screen says so before they choose anything.
    expect(await late.as.query(api.sync.importInfo, {})).toMatchObject({ remaining: 0, resetsAt });

    expect((await addOne(t, friend.as)).kind).toBe("added");
    expect((await friend.as.query(api.sync.importInfo, {})).remaining).toBeGreaterThan(0);
  });

  test("a new account over its own allowance doesn't use up the pool", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "10");
    vi.stubEnv("SHOTS_FIRST_IMPORT_CAP", "1");
    const t = convexTest(schema, modules);
    const bot = await user(t, 0);
    for (let j = 0; j < 4; j++) await addOne(t, bot.as);
    const pool = await t.run((ctx) => ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", "imports:new:2026-11-28")).unique());
    expect(pool?.count).toBe(1);
  });

  test("questions: new accounts share half of SHOTS_GLOBAL_DAILY_QUESTIONS; older accounts get the rest", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_QUESTIONS", "4");
    const t = convexTest(schema, modules);
    const friend = await user(t, 3 * DAY);
    const allow = (id: Id<"users">) => t.mutation(internal.askData.allowQuestion, { userId: id });
    const bots = [await user(t, 0), await user(t, 0), await user(t, 0)];
    expect([await allow(bots[0].id), await allow(bots[1].id), await allow(bots[2].id)]).toEqual([true, true, false]);
    expect(await allow(friend.id)).toBe(true);
    expect(await allow(friend.id)).toBe(true);
    expect(await allow(friend.id)).toBe(false); // the global 4 is used up
  });

  test("album sorts: a new account past the pool gets the paused message; an older account can still sort", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_ALBUM_SORTS", "2"); // pool of 1
    const t = convexTest(schema, modules);
    const friend = await user(t, 2 * DAY);
    const a = await user(t, 0);
    const b = await user(t, 0);
    await a.as.mutation(api.albums.create, { name: "Concert tickets", description: "" });
    await expect(b.as.mutation(api.albums.create, { name: "Recipes", description: "" })).rejects.toThrow(/sorting is paused/);
    await friend.as.mutation(api.albums.create, { name: "Recipes", description: "" });
    expect(await t.run((ctx) => ctx.db.query("albums").collect())).toHaveLength(2);
  });
});

describe("retries by new accounts", () => {
  test("draw from the newcomers' pool, so failing uploads can't be retried past it", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "4"); // pool of 2
    const t = convexTest(schema, modules);
    const bot = await user(t, 0);
    const failed = () =>
      t.run(async (ctx) =>
        ctx.db.insert("screenshots", { userId: bot.id, deviceAssetId: crypto.randomUUID(), storageId: await ctx.storage.store(new Blob(["x"])), takenAt: 1, status: "failed" }),
      );
    const ids = [await failed(), await failed(), await failed()];
    expect(await bot.as.mutation(api.extract.retryAllFailed, {})).toMatchObject({ queued: 2, limited: true });
    const left = await t.run(async (ctx) => (await Promise.all(ids.map((id) => ctx.db.get(id)))).find((r) => r?.status === "failed")!._id);
    expect(await bot.as.mutation(api.extract.retry, { screenshotId: left })).toMatchObject({ queued: 0, limited: true });
  });
});

describe("pools turn over with the global caps (review finding 1)", () => {
  test("reads: the pool is per UTC day, so spending it before and after one reset never passes the day's half", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "10"); // pool of 5
    vi.setSystemTime(Date.UTC(2026, 10, 28, 23, 30));
    const t = convexTest(schema, modules);
    const as = t.withIdentity({ subject: `${await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }))}|s` });
    let before = 0;
    for (let j = 0; j < 8; j++) if ((await addOne(t, as)).kind === "added") before++;
    expect(before).toBe(5);
    // Just after UTC midnight a new day starts for the pool and for dailyReads together.
    vi.setSystemTime(Date.UTC(2026, 10, 29, 0, 5));
    const fresh = t.withIdentity({ subject: `${await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }))}|s` });
    let after = 0;
    for (let j = 0; j < 8; j++) if ((await addOne(t, fresh)).kind === "added") after++;
    expect(after).toBe(5);
  });

  test("questions: the pool's key names the ask:all window it belongs to", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_QUESTIONS", "4"); // pool of 2
    const t = convexTest(schema, modules);
    const bot = await user(t, 0);
    const allow = () => t.mutation(internal.askData.allowQuestion, { userId: bot.id });
    expect([await allow(), await allow(), await allow()]).toEqual([true, true, false]);
    const keys = await t.run(async (ctx) => (await ctx.db.query("rateLimits").collect()).map((r) => r.key));
    const all = await t.run((ctx) => ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", "ask:all")).unique());
    expect(keys).toContain(`ask:new:${all!.windowStart}`);
  });

  test("an automatic re-read of a newcomer's failing upload counts, and with the pool used up it is marked failed", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "4"); // pool of 2
    const t = convexTest(schema, modules);
    const bot = await user(t, 0);
    expect((await addOne(t, bot.as)).kind).toBe("added");
    const row = await t.run(async (ctx) => (await ctx.db.query("screenshots").first())!);
    const failOnce = async () => {
      await t.run((ctx) => ctx.db.patch(row._id, { status: "processing" }));
      await t.mutation(internal.extract.fail, { screenshotId: row._id, error: "bad image" });
      return (await t.run((ctx) => ctx.db.get(row._id)))!.status;
    };
    expect(await failOnce()).toBe("uploaded"); // second read: the pool's 2nd
    expect(await failOnce()).toBe("failed"); // a third would pass the pool
  });
});
