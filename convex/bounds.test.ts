/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { cleanOffset } from "./lib/time";
import { clientIp } from "./lib/http";

const modules = import.meta.glob("./**/*.ts");

beforeEach(() => vi.stubEnv("WHOP_WEBHOOK_SECRET", "ws_testsecret123"));
afterEach(() => vi.unstubAllEnvs());

async function setup() {
  const t = convexTest(schema, modules);
  const userId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true, plan: "free" }));
  return { t, me: t.withIdentity({ subject: `${userId}|s` }) };
}

describe("bounded arguments", () => {
  test("cleanOffset", () => {
    expect(cleanOffset(NaN)).toBe(0);
    expect(cleanOffset(Infinity)).toBe(0);
    expect(cleanOffset(1e12)).toBe(840);
    expect(cleanOffset(-1e12)).toBe(-840);
    expect(cleanOffset(480.4)).toBe(480);
    expect(cleanOffset(-720)).toBe(-720);
  });

  test("today.get and appOpened accept NaN and huge offsets", async () => {
    const { me } = await setup();
    for (const tz of [NaN, 1e12]) {
      const r = await me.query(api.today.get, { tzOffsetMinutes: tz });
      expect(r.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      await me.mutation(api.today.appOpened, { tzOffsetMinutes: tz, timeZone: "x".repeat(100) });
    }
  });

  test("reminders.upcoming accepts NaN", async () => {
    const { me } = await setup();
    expect(await me.query(api.reminders.upcoming, { after: NaN })).toEqual([]);
  });

  test("rooms.recent with NaN returns nothing", async () => {
    const { me } = await setup();
    expect(await me.query(api.rooms.recent, { limit: NaN })).toEqual([]);
  });

  test("rooms.page caps numItems at 100", async () => {
    const { t, me } = await setup();
    const userId = (await t.run((ctx) => ctx.db.query("users").first()))!._id;
    await t.run(async (ctx) => {
      const storageId = await ctx.storage.store(new Blob(["x"]));
      for (let i = 0; i < 120; i++) await ctx.db.insert("screenshots", { userId, storageId, takenAt: i, status: "ready", deviceAssetId: `d${i}` } as any);
    });
    const r = await me.query(api.rooms.page, { paginationOpts: { numItems: 10000, cursor: null } });
    expect(r.page.length).toBeLessThanOrEqual(100);
    expect(r.page.length).toBeGreaterThan(0);
  });

  test("whop webhook refuses a 100 KB body with 413", async () => {
    const { t } = await setup();
    const res = await t.fetch("/whop", { method: "POST", body: "x".repeat(100 * 1024) });
    expect(res.status).toBe(413);
  });
});

describe("screenshot ids and times", () => {
  const store = (t: ReturnType<typeof convexTest>) => t.run((ctx) => ctx.storage.store(new Blob(["x"], { type: "image/png" })));

  test("unknownDeviceAssetIds refuses more than 500 ids and skips ids over 200 characters", async () => {
    const { me } = await setup();
    await expect(me.query(api.screenshots.unknownDeviceAssetIds, { deviceAssetIds: Array.from({ length: 501 }, (_, i) => `a${i}`) })).rejects.toThrow(/At most 500/);
    expect(await me.query(api.screenshots.unknownDeviceAssetIds, { deviceAssetIds: ["ok", "x".repeat(201)] })).toEqual(["ok"]);
  });

  test("add refuses an empty or over-long id and deletes the upload", async () => {
    const { t, me } = await setup();
    for (const deviceAssetId of ["", "x".repeat(201)]) {
      expect(await me.mutation(api.screenshots.add, { deviceAssetId, storageId: await store(t), takenAt: 1 })).toEqual({ kind: "refused" });
    }
    expect(await t.run((ctx) => ctx.db.system.query("_storage").collect())).toHaveLength(0);
  });

  test("a takenAt that isn't a real time becomes now, marked unknown", async () => {
    const { t, me } = await setup();
    for (const takenAt of [NaN, Infinity, -5, Date.now() + 400 * 24 * 3600 * 1000]) {
      const r = await me.mutation(api.screenshots.add, { deviceAssetId: crypto.randomUUID(), storageId: await store(t), takenAt });
      expect(r.kind).toBe("added");
    }
    const rows = await t.run((ctx) => ctx.db.query("screenshots").collect());
    expect(rows.every((r) => Number.isFinite(r.takenAt) && r.takenAt >= 0 && r.takenAtUnknown === true)).toBe(true);
  });
});

describe("client address", () => {
  const req = (xff: string) => new Request("https://x.test/upload", { headers: { "x-forwarded-for": xff } });
  test("the first x-forwarded-for entry by default; SHOTS_CLIENT_IP_ENTRY=last takes the one the edge added", () => {
    expect(clientIp(req("1.2.3.4, 203.0.113.7"))).toBe("1.2.3.4");
    vi.stubEnv("SHOTS_CLIENT_IP_ENTRY", "last");
    expect(clientIp(req("1.2.3.4, 203.0.113.7"))).toBe("203.0.113.7");
    expect(clientIp(req("203.0.113.7"))).toBe("203.0.113.7");
    expect(clientIp(req("1.2.3.4, <script>"))).toBe("unknown");
    vi.unstubAllEnvs();
  });
});
