/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

// Shots with no SUPERMEMORY_API_KEY: nothing may call Supermemory, and Ask searches Convex instead.
const supermemory = vi.fn();
vi.mock("./lib/memoryClient", () => ({
  addMemory: (...a: unknown[]) => supermemory("add", ...a),
  searchMemory: (...a: unknown[]) => supermemory("search", ...a),
  removeDocuments: (...a: unknown[]) => supermemory("removeDocuments", ...a),
  removeNamespace: (...a: unknown[]) => supermemory("removeNamespace", ...a),
}));
const model = vi.fn();
vi.mock("./lib/llm", () => ({ askModel: (...a: unknown[]) => model(...a), todosFromText: vi.fn() }));

const modules = import.meta.glob("./**/*.ts");
const errors = vi.fn();

beforeEach(() => {
  vi.stubEnv("SUPERMEMORY_API_KEY", "");
  supermemory.mockReset();
  model.mockReset();
  errors.mockReset();
  vi.spyOn(console, "error").mockImplementation((...a: unknown[]) => errors(...a));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function setup() {
  const t = convexTest(schema, modules);
  const userId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
  const otherId = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
  const shot = (owner: typeof userId, title: string, summary: string, text: string, readAt: number) =>
    t.run(async (ctx) => {
      const id = await ctx.db.insert("screenshots", {
        userId: owner,
        deviceAssetId: title,
        storageId: await ctx.storage.store(new Blob(["x"])),
        takenAt: readAt,
        status: "ready",
        title,
        summary,
        readAt,
      });
      await ctx.db.insert("screenshotTexts", { screenshotId: id, userId: owner, text });
      return id;
    });
  return { t, userId, otherId, shot, me: t.withIdentity({ subject: `${userId}|s` }) };
}

describe("Ask without Supermemory", () => {
  test("answers with sources from Convex search, and never touches Supermemory", async () => {
    const { me, userId, otherId, shot } = await setup();
    const bill = await shot(userId, "Power bill", "A Brightside bill", "BRIGHTSIDE POWER amount due 84.20 due November 16", 1);
    for (let i = 0; i < 4; i++) await shot(userId, `Later ${i}`, "Something else", "nothing here", 10 + i);
    await shot(otherId, "Their bill", "Someone else's bill", "BRIGHTSIDE POWER secret", 2);
    model.mockResolvedValue({ found: true, answer: "It is due November 16.", sourceIds: [bill] });

    const res = await me.action(api.ask.ask, { question: "when is the brightside power bill due" });

    expect(res).toMatchObject({ answer: "It is due November 16.", found: true });
    expect(res.sources.map((s) => s.screenshotId)).toEqual([bill]);
    const prompt: string = model.mock.calls[0][1];
    expect(prompt).toContain(`Memory search results:\n[id ${bill}] Power bill.`);
    expect(prompt).not.toContain("secret");
    expect(supermemory).not.toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
  });

  test("a match on the summary counts too", async () => {
    const { me, userId, shot } = await setup();
    const flyer = await shot(userId, "Pottery night", "Pottery class sign-up at the studio", "SIGN UP FRIDAY", 1);
    model.mockResolvedValue({ found: false, answer: "", sourceIds: [] });
    await me.action(api.ask.ask, { question: "pottery" });
    expect(model.mock.calls[0][1]).toContain(`Memory search results:\n[id ${flyer}] Pottery night.`);
  });

  test("the search leaves out hidden and unread screenshots, and a long question still works", async () => {
    const { t, userId, shot } = await setup();
    const hidden = await shot(userId, "Hidden", "x", "alpha", 1);
    await t.run((ctx) => ctx.db.patch(hidden, { hidden: true }));
    const unread = await shot(userId, "Unread", "x", "alpha", 2);
    await t.run((ctx) => ctx.db.patch(unread, { status: "uploaded" }));
    const kept = await shot(userId, "Kept", "x", "alpha", 3);
    const hits = await t.query(internal.askData.search, { userId, query: `alpha ${"word ".repeat(100)}` });
    expect(hits.map((h) => h.screenshotId)).toEqual([kept]);
  });

  test("a screenshot read without the key is ready and not stored in memory", async () => {
    const reply = { title: "Bill", text: "Due Nov 16", summary: "A bill", category: "money", reason: "r", dates: [], importance: 3, reactionKey: "money_02" };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ output_text: JSON.stringify(reply) }))));
    const { t, userId } = await setup();
    const id = await t.run(async (ctx) =>
      ctx.db.insert("screenshots", { userId, deviceAssetId: "a", storageId: await ctx.storage.store(new Blob(["x"])), takenAt: 1, status: "processing", startedAt: Date.now() }),
    );
    await t.action(internal.extract.run, { screenshotId: id });
    expect((await t.run((ctx) => ctx.db.get(id)))?.status).toBe("ready");
    await t.action(internal.memory.store, { screenshotId: id, userId, title: "t", summary: "s", text: "x", category: "money", dates: [] });
    expect(supermemory).not.toHaveBeenCalled();
  });

  test("removing one screenshot and deleting everything never call Supermemory", async () => {
    vi.useFakeTimers();
    try {
      const { t, me, userId, shot } = await setup();
      const a = await shot(userId, "A", "a", "a", 1);
      await shot(userId, "B", "b", "b", 2);
      await me.mutation(api.shots.remove, { id: a });
      await me.mutation(api.shots.removeAll, {});
      await t.finishAllScheduledFunctions(vi.runAllTimers);
      expect(supermemory).not.toHaveBeenCalled();
      expect(errors).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
