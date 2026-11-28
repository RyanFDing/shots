import { Anonymous } from "@convex-dev/auth/providers/Anonymous";
import { ConvexCredentials } from "@convex-dev/auth/providers/ConvexCredentials";
import { convexAuth } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import { internal } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { sha256Hex } from "./lib/hash";
import { envCount } from "./lib/importPlan";
import { checkRateLimit } from "./rateLimit";
import { TOO_MANY_TRIES, USED_OR_REPLACED } from "./recovery";

// An anonymous user has no way to sign back in: the session kept in the phone's keychain is the account.
// Convex Auth ends a session 30 days after sign-in, and after 30 days without use, unless told otherwise.
// Either one would silently hand the phone a new, empty user and strand the library and any paid plan,
// so both limits are set far out. A session created before this change keeps the end date it was given.
const TEN_YEARS_MS = 10 * 365 * 24 * 60 * 60 * 1000;

// New accounts the whole deployment accepts per hour (SHOTS_HOURLY_SIGNUPS). Past it, sign-in says so plainly.
export const HOURLY_SIGNUPS = 200;
export const SIGNUPS_BUSY = "Shots is busy right now. Try again in a few minutes.";
const HOUR = 60 * 60 * 1000;

// signIn("recovery", { code }) on another device signs it in as the person who made the code (recovery.ts).
// The code works once. The errors are ConvexErrors so their plain sentence reaches the app.
const Recovery = ConvexCredentials<DataModel>({
  id: "recovery",
  authorize: async (params, ctx) => {
    const code = typeof params.code === "string" ? params.code.trim() : "";
    const result = await ctx.runMutation(internal.recovery.redeem, { codeHash: code === "" ? "" : await sha256Hex(code) });
    if (result.limited) throw new ConvexError(TOO_MANY_TRIES);
    if (result.userId === null) throw new ConvexError(USED_OR_REPLACED);
    return { userId: result.userId };
  },
});

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [Anonymous, Recovery],
  session: { totalDurationMs: TEN_YEARS_MS, inactiveDurationMs: TEN_YEARS_MS },
  callbacks: {
    async afterUserCreatedOrUpdated(ctx, { userId, existingUserId }) {
      if (existingUserId) return;
      // Every new account gets its own allowance of reads and questions, so sign-ups are bounded for the whole
      // deployment: a script making accounts in a loop cannot use up the global daily caps for everyone.
      // A refusal throws, which undoes the new user in the same transaction.
      if (!(await checkRateLimit(ctx, "signup:all", envCount(process.env.SHOTS_HOURLY_SIGNUPS, HOURLY_SIGNUPS), HOUR)).ok)
        throw new ConvexError(SIGNUPS_BUSY);
      await ctx.db.patch(userId, { plan: "free", createdAt: Date.now() });
    },
  },
});
