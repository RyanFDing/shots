/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { TOO_MANY_QUESTIONS } from "./askData";
import { MAX_PARALLEL } from "./extract";
import { DAY_MS, countImport, envCount, globalDailyCap, importAllowance, importCaps, nextUtcMidnight, utcDay } from "./lib/importPlan";
import schema from "./schema";

// Gaps in the cost-cap tests: env parsing, day boundaries, the global cap across people, retries, messages.
vi.mock("./lib/memoryClient", () => ({ addMemory: vi.fn(), searchMemory: vi.fn(async () => []), removeDocuments: vi.fn(), removeNamespace: vi.fn() }));
const model = vi.fn();
vi.mock("./lib/llm", () => ({ askModel: (...a: unknown[]) => model(...a), todosFromText: vi.fn() }));

const modules = import.meta.glob("./**/*.ts");
// 2026-11-28 17:00 UTC.
const T0 = Date.UTC(2026, 10, 28, 17, 0);
const MIDNIGHT = nextUtcMidnight(T0);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  vi.stubEnv("SUPERMEMORY_API_KEY", "");
  // Accounts in their first day share a smaller pool (lib/newcomers.ts, S1's lane); at 100% only the global caps bind here.
  vi.stubEnv("SHOTS_NEWCOMER_PERCENT", "100");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  model.mockReset();
  model.mockResolvedValue({ answer: "Nov 20.", found: false, sourceIds: [] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function setup() {
  const t = convexTest(schema, modules);
  const newUser = async () => {
    const id = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true, plan: "free" }));
    return { id, me: t.withIdentity({ subject: `${id}|s` }) };
  };
  const addRows = (userId: Awaited<ReturnType<typeof newUser>>["id"], n: number, tag = "a") =>
    t.run(async (ctx) => {
      for (let i = 0; i < n; i++)
        await ctx.db.insert("screenshots", { userId, deviceAssetId: `${tag}${i}`, storageId: await ctx.storage.store(new Blob(["x"])), takenAt: i, status: "uploaded" });
    });
  const count = (status: string) => t.run(async (ctx) => (await ctx.db.query("screenshots").collect()).filter((r) => r.status === status).length);
  const reads = () => t.run(async (ctx) => (await ctx.db.query("dailyReads").collect()).map((r) => [r.day, r.count]));
  return { t, newUser, addRows, count, reads };
}

describe("env parsing never turns a cap into unlimited or NaN", () => {
  test.each([
    [undefined, 7],
    ["", 7],
    ["   ", 7],
    ["abc", 7],
    ["NaN", 7],
    ["Infinity", 7],
    ["-Infinity", 7],
    ["-1", 7],
    ["-0.5", 7],
    ["0", 0],
    ["5", 5],
    [" 5 ", 5],
    ["5.9", 5],
    ["1e2", 100],
  ])("envCount(%j) is %j", (raw, want) => {
    expect(envCount(raw, 7)).toBe(want);
  });

  test("every cap falls back to its default for bad values, and a 0 really is zero", () => {
    for (const bad of ["", "NaN", "-5", "lots", "Infinity"]) {
      vi.stubEnv("SHOTS_FIRST_IMPORT_CAP", bad);
      vi.stubEnv("SHOTS_DAILY_CAP", bad);
      vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", bad);
      expect(importCaps()).toEqual({ first: 150, daily: 20 });
      expect(globalDailyCap()).toBe(1000);
    }
    vi.stubEnv("SHOTS_FIRST_IMPORT_CAP", "0");
    vi.stubEnv("SHOTS_DAILY_CAP", "0");
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "0");
    expect(importCaps()).toEqual({ first: 0, daily: 0 });
    expect(globalDailyCap()).toBe(0);
    expect(countImport({}, T0).allowed).toBe(false);
    expect(importAllowance({}, T0).remaining).toBe(0);
  });

  test("a non-numeric SHOTS_GLOBAL_DAILY_CAP still stops reading at the default 1000", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "NaN");
    const { t, newUser, addRows, count } = await setup();
    const u = await newUser();
    await addRows(u.id, 3);
    await t.run((ctx) => ctx.db.insert("dailyReads", { day: utcDay(T0), count: 999 }));
    await t.mutation(internal.extract.kick, {});
    expect(await count("processing")).toBe(1);
    expect((await u.me.query(api.sync.importInfo, {})).globalPaused).toBe(true);
  });

  test("a non-numeric or negative question cap keeps the default instead of unlimited-ing or refusing everyone", async () => {
    vi.stubEnv("SHOTS_DAILY_QUESTIONS", "-1");
    vi.stubEnv("SHOTS_GLOBAL_DAILY_QUESTIONS", "NaN");
    const { newUser } = await setup();
    const u = await newUser();
    expect((await u.me.action(api.ask.ask, { question: "hi" })).answer).not.toBe(TOO_MANY_QUESTIONS);
  });

  // Was a bug (lane S2), fixed in convex/rateLimit.ts: rateLimit.ts:14-17 lets the first hit of a window through without comparing it to the limit, so a cap of 0 lets 1 through.
  test("SHOTS_DAILY_QUESTIONS=0 refuses every question with no model call", async () => {
    vi.stubEnv("SHOTS_DAILY_QUESTIONS", "0");
    const { newUser } = await setup();
    const u = await newUser();
    expect((await u.me.action(api.ask.ask, { question: "hi" })).answer).toBe(TOO_MANY_QUESTIONS);
    expect(model).not.toHaveBeenCalled();
  });

  // Was a bug (lane S2), fixed in convex/rateLimit.ts: same cause (rateLimit.ts:14-17): SHOTS_GLOBAL_DAILY_QUESTIONS=0 still answers the first question of each 24 hours.
  test("SHOTS_GLOBAL_DAILY_QUESTIONS=0 refuses every question with no model call", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_QUESTIONS", "0");
    const { newUser } = await setup();
    const u = await newUser();
    expect((await u.me.action(api.ask.ask, { question: "hi" })).answer).toBe(TOO_MANY_QUESTIONS);
    expect(model).not.toHaveBeenCalled();
  });

  // Was a bug (lane S2), fixed in convex/rateLimit.ts: same cause (rateLimit.ts:14-17): SHOTS_DAILY_RETRIES=0 still lets the first retry of a day through.
  test("SHOTS_DAILY_RETRIES=0 sends nothing back for reading", async () => {
    vi.stubEnv("SHOTS_DAILY_RETRIES", "0");
    const { t, newUser } = await setup();
    const u = await newUser();
    const id = await t.run(async (ctx) =>
      ctx.db.insert("screenshots", { userId: u.id, deviceAssetId: "f", storageId: await ctx.storage.store(new Blob(["x"])), takenAt: 1, status: "failed" }),
    );
    expect(await u.me.mutation(api.extract.retry, { screenshotId: id })).toMatchObject({ queued: 0, limited: true });
  });
});

describe("the global cap's day boundary", () => {
  test("a read at 23:59:59.999 UTC counts toward that day, one at 00:00:00.000 toward the next, and the message says midnight", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "1");
    const { t, newUser, addRows, count, reads } = await setup();
    const u = await newUser();
    await addRows(u.id, 3);
    // The test clock can run a few ms while a function does, so the read starts a second before the edge.
    vi.setSystemTime(MIDNIGHT - 1000);
    await t.mutation(internal.extract.kick, {});
    expect(await count("processing")).toBe(1);
    // The last millisecond of the day: still paused, and the message names the next midnight.
    vi.setSystemTime(MIDNIGHT - 1);
    expect(await t.query(api.sync.globalStatus, {})).toEqual({ paused: true, resetsAt: MIDNIGHT });
    // The restart is booked for just after the instant the message names.
    const resume = await t.run(async (ctx) => (await ctx.db.system.query("_scheduled_functions").collect()).filter((f) => f.name.includes("kick") && f.scheduledTime >= MIDNIGHT && f.scheduledTime <= MIDNIGHT + 5000));
    expect(resume).toHaveLength(1);
    expect(resume[0].scheduledTime).toBeGreaterThanOrEqual(MIDNIGHT);
    expect(resume[0].scheduledTime).toBeLessThanOrEqual(MIDNIGHT + 2000);

    // Exactly at midnight: the new day, a fresh allowance, no longer paused.
    vi.setSystemTime(MIDNIGHT);
    expect(await t.query(api.sync.globalStatus, {})).toEqual({ paused: false, resetsAt: null });
    expect((await u.me.query(api.sync.importInfo, {})).globalPaused).toBe(false);
    await t.mutation(internal.extract.kick, {});
    expect(await count("processing")).toBe(2);
    expect(await reads()).toEqual([
      [utcDay(MIDNIGHT - 1000), 1],
      [utcDay(MIDNIGHT), 1],
    ]);
  });

  test("cap 0 starts nothing, says paused and when it resumes, and books one restart", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "0");
    const { t, newUser, addRows, count } = await setup();
    const u = await newUser();
    await addRows(u.id, 2);
    await t.mutation(internal.extract.kick, {});
    await t.mutation(internal.extract.kick, {});
    expect(await count("processing")).toBe(0);
    expect(await t.query(api.sync.globalStatus, {})).toEqual({ paused: true, resetsAt: MIDNIGHT });
    expect((await u.me.query(api.sync.importInfo, {})).globalPaused).toBe(true);
    const resume = await t.run(async (ctx) => (await ctx.db.system.query("_scheduled_functions").collect()).filter((f) => f.name.includes("kick") && f.scheduledTime >= MIDNIGHT));
    expect(resume).toHaveLength(1);
  });

  test("lowering the cap below today's count starts nothing and does not go negative", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "3");
    const { t, newUser, addRows, count } = await setup();
    const u = await newUser();
    await addRows(u.id, 2);
    await t.run((ctx) => ctx.db.insert("dailyReads", { day: utcDay(T0), count: 5 }));
    await t.mutation(internal.extract.kick, {});
    expect(await count("processing")).toBe(0);
    expect((await t.query(api.sync.globalStatus, {})).paused).toBe(true);
  });
});

describe("the global cap across people", () => {
  test("once reached, no user's screenshots start, and every user is told it is paused", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "3");
    const { t, newUser, addRows, count } = await setup();
    const a = await newUser();
    const b = await newUser();
    const c = await newUser();
    await addRows(a.id, 2, "a");
    await addRows(b.id, 2, "b");
    await t.mutation(internal.extract.kick, {});
    expect(await count("processing")).toBe(3);
    // A brand-new person arriving after the cap is hit gets nothing started either.
    await addRows(c.id, 2, "c");
    await t.mutation(internal.extract.kick, {});
    expect(await count("processing")).toBe(3);
    const mine = await t.run(async (ctx) => (await ctx.db.query("screenshots").withIndex("by_status", (q) => q.eq("status", "uploaded")).collect()).map((r) => r.userId));
    expect(mine).toContain(c.id);
    for (const u of [a, b, c]) expect((await u.me.query(api.sync.importInfo, {})).globalPaused).toBe(true);
  });

  test("many waiting rows in one kick never overshoot the cap or MAX_PARALLEL", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "4");
    const { t, newUser, addRows, count, reads } = await setup();
    const u = await newUser();
    await addRows(u.id, 40);
    await t.mutation(internal.extract.kick, {});
    expect(await count("processing")).toBe(4);
    expect(await reads()).toEqual([[utcDay(T0), 4]]);

    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "1000");
    const big = await setup();
    const v = await big.newUser();
    await big.addRows(v.id, MAX_PARALLEL * 3);
    await big.t.mutation(internal.extract.kick, {});
    expect(await big.count("processing")).toBe(MAX_PARALLEL);
    expect(await big.reads()).toEqual([[utcDay(T0), MAX_PARALLEL]]);
  });

  test("two kicks in the same transaction window cannot both spend the last read", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "1");
    const { t, newUser, addRows, count } = await setup();
    const u = await newUser();
    await addRows(u.id, 5);
    await Promise.all([t.mutation(internal.extract.kick, {}), t.mutation(internal.extract.kick, {}), t.mutation(internal.extract.kick, {})]);
    expect(await count("processing")).toBe(1);
  });
});

describe("failed reads and retries", () => {
  test("a failed read was paid for: it counted when it started, and its automatic retry counts again", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "2");
    const { t, newUser, addRows, count, reads } = await setup();
    const u = await newUser();
    await addRows(u.id, 1);
    await t.mutation(internal.extract.kick, {});
    const [row] = await t.run((ctx) => ctx.db.query("screenshots").collect());
    await t.mutation(internal.extract.fail, { screenshotId: row._id, error: "boom" });
    expect(await count("uploaded")).toBe(1);
    expect(await reads()).toEqual([[utcDay(T0), 1]]);
    vi.setSystemTime(T0 + 60_000);
    await t.mutation(internal.extract.kick, {});
    expect(await count("processing")).toBe(1);
    expect(await reads()).toEqual([[utcDay(T0), 2]]);
    // The cap is now used up, so a second failure's retry waits for tomorrow instead of being read.
    await t.mutation(internal.extract.fail, { screenshotId: row._id, error: "boom" });
    vi.setSystemTime(T0 + 10 * 60_000);
    await t.mutation(internal.extract.kick, {});
    expect(await count("processing")).toBe(0);
    expect(await count("uploaded")).toBe(1);
    expect(await reads()).toEqual([[utcDay(T0), 2]]);
  });

  test("a user's manual retry of a failed screenshot is not read once the global cap is used", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_CAP", "1");
    const { t, newUser, count } = await setup();
    const u = await newUser();
    await t.run((ctx) => ctx.db.insert("dailyReads", { day: utcDay(T0), count: 1 }));
    const id = await t.run(async (ctx) =>
      ctx.db.insert("screenshots", { userId: u.id, deviceAssetId: "f", storageId: await ctx.storage.store(new Blob(["x"])), takenAt: 1, status: "failed" }),
    );
    await u.me.mutation(api.extract.retry, { screenshotId: id });
    await t.mutation(internal.extract.kick, {});
    expect(await count("processing")).toBe(0);
    expect(await count("uploaded")).toBe(1);
  });
});

describe("the per-person window and its message", () => {
  test("the allowance resets exactly resetsAt: one millisecond before is still capped, at resetsAt it is open", () => {
    const caps = { first: 2, daily: 1 };
    let c = countImport({}, T0, caps).counter;
    c = countImport(c, T0 + 1, caps).counter;
    const capped = countImport(c, T0 + DAY_MS - 1, caps);
    expect(capped.allowed).toBe(false);
    expect(capped.resetsAt).toBe(T0 + DAY_MS);
    expect(importAllowance(c, T0 + DAY_MS - 1, caps)).toEqual({ remaining: 0, resetsAt: T0 + DAY_MS });
    expect(importAllowance(c, T0 + DAY_MS, caps)).toEqual({ remaining: 1, resetsAt: null });
    expect(countImport(c, T0 + DAY_MS, caps).allowed).toBe(true);
  });

  test("a refused import never extends the window or spends the count", () => {
    const caps = { first: 1, daily: 1 };
    let c = countImport({}, T0, caps).counter;
    for (let i = 1; i <= 20; i++) c = countImport(c, T0 + i * 60_000, caps).counter;
    expect(c).toMatchObject({ importWindowStart: T0, importCount: 1, firstImportAt: T0 });
  });

  test("a first-day allowance of 0 is zero, not unlimited, and later days use the daily cap", () => {
    const caps = { first: 0, daily: 2 };
    expect(countImport({}, T0, caps).allowed).toBe(false);
    const c = countImport({}, T0, caps).counter;
    // The refusal started the first window at T0; two days on the daily allowance applies.
    expect(importAllowance(c, T0 + 2 * DAY_MS, caps).remaining).toBe(2);
  });

  test("a screenshot over the person's allowance is told when more can come in, the same instant importInfo says", async () => {
    vi.stubEnv("SHOTS_FIRST_IMPORT_CAP", "1");
    const { t, newUser } = await setup();
    const u = await newUser();
    const add = async (id: string) => u.me.mutation(api.screenshots.add, { deviceAssetId: id, storageId: await t.run((ctx) => ctx.storage.store(new Blob(["x"]))), takenAt: 1 });
    expect(await add("a")).toMatchObject({ kind: "added" });
    const capped = await add("b");
    expect(capped.kind).toBe("capped");
    const info = await u.me.query(api.sync.importInfo, {});
    expect(info.remaining).toBe(0);
    expect(info).toMatchObject({ resetsAt: (capped as { resetsAt: number }).resetsAt });
    // A capped upload is not kept: only the first screenshot's file is in storage.
    expect(await t.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length)).toBe(1);
  });

  test("delete-everything keeps the import counters, so the first allowance cannot be used twice", async () => {
    vi.stubEnv("SHOTS_FIRST_IMPORT_CAP", "2");
    vi.stubEnv("SHOTS_DAILY_CAP", "1");
    const { t, newUser } = await setup();
    const u = await newUser();
    const create = async (id: string) => u.me.mutation(api.screenshots.create, { deviceAssetId: id, storageId: await t.run((ctx) => ctx.storage.store(new Blob(["x"]))), takenAt: 1 });
    expect(await create("a")).not.toBeNull();
    expect(await create("b")).not.toBeNull();
    await u.me.mutation(api.shots.removeAll, {});
    expect(await create("c")).toBeNull();
    expect(await u.me.query(api.sync.importInfo, {})).toMatchObject({ remaining: 0 });
  });
});

describe("question caps: window edges", () => {
  test("a person's question allowance returns 24 hours after the first question, not before", async () => {
    vi.stubEnv("SHOTS_DAILY_QUESTIONS", "1");
    const { newUser } = await setup();
    const u = await newUser();
    expect((await u.me.action(api.ask.ask, { question: "one" })).answer).not.toBe(TOO_MANY_QUESTIONS);
    vi.setSystemTime(T0 + DAY_MS - 1000);
    expect((await u.me.action(api.ask.ask, { question: "two" })).answer).toBe(TOO_MANY_QUESTIONS);
    vi.setSystemTime(T0 + DAY_MS + 1000);
    expect((await u.me.action(api.ask.ask, { question: "three" })).answer).not.toBe(TOO_MANY_QUESTIONS);
    expect(model).toHaveBeenCalledTimes(2);
  });

  test("the global question cap refuses every person, with the same plain sentence, until its window ends", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_QUESTIONS", "2");
    const { newUser } = await setup();
    const people = [await newUser(), await newUser(), await newUser()];
    const answers = [];
    for (const p of people) answers.push((await p.me.action(api.ask.ask, { question: "hi" })).answer);
    expect(answers.map((a) => a === TOO_MANY_QUESTIONS)).toEqual([false, false, true]);
    expect(TOO_MANY_QUESTIONS).toMatch(/tomorrow/);
    vi.setSystemTime(T0 + DAY_MS + 1000);
    expect((await people[2].me.action(api.ask.ask, { question: "hi" })).answer).not.toBe(TOO_MANY_QUESTIONS);
  });
});
