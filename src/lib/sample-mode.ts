// Sample mode is a web-only way to try Shots on fictional screenshots (see sample-mode.web.ts).
// The iPhone app never runs it: demo builds use DEV_TOOLS instead.
export const NO_BACKEND = !process.env.EXPO_PUBLIC_CONVEX_URL;
export const SAMPLE_MODE = false;
export const SAMPLE_MODE_AVAILABLE = false;
export function enterSampleMode() {}
export function leaveSampleMode() {}
export function leaveSampleModeForRecovery(_code: string) {}
