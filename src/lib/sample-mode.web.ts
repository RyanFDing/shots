// Sample mode: the web app runs entirely in the browser on the 24 fictional screenshots in demo-screenshots/,
// with their precomputed readings. It is decided once per page load, so sample data and a real library are
// never on screen together: entering or leaving reloads the app.
// It is on when the build has no backend, or after the visitor chooses "Try it with sample screenshots".

export const NO_BACKEND = !process.env.EXPO_PUBLIC_CONVEX_URL;
export const SAMPLE_MODE_AVAILABLE = true;

const KEY = "shots.sample";

function chosen(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

// ?sample=1 covers a browser that blocks storage, for that one page load.
const inAddress = () => typeof location !== "undefined" && new URLSearchParams(location.search).get("sample") === "1";

export const SAMPLE_MODE = NO_BACKEND || chosen() || inAddress();

// The app's root on this site, so a reload lands inside the base path (/shots on GitHub Pages).
function appRoot(): string {
  const base = (process.env.EXPO_BASE_URL ?? "").replace(/\/+$/, "");
  return `${base}/`;
}

export function enterSampleMode() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // Storage blocked: sample mode still starts, but only for this page load.
  }
  window.location.assign(`${appRoot()}today${chosen() ? "" : "?sample=1"}`);
}

// Leaving sample mode goes straight to the import step (docs/PRO-BAR.md gap 14), on a fresh page load.
export function leaveSampleMode() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing stored, nothing to clear.
  }
  window.location.assign(`${appRoot()}bring`);
}

// A recovery link opened in a browser that once tried the sample: leave sample mode and reload to the same
// /recover#code, so the code is never lost. Returns after the navigation starts.
export function leaveSampleModeForRecovery(code: string) {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing stored, nothing to clear.
  }
  window.location.replace(`${appRoot()}recover#${code}`);
}
