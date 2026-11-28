/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { DAY_MS, countImport, importAllowance, importCaps, nextUtcMidnight, utcDay } from "./lib/importPlan";
import schema from "./schema";

vi.mock("./lib/memoryClient", () => ({ addMemory: vi.fn(), searchMemory: vi.fn(), removeDocuments: vi.fn(), removeNamespace: vi.fn() }));

const modules = import.meta.glob("./**/*.ts");
const HOUR = 3600 * 1000;
// 2026-11-28 17:00 UTC.
const T0 = Date.UTC(2026, 10, 28, 17, 0);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Imports `n` at `now` and returns the counter after, and how many were allowed.
function importMany(counter: Parameters<typeof countImport>[0], n: number, now: number) {
  let allowed = 0;
  for (let i = 0; i < n; i++) {
    const next = countImport(counter, now);
    if (next.allowed) allowed++;
    counter = next.counter;
  }
  return { counter, allowed };
}

describe("the per-person allowance", () => {
  test("150 in the first 24 hours after the first import, then 20 a day", () => {
    const first = importMany({}, 200, T0);
    expect(first.allowed).toBe(150);
    expect(first.counter).toMatchObject({ firstImportAt: T0, importWindowStart: T0, importCount: 150 });
    // Still the first day, an hour before it ends: nothing more.
    expect(countImport(first.counter, T0 + 23 * HOUR)).toMatchObject({ allowed: false, resetsAt: T0 + DAY_MS });

    const second = importMany(first.counter, 50, T0 + DAY_MS);
    expect(second.allowed).toBe(20);
    const third = importMany(second.counter, 50, T0 + 2 * DAY_MS);
    expect(third.allowed).toBe(20);
  });

  test("a new day's window starts at the first import after the last one ended, and resets 24 hours later", () => {
    const first = importMany({}, 150, T0);
    // Back 30 hours after the first import: the window runs from then.
    const later = T0 + 30 * HOUR;
    const r = countImport(first.counter, later);
    expect(r).toMatchObject({ allowed: true, resetsAt: later + DAY_MS });
    const used = importMany(r.counter, 19, later + HOUR).counter;
    expect(countImport(used, later + 23 * HOUR).allowed).toBe(false);
    expect(countImport(used, later + DAY_MS).allowed).toBe(true);
  });

  test("what the app is told: remaining and when it resets", () => {
    expect(importAllowance({}, T0)).toEqual({ remaining: 150, resetsAt: null });
    const some = importMany({}, 10, T0).counter;
    expect(importAllowance(some, T0 + HOUR)).toEqual({ remaining: 140, resetsAt: T0 + DAY_MS });
    const all = importMany({}, 150, T0).counter;
    expect(importAllowance(all, T0 + HOUR)).toEqual({ remaining: 0, resetsAt: T0 + DAY_MS });
    // The first day is over and no new window has started: a full day's 20.
    expect(importAllowance(all, T0 + DAY_MS)).toEqual({ remaining: 20, resetsAt: null });
  });

  test("someone counted before firstImportAt existed keeps their current window as their first", () => {
    const legacy = { importWindowStart: T0, importCount: 100 };
    expect(importAllowance(legacy, T0 + HOUR).remaining).toBe(50);
    expect(countImport(legacy, T0 + DAY_MS).counter).toMatchObject({ firstImportAt: T0, importCount: 1 });
    expect(importAllowance(countImport(legacy, T0 + DAY_MS).counter, T0 + DAY_MS).remaining).toBe(19);
  });

  test("the caps come from SHOTS_FIRST_IMPORT_CAP and SHOTS_DAILY_CAP; a value that is not a number is ignored", () => {
    expect(importCaps()).toEqual({ first: 150, daily: 20 });
    vi.stubEnv("SHOTS_FIRST_IMPORT_CAP", "5");
    vi.stubEnv("SHOTS_DAILY_CAP", "2");
    expect(importCaps()).toEqual({ first: 5, daily: 2 });
    expect(importMany({}, 10, T0).allowed).toBe(5);
    vi.stubEnv("SHOTS_FIRST_IMPORT_CAP", "lots");
    vi.stubEnv("SHOTS_DAILY_CAP", "");
    expect(importCaps()).toEqual({ first: 150, daily: 20 });
  });
});

async function setup(user: Record<string, unknown> = {}) {
  const t = convexTest(schema, modules);
  const userId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true, plan: "free", ...user }));
  const me = t.withIdentity({ subject: `${userId}|s` });
  const create = async (deviceAssetId: string) =>
    me.mutation(api.screenshots.create, { deviceAssetId, storageId: await t.run((ctx) => ctx.storage.store(new Blob(["x"]))), takenAt: 1 });
  return { t, userId, me, create };
}

describe("screenshots.create and importInfo", () => {
  test("a new person is told the full first allowance and nothing about a reset", async () => {
    const { me } = await setup();
    expect(await me.query(api.sync.importInfo, {})).toEqual({ plan: "free", limit: 50, remaining: 150, resetsAt: null, globalPaused: false });
  });

  test("over the allowance nothing is imported, and importInfo says when more can come in", async () => {
    vi.stubEnv("SHOTS_FIRST_IMPORT_CAP", "2");
    vi.stubEnv("SHOTS_DAILY_CAP", "1");
    const { t, userId, me, create } = await setup();
    expect(await create("a")).not.toBeNull();
    vi.setSystemTime(T0 + HOUR);
    expect(await create("b")).not.toBeNull();
    expect(await create("c")).toBeNull();
    // The test clock can move a millisecond while a function runs, so the window is read back from the row.
    const windowStart = async () => (await t.run((ctx) => ctx.db.get(userId)))!.importWindowStart!;
    const first = await windowStart();
    expect(first - T0).toBeLessThan(10);
    expect(await me.query(api.sync.importInfo, {})).toMatchObject({ remaining: 0, resetsAt: first + DAY_MS });

    vi.setSystemTime(first + DAY_MS);
    expect(await me.query(api.sync.importInfo, {})).toMatchObject({ remaining: 1, resetsAt: null });
    expect(await create("c")).not.toBeNull();
    expect(await create("d")).toBeNull();
    expect(await me.query(api.sync.importInfo, {})).toMatchObject({ remaining: 0, resetsAt: (await windowStart()) + DAY_MS });
  });

  test("add says why nothing came in: capped with when more can, then added", async () => {
    vi.stubEnv("SHOTS_FIRST_IMPORT_CAP", "1");
    const { t, userId, me } = await setup();
    const add = async (deviceAssetId: string) =>
      me.mutation(api.screenshots.add, { deviceAssetId, storageId: await t.run((ctx) => ctx.storage.store(new Blob(["x"]))), takenAt: 1 });
    expect(await add("a")).toMatchObject({ kind: "added" });
    const capped = await add("b");
    const start = (await t.run((ctx) => ctx.db.get(userId)))!.importWindowStart!;
    expect(capped).toEqual({ kind: "capped", resetsAt: start + DAY_MS });
    expect(await add("a")).toMatchObject({ kind: "exists" });
  });

  test("a paid plan and DEV_UNLIMITED_IMPORT=1 have no allowance", async () => {
    const paid = await setup({ plan: "paid" });
    expect(await paid.me.query(api.sync.importInfo, {})).toMatchObject({ remaining: null, resetsAt: null });
    vi.stubEnv("DEV_UNLIMITED_IMPORT", "1");
    vi.stubEnv("SHOTS_FIRST_IMPORT_CAP", "0");
    const free = await setup();
    expect(await free.me.query(api.sync.importInfo, {})).toMatchObject({ remaining: null, resetsAt: null });
    expect(await free.create("a")).not.toBeNull();
  });
});

describe("the global daily cap", () => {
  const reply = { title: "Bill", amount: "", text: "t", summary: "s", category: "money", reason: "r", todos: [], dates: [], importance: 3, reactionKey: "money_01", albums: [] };

  async function waiting(n: number) {
    const s = await setup();
    for (let i = 0; i < n; i++)
      await s.t.run(async (ctx) =>
        ctx.db.insert("screenshots", { userId: s.userId, deviceAssetId: `a${i}`, storageId: await ctx.storage.store(new Blob(["x"])), takenAt: i, status: "uploaded" }),
      );
    const statuses = () => s.t.run(async (ctx) => (await ctx.db.query("screenshots").collect()).map((r) => r.status).sort());
    const days = () => s.t.run(async (ctx) => (await ctx.db.query("dailyReads").collect()).map((r) => [r.day, r.count]));
    return { ...s, statuses, days };
  }

  test("once the day's reads are used, the queue starts nothing new and the rest stay uploaded", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "2");
    const { t, me, statuses, days } = await waiting(5);
    await t.mutation(internal.extract.kick, {});
    await t.mutation(internal.extract.kick, {});
    expect(await statuses()).toEqual(["processing", "processing", "uploaded", "uploaded", "uploaded"]);
    expect(await days()).toEqual([[utcDay(T0), 2]]);
    expect((await me.query(api.sync.importInfo, {})).globalPaused).toBe(true);
    // The restart after midnight is booked once, however often kick runs.
    const resumes = await t.run(async (ctx) =>
      (await ctx.db.system.query("_scheduled_functions").collect()).filter((f) => f.name.includes("kick") && f.scheduledTime >= nextUtcMidnight(T0)),
    );
    expect(resumes).toHaveLength(1);

    vi.setSystemTime(nextUtcMidnight(T0) + 1);
    expect((await me.query(api.sync.importInfo, {})).globalPaused).toBe(false);
  });

  test("globalStatus needs no sign-in, says when reading resumes, and holds nothing about a person", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "1");
    const { t, statuses } = await waiting(2);
    expect(await t.query(api.sync.globalStatus, {})).toEqual({ paused: false, resetsAt: null });
    await t.mutation(internal.extract.kick, {});
    expect(await statuses()).toEqual(["processing", "uploaded"]);
    expect(await t.query(api.sync.globalStatus, {})).toEqual({ paused: true, resetsAt: nextUtcMidnight(T0) });
    vi.setSystemTime(nextUtcMidnight(T0) + 1);
    expect(await t.query(api.sync.globalStatus, {})).toEqual({ paused: false, resetsAt: null });
  });

  test("the waiting screenshots are read over the next UTC days, never more than the cap in a day", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "2");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ output_text: JSON.stringify(reply) }))));
    const { t, statuses, days } = await waiting(5);
    // One day: the restart kick that was booked runs (here by hand), then the reads it started finish.
    const day = async () => {
      await t.mutation(internal.extract.kick, {});
      const started = await t.run(async (ctx) => (await ctx.db.query("screenshots").collect()).filter((r) => r.status === "processing"));
      for (const row of started) await t.action(internal.extract.run, { screenshotId: row._id });
      return started.length;
    };
    expect(await day()).toBe(2);
    expect(await statuses()).toEqual(["ready", "ready", "uploaded", "uploaded", "uploaded"]);
    vi.setSystemTime(nextUtcMidnight(T0) + 1000);
    expect(await day()).toBe(2);
    vi.setSystemTime(nextUtcMidnight(T0) + DAY_MS + 1000);
    expect(await day()).toBe(1);
    expect(await statuses()).toEqual(["ready", "ready", "ready", "ready", "ready"]);
    const day1 = nextUtcMidnight(T0);
    expect(await days()).toEqual([
      [utcDay(T0), 2],
      [utcDay(day1), 2],
      [utcDay(day1 + DAY_MS), 1],
    ]);
  });

  test("the default is 1000 reads a day", async () => {
    const { t, statuses } = await waiting(3);
    await t.run((ctx) => ctx.db.insert("dailyReads", { day: utcDay(T0), count: 999 }));
    await t.mutation(internal.extract.kick, {});
    expect(await statuses()).toEqual(["processing", "uploaded", "uploaded"]);
  });
});
