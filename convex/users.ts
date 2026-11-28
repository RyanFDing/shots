import { getAuthUserId } from "@convex-dev/auth/server";
import { query } from "./_generated/server";

export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get(userId);
    if (user === null) return null;
    return {
      _id: user._id,
      isAnonymous: user.isAnonymous ?? false,
      plan: user.plan ?? "free",
      // Set when the 30-day sweep cleared an abandoned library (convex/retention.ts), so the app can say so.
      libraryClearedAt: user.libraryClearedAt ?? null,
    };
  },
});
