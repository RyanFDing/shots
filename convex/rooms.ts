import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { category } from "./schema";
import { requireUserId } from "./lib/auth";
import { ROOM_ORDER } from "./lib/handful";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const rows = await ctx.db
      .query("screenshots")
      .withIndex("by_user_takenAt", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
    const ready = rows.filter((r) => r.status === "ready" && r.hidden !== true);
    return await Promise.all(
      ROOM_ORDER.map(async (room) => {
        const mine = ready.filter((r) => (r.category ?? "unsorted") === room);
        const newest = mine[0];
        return {
          category: room,
          count: mine.length,
          newest: newest
            ? {
                _id: newest._id,
                title: newest.title ?? "",
                lineKey: newest.reactionKey ?? null,
                imageUrl: await ctx.storage.getUrl(newest.storageId),
              }
            : null,
        };
      }),
    );
  },
});

// The date a room files a screenshot by: its soonest confident date from today on, else its latest past one, the way
// Today picks (docs/REVIEW-3.md M3). The server has no time zone here, so "today" is the UTC day; at worst a date
// moves a day early or late at the edges.
export function roomDate(dates: Doc<"screenshots">["dates"], now: number) {
  const sure = (dates ?? []).filter((d) => d.confident && /^\d{4}-\d{2}-\d{2}/.test(d.when));
  const today = new Date(now).toISOString().slice(0, 10);
  const ahead = sure.filter((d) => d.when.slice(0, 10) >= today).sort((a, b) => a.when.localeCompare(b.when));
  if (ahead[0]) return ahead[0];
  return sure.sort((a, b) => b.when.localeCompare(a.when))[0] ?? null;
}

export const all = query({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const userId = await requireUserId(ctx);
    const rows = await ctx.db
      .query("screenshots")
      .withIndex("by_user_takenAt", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
    const mine = rows.filter((r) => r.status === "ready" && r.hidden !== true);
    return {
      count: mine.length,
      items: await Promise.all(
        mine.map(async (r) => ({
          _id: r._id,
          title: r.title ?? "",
          // The date a room files it by, and what that date is for ("bill due", "refund completed").
          date: roomDate(r.dates, now)?.when ?? null,
          dateWhat: roomDate(r.dates, now)?.what ?? null,
          imageUrl: await ctx.storage.getUrl(r.storageId),
          lineKey: r.reactionKey ?? null,
          takenAt: r.takenAt,
          category: r.category ?? "unsorted",
        })),
      ),
    };
  },
});

const shape = async (ctx: QueryCtx, r: Doc<"screenshots">) => ({
  _id: r._id,
  title: r.title ?? "",
  date: roomDate(r.dates, Date.now())?.when ?? null,
  // What that date is for, so a room can tell a deadline ("Due soon") from a flight ("Coming up") or a receipt ("Earlier").
  dateWhat: roomDate(r.dates, Date.now())?.what ?? null,
  imageUrl: await ctx.storage.getUrl(r.storageId),
  lineKey: r.reactionKey ?? null,
  takenAt: r.takenAt,
  category: r.category ?? ("unsorted" as const),
});

// The newest ready screenshots, newest first, at most `limit` (and never more than 100).
// For the places that only need what is recent: "recently filed", "new today", and spotting things to act on.
export const recent = query({
  args: { limit: v.number() },
  handler: async (ctx, { limit }) => {
    const userId = await requireUserId(ctx);
    const want = Number.isFinite(limit) ? Math.max(0, Math.min(100, Math.floor(limit))) : 0;
    // The filter runs before the limit. The newest screenshots are often still being read (or failed), and
    // taking the newest few and filtering afterwards could leave nothing even with ready ones just behind them.
    const ready = await ctx.db
      .query("screenshots")
      .withIndex("by_user_takenAt", (q) => q.eq("userId", userId))
      .order("desc")
      .filter((q) => q.and(q.eq(q.field("status"), "ready"), q.neq(q.field("hidden"), true)))
      .take(want);
    return await Promise.all(ready.map((r) => shape(ctx, r)));
  },
});

// One page of ready screenshots, newest first: the whole library, or one room when `category` is given.
// The grids load page by page as the person scrolls, so a large library is never sent to the phone in one piece.
export const page = query({
  args: { paginationOpts: paginationOptsValidator, category: v.optional(category) },
  handler: async (ctx, { paginationOpts, category: room }) => {
    const userId = await requireUserId(ctx);
    const rows = room
      ? ctx.db.query("screenshots").withIndex("by_user_category_takenAt", (q) => q.eq("userId", userId).eq("category", room))
      : ctx.db.query("screenshots").withIndex("by_user_takenAt", (q) => q.eq("userId", userId));
    const result = await rows
      .order("desc")
      .filter((q) => q.and(q.eq(q.field("status"), "ready"), q.neq(q.field("hidden"), true)))
      .paginate({ ...paginationOpts, numItems: Math.max(1, Math.min(100, paginationOpts.numItems || 1)) });
    return { ...result, page: await Promise.all(result.page.map((r) => shape(ctx, r))) };
  },
});
