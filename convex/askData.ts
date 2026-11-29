import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, internalQuery } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { MemoryHit } from "./lib/memoryClient";
import { readText } from "./lib/shotText";
import { DAY_MS, envCount } from "./lib/importPlan";
import { checkRateLimit, peekRateLimit } from "./rateLimit";
import { globalWindowStart, isNewAccount, newcomerCap } from "./lib/newcomers";

export type Source = { screenshotId: Doc<"screenshots">["_id"]; title: string | null; imageUrl: string | null };

const brief = async (ctx: QueryCtx, r: Doc<"screenshots">) => ({
  id: r._id as string,
  title: r.title ?? "",
  summary: r.summary ?? "",
  text: (await readText(ctx, r)).slice(0, 600),
  dates: (r.dates ?? []).map((d) => `${d.what}: ${d.when}${d.confident ? "" : " (not certain)"}`),
});

const LIBRARY_SIZE = 50;

// The fallback library the ask model sees: the newest ready, unhidden screenshots. Suggestions
// choose from this same set so every chip is answerable. Rows come newest first by takenAt.
export function askLibrary<T extends { status: string; hidden?: boolean }>(rowsNewestFirst: T[]): T[] {
  return rowsNewestFirst.filter((r) => r.status === "ready" && r.hidden !== true).slice(0, LIBRARY_SIZE);
}

// hitIds are screenshot ids that a memory search returned. liveHitIds are the ones that are still this user's
// readable screenshots: memory can lag behind a delete, and its results must not bring a removed screenshot back.
export const context = internalQuery({
  args: { userId: v.id("users"), hitIds: v.optional(v.array(v.string())) },
  handler: async (ctx, { userId, hitIds }) => {
    const rows = await ctx.db
      .query("screenshots")
      .withIndex("by_user_takenAt", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
    const ready = askLibrary(rows);
    const library = await Promise.all(ready.map((r) => brief(ctx, r)));
    const byId = new Map(library.map((b) => [b.id, b]));
    const recent = [...ready]
      .sort((a, b) => (b.readAt ?? b._creationTime) - (a.readAt ?? a._creationTime))
      .slice(0, 3)
      .map((r) => byId.get(r._id)!);
    const liveHitIds: string[] = [];
    for (const raw of new Set(hitIds ?? [])) {
      const id = ctx.db.normalizeId("screenshots", raw);
      const row = id === null ? null : await ctx.db.get(id);
      if (row !== null && row.userId === userId && row.status === "ready" && row.hidden !== true) liveHitIds.push(raw);
    }
    const user = await ctx.db.get(userId);
    return { recent, library, liveHitIds, timeZone: user?.timeZone ?? null };
  },
});

// Convex's search allows at most this many terms in a query; the rest of a long question is left out.
const SEARCH_TERMS = 16;
const SEARCH_HITS = 8;

// Ask's search when Supermemory is not set up: the person's screenshots whose text or summary match the question,
// best first, shaped like memory search results so answerQuestion treats both the same.
export const search = internalQuery({
  args: { userId: v.id("users"), query: v.string() },
  handler: async (ctx, { userId, query }): Promise<MemoryHit[]> => {
    const terms = query.split(/\s+/).filter(Boolean).slice(0, SEARCH_TERMS).join(" ");
    if (terms === "") return [];
    const byText = await ctx.db
      .query("screenshotTexts")
      .withSearchIndex("search_text", (q) => q.search("text", terms).eq("userId", userId))
      .take(SEARCH_HITS);
    const bySummary = await ctx.db
      .query("screenshots")
      .withSearchIndex("search_summary", (q) => q.search("summary", terms).eq("userId", userId))
      .take(SEARCH_HITS);
    const hits: MemoryHit[] = [];
    const seen = new Set<string>();
    for (const id of [...byText.map((r) => r.screenshotId), ...bySummary.map((r) => r._id)]) {
      if (seen.has(id) || hits.length >= SEARCH_HITS) continue;
      seen.add(id);
      const row = await ctx.db.get(id);
      if (row === null || row.userId !== userId || row.status !== "ready" || row.hidden === true) continue;
      const b = await brief(ctx, row);
      hits.push({ text: `${b.title}. ${b.summary}${b.dates.length ? ` Dates: ${b.dates.join("; ")}.` : ""} Text: ${b.text}`, screenshotId: id, kind: "screenshot" });
    }
    return hits;
  },
});

export async function toSources(ctx: QueryCtx, userId: string, ids: string[]): Promise<Source[]> {
  const out: Source[] = [];
  for (const raw of new Set(ids)) {
    const id = ctx.db.normalizeId("screenshots", raw);
    if (id === null) continue;
    const row = await ctx.db.get(id);
    if (row === null || row.userId !== userId) continue;
    out.push({ screenshotId: id, title: row.title ?? null, imageUrl: await ctx.storage.getUrl(row.storageId) });
  }
  return out;
}

// Only screenshots that exist and belong to this user come back.
export const sources = internalQuery({
  args: { userId: v.id("users"), ids: v.array(v.string()) },
  handler: async (ctx, { userId, ids }) => await toSources(ctx, userId, ids),
});

export const save = internalMutation({
  args: {
    userId: v.id("users"),
    question: v.string(),
    answer: v.string(),
    found: v.boolean(),
    sourceScreenshotIds: v.array(v.id("screenshots")),
  },
  handler: async (ctx, { sourceScreenshotIds, ...rest }) =>
    await ctx.db.insert("questions", { ...rest, sourceScreenshotIds, createdAt: Date.now() }),
});

// Every question is a paid model call, and the reading caps do not cover them, so questions have their own:
// per person (SHOTS_DAILY_QUESTIONS, default 50) and for the whole deployment (SHOTS_GLOBAL_DAILY_QUESTIONS,
// default 2000), each per 24-hour window. Both are counted in one transaction before the model is called.
export const DAILY_QUESTIONS = 50;
export const GLOBAL_DAILY_QUESTIONS = 2000;
export const TOO_MANY_QUESTIONS = "That's all the questions Shots can answer for now. Ask again tomorrow.";

export const allowQuestion = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    // Count only when both allow (docs/SECURITY.md pass 2): a person over their own limit doesn't use up the shared
    // budget, and when the shared budget is gone nobody's own allowance is spent on a refusal. One transaction.
    const mine = `ask:${userId}`;
    const myLimit = envCount(process.env.SHOTS_DAILY_QUESTIONS, DAILY_QUESTIONS);
    if (!(await peekRateLimit(ctx, mine, myLimit, DAY_MS))) return false;
    const globalCap = envCount(process.env.SHOTS_GLOBAL_DAILY_QUESTIONS, GLOBAL_DAILY_QUESTIONS);
    // Accounts under a day old also share a pool (lib/newcomers.ts), checked before anything is counted.
    // Its key names the window of ask:all it belongs to, so the pool turns over with the global cap.
    const now = Date.now();
    const newcomer = isNewAccount(await ctx.db.get(userId), now);
    const poolKey = `ask:new:${await globalWindowStart(ctx, "ask:all", DAY_MS, now)}`;
    if (newcomer && !(await peekRateLimit(ctx, poolKey, newcomerCap(globalCap), DAY_MS))) return false;
    const all = await checkRateLimit(ctx, "ask:all", globalCap, DAY_MS);
    if (!all.ok) return false;
    // Counted under the window ask:all is in now (the same one, unless this call just started a new window).
    if (newcomer) await checkRateLimit(ctx, `ask:new:${await globalWindowStart(ctx, "ask:all", DAY_MS, Date.now())}`, newcomerCap(globalCap), DAY_MS);
    return (await checkRateLimit(ctx, mine, myLimit, DAY_MS)).ok;
  },
});
