/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const DAY = 24 * 60 * 60 * 1000;
const START = Date.UTC(2026, 0, 1);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
  // Most tests cover the full erase; the default (content only) has its own test at the end.
  vi.stubEnv("SHOTS_ANON_ERASE_ACCOUNT", "1");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

// Accounts are all created at START; each test then moves the clock forward.
async function setup() {
  const t = convexTest(schema, modules);
  const make = (fields: Record<string, unknown> = { isAnonymous: true }) =>
    t.run(async (ctx) => {
      const userId = await ctx.db.insert("users", { createdAt: Date.now(), ...fields });
      const sessionId = await ctx.db.insert("authSessions", { userId, expirationTime: Date.now() + 10 * 365 * DAY });
      await ctx.db.insert("authRefreshTokens", { sessionId, expirationTime: Date.now() + DAY });
      await ctx.db.insert("authAccounts", { userId, provider: "anonymous", providerAccountId: String(userId) });
      await ctx.db.insert("screenshots", {
        userId,
        deviceAssetId: "a",
        storageId: await ctx.storage.store(new Blob(["x"])),
        takenAt: 1,
        status: "ready",
      });
      return userId;
    });
  const sweep = async () => {
    await t.mutation(internal.retention.sweep, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);
  };
  const exists = (id: Id<"users">) => t.run(async (ctx) => (await ctx.db.get(id)) !== null);
  const rows = (table: "screenshots" | "authSessions" | "authRefreshTokens" | "authAccounts") =>
    t.run(async (ctx) => (await ctx.db.query(table).collect()).length);
  const files = () => t.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length);
  return { t, make, sweep, exists, rows, files };
}

describe("abandoned anonymous accounts", () => {
  test("untouched for 31 days: the user, screenshots, files and sign-in records are all gone", async () => {
    const { make, sweep, exists, rows, files, t } = await setup();
    const id = await make();
    await t.run((ctx) => ctx.db.insert("questions", { userId: id, question: "q", answer: "a", sourceScreenshotIds: [], createdAt: Date.now() }));
    await t.run((ctx) => ctx.db.insert("todos", { userId: id, text: "x", done: false, createdAt: Date.now() }));
    vi.setSystemTime(START + 31 * DAY);
    await sweep();
    expect(await exists(id)).toBe(false);
    expect(await rows("screenshots")).toBe(0);
    expect(await rows("authSessions")).toBe(0);
    expect(await rows("authRefreshTokens")).toBe(0);
    expect(await rows("authAccounts")).toBe(0);
    expect(await files()).toBe(0);
    expect(await t.run(async (ctx) => (await ctx.db.query("questions").collect()).length + (await ctx.db.query("todos").collect()).length)).toBe(0);
  });

  test("touched 5 days ago (appOpened) is kept, with everything", async () => {
    const { make, sweep, exists, rows, t } = await setup();
    const id = await make();
    await t.run((ctx) => ctx.db.patch(id, { lastOpenedAt: START + 26 * DAY }));
    vi.setSystemTime(START + 31 * DAY);
    await sweep();
    expect(await exists(id)).toBe(true);
    expect(await rows("screenshots")).toBe(1);
  });

  test("a recent question or screenshot also counts as a touch", async () => {
    const { make, sweep, exists, t } = await setup();
    const asked = await make();
    const added = await make();
    vi.setSystemTime(START + 30 * DAY);
    await t.run(async (ctx) => {
      await ctx.db.insert("questions", { userId: asked, question: "q", answer: "a", sourceScreenshotIds: [], createdAt: Date.now() });
      await ctx.db.insert("screenshots", { userId: added, deviceAssetId: "b", storageId: await ctx.storage.store(new Blob(["y"])), takenAt: 1, status: "uploaded" });
    });
    vi.setSystemTime(START + 31 * DAY);
    await sweep();
    expect(await exists(asked)).toBe(true);
    expect(await exists(added)).toBe(true);
  });

  test("a paid account and a non-anonymous account are kept", async () => {
    const { make, sweep, exists, rows } = await setup();
    const paid = await make({ isAnonymous: true, plan: "paid" });
    const real = await make({ isAnonymous: false, email: "a@b.c" });
    const upgraded = await make({ isAnonymous: true, email: "a@b.c" });
    vi.setSystemTime(START + 400 * DAY);
    await sweep();
    expect(await exists(paid)).toBe(true);
    expect(await exists(real)).toBe(true);
    expect(await exists(upgraded)).toBe(true);
    expect(await rows("screenshots")).toBe(3);
  });

  test("SHOTS_ANON_RETENTION_DAYS changes the period; 0 or junk means 30", async () => {
    const { make, sweep, exists } = await setup();
    vi.stubEnv("SHOTS_ANON_RETENTION_DAYS", "7");
    const a = await make();
    vi.setSystemTime(START + 8 * DAY);
    await sweep();
    expect(await exists(a)).toBe(false);

    vi.setSystemTime(START + 8 * DAY);
    const b = await make();
    for (const bad of ["0", "abc", "", "-3"]) {
      vi.stubEnv("SHOTS_ANON_RETENTION_DAYS", bad);
      vi.setSystemTime(START + 8 * DAY + 29 * DAY);
      await sweep();
      expect(await exists(b)).toBe(true);
    }
    vi.setSystemTime(START + 8 * DAY + 31 * DAY);
    await sweep();
    expect(await exists(b)).toBe(false);
  });

  test("the sweep deletes nothing itself: each account's delete starts in its own transaction, and checks again", async () => {
    const { make, exists, rows, t } = await setup();
    const left = await make();
    const back = await make();
    vi.setSystemTime(START + 31 * DAY);
    await t.mutation(internal.retention.sweep, {});
    // Nothing deleted inside the sweep's own transaction (Convex's per-mutation limits).
    expect(await rows("screenshots")).toBe(2);
    // One person comes back before their delete starts.
    await t.run((ctx) => ctx.db.patch(back, { lastOpenedAt: Date.now() }));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await exists(left)).toBe(false);
    expect(await exists(back)).toBe(true);
    expect(await rows("screenshots")).toBe(1);
  });

  test("more users than one batch: the sweep reschedules itself until all are done", async () => {
    const { make, sweep, rows } = await setup();
    for (let i = 0; i < 55; i++) await make();
    vi.setSystemTime(START + 31 * DAY);
    await sweep();
    expect(await rows("screenshots")).toBe(0);
    expect(await rows("authAccounts")).toBe(0);
  });

  test("by default only the screenshots and readings go: the account and its session stay, marked as cleared, once", async () => {
    vi.stubEnv("SHOTS_ANON_ERASE_ACCOUNT", "");
    const { t, make, sweep, exists, rows, files } = await setup();
    const id = await make();
    vi.setSystemTime(START + 31 * DAY);
    await sweep();
    expect(await exists(id)).toBe(true);
    expect(await rows("authSessions")).toBe(1);
    expect(await rows("screenshots")).toBe(0);
    expect(await files()).toBe(0);
    const clearedAt = await t.run(async (ctx) => (await ctx.db.get(id))?.libraryClearedAt);
    expect(clearedAt).toBeGreaterThanOrEqual(START + 31 * DAY);
    // The next day's sweep leaves it alone.
    vi.setSystemTime(START + 32 * DAY);
    await sweep();
    expect(await t.run(async (ctx) => (await ctx.db.get(id))?.libraryClearedAt)).toBe(clearedAt);
  });

  test("by default, an account that never brought in a screenshot is deleted whole; one that did keeps its account", async () => {
    vi.stubEnv("SHOTS_ANON_ERASE_ACCOUNT", "");
    const { t, make, sweep, exists, rows } = await setup();
    const used = await make({ isAnonymous: true, firstImportAt: START });
    const empty = await make();
    // make() gives every account a screenshot; this one never had any.
    await t.run(async (ctx) => {
      for (const s of await ctx.db.query("screenshots").collect()) if (s.userId === empty) await ctx.db.delete(s._id);
    });
    vi.setSystemTime(START + 31 * DAY);
    await sweep();
    expect(await exists(empty)).toBe(false);
    expect(await exists(used)).toBe(true);
    expect(await rows("authSessions")).toBe(1);
    expect(await rows("authAccounts")).toBe(1);
  });

  test("an empty account that was touched recently is kept", async () => {
    vi.stubEnv("SHOTS_ANON_ERASE_ACCOUNT", "");
    const { t, make, sweep, exists } = await setup();
    const empty = await make();
    await t.run(async (ctx) => {
      for (const s of await ctx.db.query("screenshots").collect()) await ctx.db.delete(s._id);
    });
    vi.setSystemTime(START + 31 * DAY);
    await t.run((ctx) => ctx.db.patch(empty, { lastOpenedAt: Date.now() - 2 * DAY }));
    await sweep();
    expect(await exists(empty)).toBe(true);
  });
});
