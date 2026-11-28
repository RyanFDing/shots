/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { sha256Hex } from "./lib/hash";
import schema from "./schema";
import { SIRI_LIMITS } from "./siri";
import { MAX_UPLOAD_BYTES, UPLOAD_LIMITS } from "./upload";

vi.mock("./lib/memoryClient", () => ({ addMemory: vi.fn(), searchMemory: vi.fn(async () => []), removeDocuments: vi.fn(), removeNamespace: vi.fn() }));
vi.mock("./lib/llm", () => ({ askModel: vi.fn(async () => ({ found: false, answer: "", sourceIds: [] })), todosFromText: vi.fn() }));
const modules = import.meta.glob("./**/*.ts");

// 2026-11-28 17:00 UTC, 9:00 AM in Los Angeles.
const T0 = Date.UTC(2026, 10, 28, 17, 0);
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

async function setup(user: Record<string, unknown> = {}) {
  const t = convexTest(schema, modules);
  const userId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true, plan: "free", ...user }));
  const me = t.withIdentity({ subject: `${userId}|s` });
  const { key } = await me.action(api.siri.enable, {});
  const shots = () => t.run((ctx) => ctx.db.query("screenshots").collect());
  return { t, userId, me, key, shots };
}

const png = (seed = 1) => new Uint8Array([0x89, 0x50, 0x4e, 0x47, seed]);
const post = (t: ReturnType<typeof convexTest>, body: BodyInit, headers: Record<string, string> = {}) =>
  t.fetch("/upload", { method: "POST", headers, body });
const send = (t: ReturnType<typeof convexTest>, key: string, bytes: Uint8Array = png(), type = "image/png") =>
  post(t, bytes as Uint8Array<ArrayBuffer>, { authorization: `Bearer ${key}`, "content-type": type });

describe("POST /upload", () => {
  test("a good key adds the image as an uploaded screenshot of its owner, queued for reading", async () => {
    const { t, key, userId, shots } = await setup();
    const res = await send(t, key);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("Added to Shots.");
    const rows = await shots();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId, status: "uploaded", deviceAssetId: `upload:${await sha256Hex(png())}` });
    expect(await t.run((ctx) => ctx.storage.getUrl(rows[0].storageId))).toBeTypeOf("string");
  });

  test("the same image twice is added once", async () => {
    const { t, key, shots } = await setup();
    await send(t, key);
    const again = await send(t, key);
    expect(again.status).toBe(200);
    expect(await again.text()).toBe("Already in Shots.");
    expect(await shots()).toHaveLength(1);
    // The second copy's file was not kept.
    expect(await t.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length)).toBe(1);
  });

  test("a missing or wrong key is 401 and adds nothing", async () => {
    const { t, shots } = await setup();
    const missing = await post(t, png() as Uint8Array<ArrayBuffer>, { "content-type": "image/png" });
    expect(missing.status).toBe(401);
    expect(await missing.text()).toContain("Shots doesn't know this key");
    expect((await send(t, "wrong")).status).toBe(401);
    expect(await shots()).toHaveLength(0);
  });

  test("a key in the address is ignored", async () => {
    const { t, key } = await setup();
    const res = await t.fetch(`/upload?key=${key}`, { method: "POST", headers: { "content-type": "image/png" }, body: png() as Uint8Array<ArrayBuffer> });
    expect(res.status).toBe(401);
  });

  test("a multipart form with the image and the key as fields works", async () => {
    const { t, key, shots } = await setup();
    const fd = new FormData();
    fd.set("key", ` ${key} `);
    fd.set("image", new Blob([png(2) as Uint8Array<ArrayBuffer>], { type: "image/jpeg" }), "shot.jpg");
    const res = await post(t, fd);
    expect(res.status).toBe(200);
    expect(await shots()).toHaveLength(1);
  });

  test("a type that is not an image Shots reads is 415", async () => {
    const { t, key, shots } = await setup();
    const res = await send(t, key, png(), "text/plain");
    expect(res.status).toBe(415);
    expect(await res.text()).toBe("Shots takes JPEG, PNG or WebP images. In your Shortcut, add Convert Image (to JPEG) before this step.");
    expect((await send(t, key, png(), "image/gif")).status).toBe(415);
    const fd = new FormData();
    fd.set("key", key);
    fd.set("image", new Blob(["hello"], { type: "text/plain" }), "a.txt");
    expect((await post(t, fd)).status).toBe(415);
    // HEIC is refused up front: the model can't read it, so "Added" would be a promise the reading then breaks.
    for (const type of ["image/heic", "image/heif"]) expect((await send(t, key, png(9), type)).status).toBe(415);
    for (const [i, type] of ["image/jpeg", "image/webp"].entries()) expect((await send(t, key, png(10 + i), type)).status).toBe(200);
    expect(await shots()).toHaveLength(2);
  });

  test("an image over 10 MB is 413, by its Content-Length or by what was read", async () => {
    const { t, key, shots } = await setup();
    const big = new Uint8Array(MAX_UPLOAD_BYTES + 1);
    const res = await send(t, key, big);
    expect(res.status).toBe(413);
    expect(await res.text()).toBe("That image is too big. Shots takes images up to 10 MB.");
    const declared = await post(t, png() as Uint8Array<ArrayBuffer>, { authorization: `Bearer ${key}`, "content-type": "image/png", "content-length": String(MAX_UPLOAD_BYTES + 1) });
    expect(declared.status).toBe(413);
    expect((await send(t, key, new Uint8Array(MAX_UPLOAD_BYTES).fill(1))).status).toBe(200);
    expect((await shots()).length).toBeGreaterThanOrEqual(1);
  });

  test("over the allowance it is refused with when more can come in, in the person's time zone", async () => {
    const { t, key, shots } = await setup({ timeZone: "America/Los_Angeles", firstImportAt: T0, importWindowStart: T0, importCount: 150 });
    const res = await send(t, key);
    expect(res.status).toBe(429);
    expect(await res.text()).toBe("You've added as many screenshots as Shots can read for now. You can add more on Sunday after 9:00 AM.");
    expect(Number(res.headers.get("retry-after"))).toBe(24 * 3600);
    expect(await shots()).toHaveLength(0);
    expect(await t.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length)).toBe(0);
  });

  test("a screenshot the person removed is not added again", async () => {
    const { t, key, me, shots } = await setup();
    await send(t, key);
    await me.mutation(api.shots.remove, { id: (await shots())[0]._id });
    const res = await send(t, key);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("wasn't added again");
    expect(await shots()).toHaveLength(0);
  });
});

describe("rate limits", () => {
  test("the limiter allows `limit` hits per window, then refuses until the window ends", async () => {
    const t = convexTest(schema, modules);
    const hit = () => t.mutation(internal.rateLimit.hit, { key: "k", limit: 3, windowMs: 60_000 });
    for (let i = 0; i < 3; i++) expect((await hit()).ok).toBe(true);
    vi.setSystemTime(T0 + 20_000);
    expect(await hit()).toEqual({ ok: false, retryAfterMs: 40_000 });
    vi.setSystemTime(T0 + 60_000);
    expect((await hit()).ok).toBe(true);
    expect(await t.run(async (ctx) => (await ctx.db.query("rateLimits").collect()).length)).toBe(1);
  });

  // Uses up a key's window, as that many earlier requests would have.
  const fill = (t: Awaited<ReturnType<typeof setup>>["t"], key: string, count: number) =>
    t.run(async (ctx) => {
      const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).unique();
      if (row === null) await ctx.db.insert("rateLimits", { key, windowStart: Date.now(), count });
      else await ctx.db.patch(row._id, { windowStart: Date.now(), count });
    });

  test("/upload is limited per client IP, from the first x-forwarded-for entry", async () => {
    const { t, key } = await setup();
    await fill(t, "upload:ip:1.2.3.4", UPLOAD_LIMITS.ip);
    const res = await post(t, png() as Uint8Array<ArrayBuffer>, { authorization: `Bearer ${key}`, "content-type": "image/png", "x-forwarded-for": "1.2.3.4, 10.0.0.1" });
    expect(res.status).toBe(429);
    expect(await res.text()).toBe("Too many requests. Wait a minute and try again.");
    expect(res.headers.get("retry-after")).toBe("60");
    expect((await post(t, png() as Uint8Array<ArrayBuffer>, { authorization: `Bearer ${key}`, "content-type": "image/png", "x-forwarded-for": "5.6.7.8" })).status).toBe(200);
  });

  test("/upload is limited per key", async () => {
    const { t, key } = await setup();
    await fill(t, `upload:key:${await sha256Hex(key)}`, UPLOAD_LIMITS.key);
    expect((await send(t, key)).status).toBe(429);
  });

  test("a request with no x-forwarded-for counts as \"unknown\"", async () => {
    const { t, key } = await setup();
    await send(t, key);
    expect(await t.run(async (ctx) => (await ctx.db.query("rateLimits").collect()).map((r) => r.key))).toContain("upload:ip:unknown");
  });

  test("/siri/ask is limited per client IP and per key, and refuses a huge body", async () => {
    const { t, key } = await setup();
    const ask = (headers: Record<string, string> = {}, body = JSON.stringify({ key, q: "when" })) =>
      t.fetch("/siri/ask", { method: "POST", headers: { "content-type": "application/json", ...headers }, body });
    expect((await ask({ "x-forwarded-for": "9.9.9.9" })).status).toBe(200);
    await fill(t, "siri:ip:9.9.9.9", SIRI_LIMITS.ip);
    expect((await ask({ "x-forwarded-for": "9.9.9.9" })).status).toBe(429);
    await fill(t, `siri:key:${await sha256Hex(key)}`, SIRI_LIMITS.key);
    expect((await ask()).status).toBe(429);
    expect((await ask({}, JSON.stringify({ key, q: "a".repeat(20_000) }))).status).toBe(413);
  });
});
