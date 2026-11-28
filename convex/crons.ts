import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Deletes uploaded files that no screenshot uses (screenshots.sweepUploads). The sweep looks back three hours,
// so every file is looked at several times before it leaves the window.
crons.interval("sweep unused uploads", { minutes: 30 }, internal.screenshots.sweepUploads, {});

// Once a day, deletes anonymous accounts nobody has touched for SHOTS_ANON_RETENTION_DAYS (30). See retention.ts.
crons.daily("delete abandoned anonymous accounts", { hourUTC: 11, minuteUTC: 0 }, internal.retention.sweep, {});

// Once a day, deletes rate-limit rows whose window started more than two days ago, 500 a run (rateLimit.sweep),
// so the table does not keep one row for every caller ever seen.
crons.daily("delete old rate-limit rows", { hourUTC: 11, minuteUTC: 30 }, internal.rateLimit.sweep, {});

export default crons;
