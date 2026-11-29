/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { TOO_MANY_QUESTIONS } from "./askData";

// Questions are paid model calls, so they have their own daily caps, per person and for everyone.
vi.mock("./lib/memoryClient", () => ({ addMemory: vi.fn(), searchMemory: vi.fn(async () => []), removeDocuments: vi.fn(), removeNamespace: vi.fn() }));
const model = vi.fn();
vi.mock("./lib/llm", () => ({ askModel: (...a: unknown[]) => model(...a), todosFromText: vi.fn() }));
const modules = import.meta.glob("./**/*.ts");

beforeEach(() => {
  vi.stubEnv("SUPERMEMORY_API_KEY", "");
  model.mockReset();
  model.mockResolvedValue({ answer: "Nov 20.", found: false, sourceIds: [] });
});
afterEach(() => vi.unstubAllEnvs());

async function user(t: ReturnType<typeof convexTest>) {
  const id = await t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
  return t.withIdentity({ subject: `${id}|s` });
}

describe("question caps", () => {
  test("a person gets SHOTS_DAILY_QUESTIONS answers a day, then a plain sentence and no model call", async () => {
    vi.stubEnv("SHOTS_DAILY_QUESTIONS", "2");
    const t = convexTest(schema, modules);
    const me = await user(t);
    await me.action(api.ask.ask, { question: "one" });
    await me.action(api.ask.ask, { question: "two" });
    const third = await me.action(api.ask.ask, { question: "three" });
    expect(third.answer).toBe(TOO_MANY_QUESTIONS);
    expect(third.found).toBe(false);
    expect(model).toHaveBeenCalledTimes(2);
    // Someone else still has their own allowance.
    const other = await user(t);
    expect((await other.action(api.ask.ask, { question: "hi" })).answer).not.toBe(TOO_MANY_QUESTIONS);
  });

  test("the whole deployment stops at SHOTS_GLOBAL_DAILY_QUESTIONS", async () => {
    vi.stubEnv("SHOTS_GLOBAL_DAILY_QUESTIONS", "1");
    vi.stubEnv("SHOTS_NEWCOMER_PERCENT", "100"); // both test users are newcomers; half of 1 rounds down to 0, which now allows none
    const t = convexTest(schema, modules);
    await (await user(t)).action(api.ask.ask, { question: "first" });
    const second = await (await user(t)).action(api.ask.ask, { question: "second" });
    expect(second.answer).toBe(TOO_MANY_QUESTIONS);
    expect(model).toHaveBeenCalledTimes(1);
  });
  test("a person past their own limit doesn't use up everyone's (docs/SECURITY.md pass 2)", async () => {
    vi.stubEnv("SHOTS_DAILY_QUESTIONS", "1");
    vi.stubEnv("SHOTS_GLOBAL_DAILY_QUESTIONS", "3");
    // Every account here is under a day old; give newcomers the whole cap so this tests the global one (newcomers.test.ts).
    vi.stubEnv("SHOTS_NEWCOMER_PERCENT", "100");
    const t = convexTest(schema, modules);
    const greedy = await user(t);
    for (let i = 0; i < 10; i++) await greedy.action(api.ask.ask, { question: `q${i}` });
    // Only the one allowed question counted toward the shared 3, so two other people still get answers.
    const a = await user(t);
    const b = await user(t);
    expect((await a.action(api.ask.ask, { question: "hi" })).answer).not.toBe(TOO_MANY_QUESTIONS);
    expect((await b.action(api.ask.ask, { question: "hi" })).answer).not.toBe(TOO_MANY_QUESTIONS);
  });
});
