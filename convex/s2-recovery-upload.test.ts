/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { sha256Hex } from "./lib/hash";
import { RECOVERY_LIMIT, USED_OR_REPLACED } from "./recovery";
import schema from "./schema";

// Edge cases for the recovery link, POST /upload and "Delete everything" that the existing tests do not cover.
vi.mock("./lib/memoryClient", () => ({ addMemory: vi.fn(), searchMemory: vi.fn(async () => []), removeDocuments: vi.fn(), removeNamespace: vi.fn() }));
vi.mock("./lib/llm", () => ({ askModel: vi.fn(async () => ({ found: false, answer: "", sourceIds: [] })), todosFromText: vi.fn() }));
const modules = import.meta.glob("./**/*.ts");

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
  vi.stubEnv("JWT_PRIVATE_KEY", privateKey);
  vi.stubEnv("CONVEX_SITE_URL", "https://test.convex.site");
  vi.useFakeTimers();
  vi.setSystemTime(Date.UTC(2026, 10, 28, 17, 0));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function setup() {
  const t = convexTest(schema, modules);
  const userId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true, plan: "free" }));
  const otherId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true, plan: "free" }));
  return {
    t,
    userId,
    otherId,
    me: t.withIdentity({ subject: `${userId}|s` }),
    other: t.withIdentity({ subject: `${otherId}|s` }),
    shots: () => t.run((ctx) => ctx.db.query("screenshots").collect()),
  };
}

async function signInWith(t: ReturnType<typeof convexTest>, code: unknown) {
  const res = (await t.action(api.auth.signIn, { provider: "recovery", params: { code } })) as { tokens?: { token: string } | null };
  const token = res.tokens?.token;
  if (!token) return null;
  const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  return String(payload.sub).split("|")[0];
}

describe("recovery code edges", () => {
  test("after a replace, the old code fails and the new one works", async () => {
    const { t, me, userId } = await setup();
    const { code: first } = await me.action(api.recovery.create, {});
    const { code: second } = await me.action(api.recovery.create, {});
    expect(second).not.toBe(first);
    await expect(signInWith(t, first)).rejects.toThrow(USED_OR_REPLACED);
    expect(await signInWith(t, second)).toBe(userId);
    // Using the old one did not use up anything: no code is left after the new one is used.
    expect(await t.run((ctx) => ctx.db.query("recoveryCodes").collect())).toEqual([]);
  });

  test("a code made for user A signs in as A, never as B, and B's code signs in as B", async () => {
    const { t, me, other, userId, otherId } = await setup();
    const { code: a } = await me.action(api.recovery.create, {});
    const { code: b } = await other.action(api.recovery.create, {});
    expect(await signInWith(t, b)).toBe(otherId);
    expect(await signInWith(t, a)).toBe(userId);
    expect(userId).not.toBe(otherId);
  });

  test("B making or revoking a code never ends A's", async () => {
    const { t, me, other, userId } = await setup();
    const { code } = await me.action(api.recovery.create, {});
    await other.action(api.recovery.create, {});
    await other.mutation(api.recovery.revoke, {});
    expect(await signInWith(t, code)).toBe(userId);
  });

  test("a revoke with no code is harmless, and a code revoked and then replaced works", async () => {
    const { t, me, userId } = await setup();
    await me.mutation(api.recovery.revoke, {});
    const { code } = await me.action(api.recovery.create, {});
    await me.mutation(api.recovery.revoke, {});
    await expect(signInWith(t, code)).rejects.toThrow(USED_OR_REPLACED);
    const { code: fresh } = await me.action(api.recovery.create, {});
    expect(await signInWith(t, fresh)).toBe(userId);
  });

  test("a code with spaces or a newline around it still works (the link may be pasted)", async () => {
    const { t, me, userId } = await setup();
    const { code } = await me.action(api.recovery.create, {});
    expect(await signInWith(t, `  ${code}\n`)).toBe(userId);
  });

  test("a code in the wrong case or with a character changed fails", async () => {
    const { t, me } = await setup();
    const { code } = await me.action(api.recovery.create, {});
    await expect(signInWith(t, code.toUpperCase() === code ? code.toLowerCase() : code.toUpperCase())).rejects.toThrow(USED_OR_REPLACED);
    await expect(signInWith(t, code.slice(0, -1))).rejects.toThrow(USED_OR_REPLACED);
    await expect(signInWith(t, `${code}x`)).rejects.toThrow(USED_OR_REPLACED);
    expect((await me.query(api.recovery.status, {})).exists).toBe(true);
  });

  test("malformed codes are refused with the plain sentence, never an internal error", async () => {
    const { t, me } = await setup();
    await me.action(api.recovery.create, {});
    const bad: unknown[] = ["   ", "\n\t", "a".repeat(100_000), "é".repeat(500), "\u0000\u0001", "💥💥", "'; drop table", "%00", undefined, null, 0, 12345, true, ["x"], { code: "x" }];
    for (const code of bad) {
      await expect(signInWith(t, code), JSON.stringify(code)?.slice(0, 40)).rejects.toThrow(USED_OR_REPLACED);
    }
    expect(await t.run(async (ctx) => (await ctx.db.query("authSessions").collect()).length)).toBe(0);
    expect((await me.query(api.recovery.status, {})).exists).toBe(true);
  });

  test("no code param at all is refused the same way", async () => {
    const { t } = await setup();
    await expect(t.action(api.auth.signIn, { provider: "recovery", params: {} })).rejects.toThrow(USED_OR_REPLACED);
  });

  test("a stored hash of a code, sent as the code, does not sign in", async () => {
    const { t, me } = await setup();
    const { code } = await me.action(api.recovery.create, {});
    await expect(signInWith(t, await sha256Hex(code))).rejects.toThrow(USED_OR_REPLACED);
  });

  test("a code whose owner no longer exists fails, and is used up", async () => {
    const { t, me, userId } = await setup();
    const { code } = await me.action(api.recovery.create, {});
    await t.run((ctx) => ctx.db.delete(userId));
    await expect(signInWith(t, code)).rejects.toThrow(USED_OR_REPLACED);
    expect(await t.run((ctx) => ctx.db.query("recoveryCodes").collect())).toEqual([]);
  });

  // Changed by lane S1 (docs/SECURITY.md L1): only wrong codes count, so a full limit never blocks a real code.
  test("a good redeem doesn't count as a try; past the limit a wrong code is refused and a real one still works", async () => {
    const { t, me, userId } = await setup();
    const { code } = await me.action(api.recovery.create, {});
    for (let i = 0; i < RECOVERY_LIMIT.limit - 1; i++) await expect(signInWith(t, `g${i}`)).rejects.toThrow(USED_OR_REPLACED);
    expect(await signInWith(t, code)).toBe(userId);
    await expect(signInWith(t, "y")).rejects.toThrow(USED_OR_REPLACED);
    await expect(signInWith(t, "x")).rejects.toThrow("Too many tries");
    const { code: next } = await me.action(api.recovery.create, {});
    expect(await signInWith(t, next)).toBe(userId);
    vi.setSystemTime(Date.now() + RECOVERY_LIMIT.windowMs + 1000);
    await expect(signInWith(t, "z")).rejects.toThrow(USED_OR_REPLACED);
  });
});

const png = (seed = 1) => new Uint8Array([0x89, 0x50, 0x4e, 0x47, seed]);
const post = (t: ReturnType<typeof convexTest>, body: BodyInit | null, headers: Record<string, string> = {}) => t.fetch("/upload", { method: "POST", headers, body });
const send = (t: ReturnType<typeof convexTest>, key: string, bytes: Uint8Array = png(), type = "image/png") =>
  post(t, bytes as Uint8Array<ArrayBuffer>, { authorization: `Bearer ${key}`, "content-type": type });
const files = (t: ReturnType<typeof convexTest>) => t.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length);

describe("POST /upload edges", () => {
  test("another user's key adds to that user, never to the one who did not send it", async () => {
    const { t, me, other, userId, otherId, shots } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    const { key: theirs } = await other.action(api.siri.enable, {});
    expect((await send(t, key, png(1))).status).toBe(200);
    expect((await send(t, theirs, png(2))).status).toBe(200);
    const rows = await shots();
    expect(rows.map((r) => r.userId).sort()).toEqual([userId, otherId].sort());
    const theirHash = await sha256Hex(png(2));
    expect(rows.find((r) => r.deviceAssetId.endsWith(theirHash))?.userId).toBe(otherId);
  });

  test("the same image from two people is kept for each of them", async () => {
    const { t, me, other, shots } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    const { key: theirs } = await other.action(api.siri.enable, {});
    await send(t, key);
    expect(await (await send(t, theirs)).text()).toBe("Added to Shots.");
    expect(await shots()).toHaveLength(2);
  });

  test("a made-up key that is another person's key hash does not work", async () => {
    const { t, me, shots } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    expect((await send(t, await sha256Hex(key))).status).toBe(401);
    expect(await shots()).toHaveLength(0);
  });

  test("an empty or whitespace Bearer value, and a non-Bearer scheme, are 401 and store nothing", async () => {
    const { t, me, shots } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    for (const authorization of ["Bearer ", "Bearer    ", "Bearer", "", `Basic ${key}`, `Token ${key}`]) {
      const res = await post(t, png() as Uint8Array<ArrayBuffer>, { authorization, "content-type": "image/png" });
      expect(res.status, authorization).toBe(401);
    }
    expect(await shots()).toHaveLength(0);
    expect(await files(t)).toBe(0);
  });

  test("the scheme is case-insensitive and a quoted key is accepted", async () => {
    const { t, me } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    expect((await post(t, png(3) as Uint8Array<ArrayBuffer>, { authorization: `bearer "${key}"`, "content-type": "image/png" })).status).toBe(200);
  });

  test("a wrong key is refused before the body is read and nothing is stored, even for a huge body", async () => {
    const { t, shots } = await setup();
    const res = await send(t, "0".repeat(64), new Uint8Array(11 * 1024 * 1024));
    expect(res.status).toBe(401);
    expect(await shots()).toHaveLength(0);
    expect(await files(t)).toBe(0);
  });

  test("a wrong key in the header wins over a good key in the form", async () => {
    const { t, me, shots } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    const fd = new FormData();
    fd.set("key", key);
    fd.set("image", new Blob([png() as Uint8Array<ArrayBuffer>], { type: "image/png" }), "a.png");
    const res = await t.fetch("/upload", { method: "POST", headers: { authorization: "Bearer wrong" }, body: fd });
    expect(res.status).toBe(401);
    expect(await shots()).toHaveLength(0);
  });

  test("a multipart form with a wrong or missing key is 401 and stores nothing", async () => {
    const { t, shots } = await setup();
    const fd = new FormData();
    fd.set("key", "nope");
    fd.set("image", new Blob([png() as Uint8Array<ArrayBuffer>], { type: "image/png" }), "a.png");
    expect((await post(t, fd)).status).toBe(401);
    const noKey = new FormData();
    noKey.set("image", new Blob([png() as Uint8Array<ArrayBuffer>], { type: "image/png" }), "a.png");
    expect((await post(t, noKey)).status).toBe(401);
    expect(await shots()).toHaveLength(0);
    expect(await files(t)).toBe(0);
  });

  test("a multipart form with a good key but no image field is 415", async () => {
    const { t, me } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    const fd = new FormData();
    fd.set("key", key);
    fd.set("image", "just text, not a file");
    expect((await post(t, fd)).status).toBe(415);
    const none = new FormData();
    none.set("key", key);
    expect((await post(t, none)).status).toBe(415);
  });

  test("a broken multipart body is refused without an internal error", async () => {
    const { t, me } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    const res = await post(t, "--x\r\ngarbage", { authorization: `Bearer ${key}`, "content-type": "multipart/form-data; boundary=x" });
    expect(res.status).toBe(415);
  });

  test("an empty body with an image type is 400, a missing content type is 415, and neither stores anything", async () => {
    const { t, me, shots } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    expect((await send(t, key, new Uint8Array(0))).status).toBe(400);
    expect((await post(t, png() as Uint8Array<ArrayBuffer>, { authorization: `Bearer ${key}` })).status).toBe(415);
    expect((await post(t, null, { authorization: `Bearer ${key}`, "content-type": "image/png" })).status).toBe(400);
    expect(await shots()).toHaveLength(0);
    expect(await files(t)).toBe(0);
  });

  test("the content type is read case-insensitively and ignores parameters", async () => {
    const { t, me } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    expect((await send(t, key, png(5), "IMAGE/PNG; charset=binary")).status).toBe(200);
    expect((await send(t, key, png(6), " image/jpeg ")).status).toBe(200);
  });

  test("the wrong types are 415 and store nothing: svg, pdf, json, octet-stream, tiff, bmp", async () => {
    const { t, me, shots } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    for (const type of ["image/svg+xml", "application/pdf", "application/json", "application/octet-stream", "image/tiff", "image/bmp", "image/", "image", "video/mp4"]) {
      expect((await send(t, key, png(), type)).status, type).toBe(415);
    }
    expect(await shots()).toHaveLength(0);
    expect(await files(t)).toBe(0);
  });

  test("a body one byte over the limit is 413 with no Content-Length, and nothing is stored", async () => {
    const { t, me, shots } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(new Uint8Array(6 * 1024 * 1024));
        c.enqueue(new Uint8Array(4 * 1024 * 1024 + 1));
        c.close();
      },
    });
    const res = await t.fetch("/upload", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "image/png" }, body: stream, duplex: "half" } as RequestInit);
    expect(res.status).toBe(413);
    expect(await shots()).toHaveLength(0);
    expect(await files(t)).toBe(0);
  });

  test("a revoked key stops working and a new one works; the old key stays dead", async () => {
    const { t, me, shots } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    expect((await send(t, key, png(1))).status).toBe(200);
    await me.mutation(api.siri.disable, {});
    expect((await send(t, key, png(2))).status).toBe(401);
    const { key: fresh } = await me.action(api.siri.enable, {});
    expect((await send(t, key, png(3))).status).toBe(401);
    expect((await send(t, fresh, png(4))).status).toBe(200);
    expect(await shots()).toHaveLength(2);
  });

  test("a replaced key stops working at once, for the header and for the form", async () => {
    const { t, me, shots } = await setup();
    const { key: old } = await me.action(api.siri.enable, {});
    const { key } = await me.action(api.siri.enable, {});
    expect(key).not.toBe(old);
    expect((await send(t, old)).status).toBe(401);
    const fd = new FormData();
    fd.set("key", old);
    fd.set("image", new Blob([png() as Uint8Array<ArrayBuffer>], { type: "image/png" }), "a.png");
    expect((await post(t, fd)).status).toBe(401);
    expect(await shots()).toHaveLength(0);
    expect((await send(t, key)).status).toBe(200);
  });

  test("disabling one person's key leaves another's working", async () => {
    const { t, me, other } = await setup();
    await me.action(api.siri.enable, {});
    const { key: theirs } = await other.action(api.siri.enable, {});
    await me.mutation(api.siri.disable, {});
    expect((await send(t, theirs)).status).toBe(200);
  });

  test("delete everything ends the key, so a later upload is 401", async () => {
    const { t, me, shots } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    await me.mutation(api.shots.removeAll, {});
    expect((await send(t, key)).status).toBe(401);
    expect(await shots()).toHaveLength(0);
  });

  test("only POST is routed", async () => {
    const { t, me } = await setup();
    const { key } = await me.action(api.siri.enable, {});
    for (const method of ["GET", "PUT", "DELETE"]) {
      const res = await t.fetch("/upload", { method, headers: { authorization: `Bearer ${key}`, "content-type": "image/png" } });
      expect([404, 405], method).toContain(res.status);
    }
  });
});

// Tables that never hold a person's library: the account row itself, sign-in plumbing, deployment-wide counters.
// "Delete everything" keeps `users`, `payments` and `rateLimits` on purpose (docs/SECURITY.md L5).
const KEPT_ON_PURPOSE = ["users", "payments", "rateLimits"];
const NOT_PER_USER = ["dailyReads"];
// Convex Auth's own tables. Sessions and refresh tokens are checked in their own test below.
const AUTH_TABLES = ["authAccounts", "authRateLimits", "authRefreshTokens", "authSessions", "authVerificationCodes", "authVerifiers"];
// The tables whose rows carry a userId and must be empty for the person after "Delete everything".
const PER_USER = ["screenshots", "screenshotTexts", "removedAssets", "reminders", "todos", "dailyPicks", "siriKeys", "recoveryCodes", "albums", "albumShots", "questions"];

describe("delete everything leaves nothing behind", () => {
  test("every table in the schema is classified here, so a new table cannot be forgotten", () => {
    const tables = Object.keys(schema.tables).sort();
    expect([...KEPT_ON_PURPOSE, ...NOT_PER_USER, ...AUTH_TABLES, ...PER_USER].sort()).toEqual(tables);
  });

  async function seed(t: ReturnType<typeof convexTest>, userId: Id<"users">, tag: string) {
    return t.run(async (ctx) => {
      const storageId = await ctx.storage.store(new Blob([tag]));
      const screenshotId = await ctx.db.insert("screenshots", { userId, deviceAssetId: `a-${tag}`, storageId, takenAt: 1000, status: "ready", title: tag, category: "deadlines", importance: 3 });
      await ctx.db.insert("screenshotTexts", { screenshotId, userId, text: `text ${tag}` });
      await ctx.db.insert("removedAssets", { userId, deviceAssetId: `r-${tag}`, removedAt: 1 });
      await ctx.db.insert("reminders", { userId, screenshotId, dueAt: Date.now() + 1e9, message: tag, status: "scheduled" });
      await ctx.db.insert("todos", { userId, text: tag, done: false, createdAt: 1 });
      await ctx.db.insert("todos", { userId, text: `${tag} linked`, done: false, createdAt: 2, screenshotId });
      await ctx.db.insert("dailyPicks", { userId, day: "2026-11-27", ids: [screenshotId], thin: false });
      await ctx.db.insert("siriKeys", { keyHash: `k-${tag}`, userId, createdAt: 1 });
      await ctx.db.insert("recoveryCodes", { codeHash: `c-${tag}`, userId, createdAt: 1 });
      const albumId = await ctx.db.insert("albums", { userId, name: tag, description: "", createdAt: 1, sortStatus: "done", sortRun: 0 });
      await ctx.db.insert("albumShots", { userId, albumId, screenshotId, source: "auto", removed: false, addedAt: 1 });
      await ctx.db.insert("questions", { userId, question: tag, answer: "a", sourceScreenshotIds: [screenshotId], createdAt: 1 });
      return storageId;
    });
  }

  const rowsOf = (t: ReturnType<typeof convexTest>, table: string, userId: Id<"users">) =>
    t.run(async (ctx) => ((await ctx.db.query(table as "todos").collect()) as { userId?: Id<"users"> }[]).filter((r) => r.userId === userId).length);

  test("no row of any per-user table is left for that user, and the other user's rows are all still there", async () => {
    const { t, me, userId, otherId } = await setup();
    const mine = await seed(t, userId, "mine");
    const theirs = await seed(t, otherId, "theirs");
    const before = Object.fromEntries(await Promise.all(PER_USER.map(async (table) => [table, await rowsOf(t, table, otherId)] as const)));
    for (const table of PER_USER) expect([table, await rowsOf(t, table, userId)], table).toEqual([table, expect.any(Number)]);
    expect(before.screenshots).toBe(1);

    await me.mutation(api.shots.removeAll, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    for (const table of PER_USER) {
      expect([table, await rowsOf(t, table, userId)]).toEqual([table, 0]);
      expect([table, await rowsOf(t, table, otherId)]).toEqual([table, before[table]]);
    }
    expect(await t.run((ctx) => ctx.storage.getUrl(mine))).toBeNull();
    expect(await t.run((ctx) => ctx.storage.getUrl(theirs))).toBeTypeOf("string");
    // The account row stays, on purpose, so a paid plan is not lost.
    expect(await t.run((ctx) => ctx.db.get(userId))).not.toBeNull();
  });

  test("the person's sign-in sessions are gone, the other user's sessions stay", async () => {
    const { t, me, userId, otherId } = await setup();
    const mk = (uid: Id<"users">) => t.run((ctx) => ctx.db.insert("authSessions", { userId: uid, expirationTime: Date.now() + 1e9 }));
    const mySession = await mk(userId);
    const theirSession = await mk(otherId);
    await t.run((ctx) => ctx.db.insert("authRefreshTokens", { sessionId: mySession, expirationTime: Date.now() + 1e9 }));
    await t.run((ctx) => ctx.db.insert("authRefreshTokens", { sessionId: theirSession, expirationTime: Date.now() + 1e9 }));
    await me.mutation(api.shots.removeAll, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const sessions = await t.run((ctx) => ctx.db.query("authSessions").collect());
    expect(sessions.map((s) => s._id)).toEqual([theirSession]);
    const tokens = await t.run((ctx) => ctx.db.query("authRefreshTokens").collect());
    expect(tokens.map((x) => x.sessionId)).toEqual([theirSession]);
  });

  test("a second delete on an already empty library does nothing and does not throw", async () => {
    const { t, me, userId } = await setup();
    await me.mutation(api.shots.removeAll, {});
    await me.mutation(api.shots.removeAll, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    for (const table of PER_USER) expect(await rowsOf(t, table, userId)).toBe(0);
  });
});
