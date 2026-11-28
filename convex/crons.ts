import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Deletes uploaded files that no screenshot uses (screenshots.sweepUploads). The sweep looks back three hours,
// so every file is looked at several times before it leaves the window.
crons.interval("sweep unused uploads", { minutes: 30 }, internal.screenshots.sweepUploads, {});

export default crons;
