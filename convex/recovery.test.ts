/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import { RECOVERY_LIMIT, USED_OR_REPLACED } from "./recovery";
import schema from "./schema";

vi.mock("./lib/memoryClient", () => ({ addMemory: vi.fn(), searchMemory: vi.fn(), removeDocuments: vi.fn(), removeNamespace: vi.fn() }));
const modules = import.meta.glob("./**/*.ts");

// Signing in issues a real token, which needs the deployment's signing key. A fresh one is made for the tests.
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
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

async function setup() {
  const t = convexTest(schema, modules);
  const userId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
  const me = t.withIdentity({ subject: `${userId}|s` });
  return { t, userId, me };
}

// What another device does with the link: signIn("recovery", { code }). Returns the user its token is for.
async function signInWith(t: ReturnType<typeof convexTest>, code: string) {
  const res = (await t.action(api.auth.signIn, { provider: "recovery", params: { code } })) as { tokens?: { token: string } | null };
  const token = res.tokens?.token;
  if (!token) return null;
  const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  return String(payload.sub).split("|")[0];
}

describe("the other-device link", () => {
  test("signing in with the code gives the same account, and the code works once", async () => {
    const { t, me, userId } = await setup();
    const { code } = await me.action(api.recovery.create, {});
    expect(code).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(await signInWith(t, code)).toBe(userId);
    expect(await t.run(async (ctx) => (await ctx.db.query("authSessions").collect()).map((s) => s.userId))).toEqual([userId]);
    await expect(signInWith(t, code)).rejects.toThrow(USED_OR_REPLACED);
    // The device that used the link is now signed in to this library, and Settings says so.
    expect(await me.query(api.recovery.status, {})).toEqual({ exists: false, since: null, otherDevices: 1 });
  });

  test("only the hash is stored, and status never shows the code", async () => {
    const { t, me } = await setup();
    const { code } = await me.action(api.recovery.create, {});
    const rows = await t.run((ctx) => ctx.db.query("recoveryCodes").collect());
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain(code);
    const status = await me.query(api.recovery.status, {});
    expect(status.exists).toBe(true);
    expect(status.since).toBeTypeOf("number");
    expect(JSON.stringify(status)).not.toContain(code);
  });

  test("making a new code ends the old one", async () => {
    const { t, me, userId } = await setup();
    const { code: old } = await me.action(api.recovery.create, {});
    const { code } = await me.action(api.recovery.create, {});
    await expect(signInWith(t, old)).rejects.toThrow(USED_OR_REPLACED);
    expect(await signInWith(t, code)).toBe(userId);
  });

  test("revoke ends the code", async () => {
    const { t, me } = await setup();
    const { code } = await me.action(api.recovery.create, {});
    await me.mutation(api.recovery.revoke, {});
    await expect(signInWith(t, code)).rejects.toThrow(USED_OR_REPLACED);
  });

  test("a wrong or empty code fails and signs nobody in", async () => {
    const { t, me } = await setup();
    await me.action(api.recovery.create, {});
    await expect(signInWith(t, "not-a-real-code")).rejects.toThrow(USED_OR_REPLACED);
    await expect(signInWith(t, "")).rejects.toThrow(USED_OR_REPLACED);
    expect(await t.run(async (ctx) => (await ctx.db.query("authSessions").collect()).length)).toBe(0);
    // A wrong try does not use up the real code.
    expect((await me.query(api.recovery.status, {})).exists).toBe(true);
  });

  test("wrong codes are limited per minute across the deployment, the limit lifts after a minute, and a real code always works", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.UTC(2026, 10, 28, 12));
    const { t, me, userId } = await setup();
    const { code } = await me.action(api.recovery.create, {});
    for (let i = 0; i < RECOVERY_LIMIT.limit; i++) await expect(signInWith(t, `guess-${i}`)).rejects.toThrow(USED_OR_REPLACED);
    await expect(signInWith(t, "guess-again")).rejects.toThrow("Too many tries. Wait a minute and try again.");
    // docs/SECURITY.md L1: a flood of junk doesn't stop a real link.
    expect(await signInWith(t, code)).toBe(userId);
    vi.setSystemTime(Date.now() + RECOVERY_LIMIT.windowMs + 1000);
    await expect(signInWith(t, "guess-later")).rejects.toThrow(USED_OR_REPLACED);
  });

  test("signed out, a code cannot be made, read or revoked", async () => {
    const { t } = await setup();
    await expect(t.action(api.recovery.create, {})).rejects.toThrow("Not signed in");
    await expect(t.query(api.recovery.status, {})).rejects.toThrow("Not signed in");
    await expect(t.mutation(api.recovery.revoke, {})).rejects.toThrow("Not signed in");
  });

  test("delete everything ends the code and the Siri / upload key, and only that person's", async () => {
    const { t, me, userId } = await setup();
    const otherId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
    const other = t.withIdentity({ subject: `${otherId}|s` });
    const { code } = await me.action(api.recovery.create, {});
    await me.action(api.siri.enable, {});
    const { code: theirs } = await other.action(api.recovery.create, {});
    await other.action(api.siri.enable, {});
    await me.mutation(api.shots.removeAll, {});
    const left = await t.run(async (ctx) => ({
      codes: (await ctx.db.query("recoveryCodes").collect()).map((r) => r.userId),
      keys: (await ctx.db.query("siriKeys").collect()).map((r) => r.userId),
    }));
    expect(left).toEqual({ codes: [otherId], keys: [otherId] });
    await expect(signInWith(t, code)).rejects.toThrow(USED_OR_REPLACED);
    expect(await signInWith(t, theirs)).toBe(otherId);
    expect(userId).not.toBe(otherId);
  });
});
