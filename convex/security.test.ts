/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { MAX_SCREENSHOT_BYTES, SWEEP_AGE_MS, TOO_MANY_UPLOADS, UPLOAD_URL_LIMIT } from "./screenshots";
import schema from "./schema";

// Fixes from docs/SECURITY.md: H1 (storage that grows without screenshots) and H2 (other devices stay signed in).
vi.mock("./lib/memoryClient", () => ({ addMemory: vi.fn(), searchMemory: vi.fn(), removeDocuments: vi.fn(), removeNamespace: vi.fn() }));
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
