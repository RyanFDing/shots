/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { SIGNUPS_BUSY } from "./auth";
import { TOO_MANY_QUESTIONS } from "./askData";
import { clientIp } from "./lib/http";
import { SWEEP_AGE_MS as RATE_SWEEP_AGE_MS, SWEEP_BATCH } from "./rateLimit";
import { MAX_TODOS, TOO_MANY_TODOS } from "./todos";
import { MAX_SCREENSHOT_BYTES, SWEEP_AGE_MS, TOO_MANY_UPLOADS, UPLOAD_URL_LIMIT } from "./screenshots";
import schema from "./schema";

// Fixes from docs/SECURITY.md: H1 (storage that grows without screenshots) and H2 (other devices stay signed in).
vi.mock("./lib/memoryClient", () => ({ addMemory: vi.fn(), searchMemory: vi.fn(), removeDocuments: vi.fn(), removeNamespace: vi.fn() }));
const model = vi.fn();
vi.mock("./lib/llm", () => ({ askModel: (...a: unknown[]) => model(...a), todosFromText: vi.fn() }));
const modules = import.meta.glob("./**/*.ts");

const T0 = Date.UTC(2026, 10, 28, 17, 0);
const HOUR = 60 * 60 * 1000;

let privateKey = "";
beforeAll(async () => {
  const pair = (await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  const der = new Uint8Array((await crypto.subtle.exportKey("pkcs8", pair.privateKey)) as ArrayBuffer);
  const b64 = btoa(String.fromCharCode(...der)).replace(/.{64}/g, "$&\n");
  privateKey = `-----BEGIN PRIVATE KEY-----\n${b64}\n-----END PRIVATE KEY-----`;
});
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  vi.stubEnv("JWT_PRIVATE_KEY", privateKey);
  vi.stubEnv("CONVEX_SITE_URL", "https://test.convex.site");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

async function setup() {
  const t = convexTest(schema, modules);
  const userId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true, plan: "free" }));
  const otherId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true, plan: "free" }));
  const me = t.withIdentity({ subject: `${userId}|s` });
  const other = t.withIdentity({ subject: `${otherId}|s2` });
  const store = (blob: Blob = new Blob(["img"], { type: "image/webp" })) => t.run((ctx) => ctx.storage.store(blob));
  const exists = (id: Awaited<ReturnType<typeof store>>) => t.run(async (ctx) => (await ctx.db.system.get(id)) !== null);
  const shots = () => t.run((ctx) => ctx.db.query("screenshots").collect());
  return { t, userId, otherId, me, other, store, exists, shots };
}

describe("H1: an upload becomes a screenshot only when it is a real, unused image", () => {
  test("a file over 10 MB is refused and deleted", async () => {
    const { me, store, exists, shots } = await setup();
    const big = await store(new Blob([new Uint8Array(MAX_SCREENSHOT_BYTES + 1)], { type: "image/png" }));
    expect(await me.mutation(api.screenshots.create, { deviceAssetId: "big", storageId: big, takenAt: 1 })).toBeNull();
    expect(await exists(big)).toBe(false);
    expect(await shots()).toHaveLength(0);
  });

  test("a file that says it is not an image is refused and deleted", async () => {
    const { me, store, exists, shots } = await setup();
    const page = await store(new Blob(["<script>alert(1)</script>"], { type: "text/html" }));
    expect(await me.mutation(api.screenshots.create, { deviceAssetId: "page", storageId: page, takenAt: 1 })).toBeNull();
    expect(await exists(page)).toBe(false);
    expect(await shots()).toHaveLength(0);
  });

  test("a refused upload does not use up the allowance", async () => {
    const { t, me, store, userId } = await setup();
    const page = await store(new Blob(["x"], { type: "text/html" }));
    await me.mutation(api.screenshots.create, { deviceAssetId: "page", storageId: page, takenAt: 1 });
    expect((await t.run((ctx) => ctx.db.get(userId)))?.importCount).toBeUndefined();
  });

  test("someone else's file cannot be claimed, so it cannot be deleted through a screenshot of one's own", async () => {
    const { me, other, store, exists, shots, userId } = await setup();
    const mine = await store();
    await me.mutation(api.screenshots.create, { deviceAssetId: "a", storageId: mine, takenAt: 1 });
    expect(await other.mutation(api.screenshots.create, { deviceAssetId: "b", storageId: mine, takenAt: 1 })).toBeNull();
    expect((await shots()).map((s) => s.userId)).toEqual([userId]);
    expect(await exists(mine)).toBe(true);
  });

  test("upload addresses are limited per person per hour", async () => {
    const { t, me, other, userId } = await setup();
    await t.run((ctx) => ctx.db.insert("rateLimits", { key: `uploadUrl:${userId}`, windowStart: T0, count: UPLOAD_URL_LIMIT.limit }));
    await expect(me.mutation(api.screenshots.generateUploadUrl, {})).rejects.toThrow(TOO_MANY_UPLOADS);
    expect(await other.mutation(api.screenshots.generateUploadUrl, {})).toBeTypeOf("string");
    vi.setSystemTime(T0 + UPLOAD_URL_LIMIT.windowMs);
    expect(await me.mutation(api.screenshots.generateUploadUrl, {})).toBeTypeOf("string");
  });

  test("the sweep deletes files no screenshot uses once they are an hour old, and keeps the rest", async () => {
    const { t, me, store, exists } = await setup();
    const used = await store();
    await me.mutation(api.screenshots.create, { deviceAssetId: "a", storageId: used, takenAt: 1 });
    const orphan = await store(new Blob([new Uint8Array(1000)]));
    vi.setSystemTime(T0 + 90 * 60 * 1000);
    const young = await store();
    vi.setSystemTime(T0 + SWEEP_AGE_MS + 31 * 60 * 1000);
    expect(await t.mutation(internal.screenshots.sweepUploads, {})).toBe(1);
    expect(await exists(orphan)).toBe(false);
    expect(await exists(used)).toBe(true);
    expect(await exists(young)).toBe(true);
    // An hour later the young one is old enough, and goes too.
    vi.setSystemTime(T0 + 3 * HOUR);
    expect(await t.mutation(internal.screenshots.sweepUploads, {})).toBe(1);
    expect(await exists(young)).toBe(false);
    expect(await exists(used)).toBe(true);
  });

  test("an operator sweep from the beginning reaches files older than the usual window", async () => {
    const { t, store, exists } = await setup();
    const old = await store();
    vi.setSystemTime(T0 + 10 * 24 * HOUR);
    expect(await t.mutation(internal.screenshots.sweepUploads, {})).toBe(0);
    expect(await exists(old)).toBe(true);
    expect(await t.mutation(internal.screenshots.sweepUploads, { from: 0 })).toBe(1);
    expect(await exists(old)).toBe(false);
  });
});

type Tokens = { token: string; refreshToken: string } | null | undefined;

describe("H2: the person can sign other devices out", () => {
  test("signOutOthers ends every other session of this person, so a used link no longer reaches the library", async () => {
    const { t, me, userId, otherId } = await setup();
    // This device's own session.
    const here = await t.run((ctx) => ctx.db.insert("authSessions", { userId, expirationTime: T0 + 365 * 24 * HOUR }));
    const meHere = t.withIdentity({ subject: `${userId}|${here}` });
    // Someone else's session, which must not be touched.
    const theirs = await t.run((ctx) => ctx.db.insert("authSessions", { userId: otherId, expirationTime: T0 + 365 * 24 * HOUR }));

    const { code } = await me.action(api.recovery.create, {});
    const res = (await t.action(api.auth.signIn, { provider: "recovery", params: { code } })) as { tokens?: Tokens };
    const refreshToken = res.tokens?.refreshToken;
    expect(refreshToken).toBeTypeOf("string");
    expect((await meHere.query(api.recovery.status, {})).otherDevices).toBe(1);

    await meHere.action(api.recovery.create, {});
    expect(await meHere.mutation(api.recovery.signOutOthers, {})).toEqual({ signedOut: 1 });

    const sessions = await t.run(async (ctx) => (await ctx.db.query("authSessions").collect()).map((s) => s._id).sort());
    expect(sessions).toEqual([here, theirs].sort());
    expect(await t.run(async (ctx) => (await ctx.db.query("authRefreshTokens").collect()).length)).toBe(0);
    // The signed-out device cannot renew its token.
    const renewed = (await t.action(api.auth.signIn, { refreshToken })) as { tokens?: Tokens };
    expect(renewed.tokens ?? null).toBeNull();
    // The newest link ends too: it would otherwise sign a device straight back in.
    expect(await meHere.query(api.recovery.status, {})).toEqual({ exists: false, since: null, otherDevices: 0 });
  });

  test("signed out, nothing can be signed out", async () => {
    const { t } = await setup();
    await expect(t.mutation(api.recovery.signOutOthers, {})).rejects.toThrow("Not signed in");
  });
});

// Fixes from docs/reviews/1100-review.md, M1 to M4.
describe("1100 review M1: Delete everything signs the other devices out", () => {
  test("after removeAll, no other device is signed in, and this one still is", async () => {
    const { t, me, userId } = await setup();
    const here = await t.run((ctx) => ctx.db.insert("authSessions", { userId, expirationTime: T0 + 365 * 24 * HOUR }));
    const meHere = t.withIdentity({ subject: `${userId}|${here}` });
    const { code } = await me.action(api.recovery.create, {});
    await t.action(api.auth.signIn, { provider: "recovery", params: { code } });
    expect((await meHere.query(api.recovery.status, {})).otherDevices).toBe(1);

    await meHere.mutation(api.shots.removeAll, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect((await meHere.query(api.recovery.status, {})).otherDevices).toBe(0);
    expect(await t.run(async (ctx) => (await ctx.db.query("authSessions").collect()).map((s) => s._id))).toEqual([here]);
    expect(await t.run(async (ctx) => (await ctx.db.query("authRefreshTokens").collect()).length)).toBe(0);
  });
});

describe("1100 review M2: rate-limit rows stay small and few", () => {
  const req = (xff?: string) => new Request("https://x.test/siri/ask", { headers: xff === undefined ? {} : { "x-forwarded-for": xff } });

  test("clientIp keeps only something shaped like an address, up to 45 characters", () => {
    expect(clientIp(req("203.0.113.7, 10.0.0.1"))).toBe("203.0.113.7");
    expect(clientIp(req("2001:db8::1"))).toBe("2001:db8::1");
    expect(clientIp(req("ffff:ffff:ffff:ffff:ffff:ffff:255.255.255.255"))).toBe("ffff:ffff:ffff:ffff:ffff:ffff:255.255.255.255");
    expect(clientIp(req("1".repeat(46)))).toBe("unknown");
    expect(clientIp(req("a".repeat(4000)))).toBe("unknown");
    expect(clientIp(req("evil host"))).toBe("unknown");
    expect(clientIp(req(""))).toBe("unknown");
    expect(clientIp(req())).toBe("unknown");
  });

  test("a long made-up X-Forwarded-For leaves no long key", async () => {
    const { t } = await setup();
    for (let i = 0; i < 3; i++) await t.fetch("/siri/ask", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `${i}${"x".repeat(4000)}` }, body: "{}" });
    const keys = await t.run(async (ctx) => (await ctx.db.query("rateLimits").collect()).map((r) => r.key));
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) expect(key.length).toBeLessThan(100);
  });

  test("the sweep deletes rows whose window started over two days ago, 500 a run, and goes on by itself", async () => {
    const { t } = await setup();
    const old = T0 - RATE_SWEEP_AGE_MS - 1;
    await t.run(async (ctx) => {
      for (let i = 0; i < SWEEP_BATCH + 20; i++) await ctx.db.insert("rateLimits", { key: `old:${i}`, windowStart: old, count: 1 });
      await ctx.db.insert("rateLimits", { key: "recent", windowStart: T0 - RATE_SWEEP_AGE_MS + HOUR, count: 1 });
    });
    expect(await t.mutation(internal.rateLimit.sweep, {})).toBe(SWEEP_BATCH);
    expect(await t.run(async (ctx) => (await ctx.db.query("rateLimits").collect()).length)).toBe(21);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await t.run(async (ctx) => (await ctx.db.query("rateLimits").collect()).map((r) => r.key))).toEqual(["recent"]);
  });
});

describe("1100 review M3: one account cannot write rows without limit", () => {
  test("a question refused by the cap is answered but not saved", async () => {
    vi.stubEnv("SHOTS_DAILY_QUESTIONS", "1");
    vi.stubEnv("SUPERMEMORY_API_KEY", "");
    model.mockResolvedValue({ answer: "Friday.", found: false, sourceIds: [] });
    const { t, me } = await setup();
    await me.action(api.ask.ask, { question: "first" });
    for (let i = 0; i < 5; i++) {
      const refused = await me.action(api.ask.ask, { question: `again ${i}` });
      expect(refused).toEqual({ questionId: null, answer: TOO_MANY_QUESTIONS, found: false, sources: [] });
    }
    expect(await t.run(async (ctx) => (await ctx.db.query("questions").collect()).map((q) => q.question))).toEqual(["first"]);
  });

  test(`todos.add refuses once the person has ${MAX_TODOS} to-dos`, async () => {
    const { t, me, other, userId } = await setup();
    await t.run(async (ctx) => {
      for (let i = 0; i < MAX_TODOS - 1; i++) await ctx.db.insert("todos", { userId, text: `t${i}`, done: false, createdAt: i });
    });
    await me.mutation(api.todos.add, { text: "the last one" });
    await expect(me.mutation(api.todos.add, { text: "one too many" })).rejects.toThrow(TOO_MANY_TODOS);
    expect(await t.run(async (ctx) => (await ctx.db.query("todos").collect()).length)).toBe(MAX_TODOS);
    // Someone else still can.
    expect(await other.mutation(api.todos.add, { text: "mine" })).toBeTypeOf("string");
  });
});

describe("1100 review M4: new accounts are limited for the whole deployment", () => {
  test(`past SHOTS_HOURLY_SIGNUPS an hour, sign-in says "${SIGNUPS_BUSY}" and makes no account`, async () => {
    vi.stubEnv("SHOTS_HOURLY_SIGNUPS", "2");
    const t = convexTest(schema, modules);
    const users = () => t.run(async (ctx) => (await ctx.db.query("users").collect()).length);
    for (let i = 0; i < 2; i++) await t.action(api.auth.signIn, { provider: "anonymous" });
    expect(await users()).toBe(2);
    await expect(t.action(api.auth.signIn, { provider: "anonymous" })).rejects.toThrow(SIGNUPS_BUSY);
    expect(await users()).toBe(2);
    // An hour later there is room again.
    vi.setSystemTime(T0 + HOUR);
    await t.action(api.auth.signIn, { provider: "anonymous" });
    expect(await users()).toBe(3);
  });
});
