// The "Open Shots on another device" link: <site>/recover#<code>. The code sits after #, so it never reaches a
// server log. Pure, so it is unit tested.

const CODE = /^[A-Za-z0-9_-]{20,}$/;

export function recoveryLink(origin: string, baseUrl: string, code: string): string {
  return `${origin}${baseUrl.replace(/\/+$/, "")}/recover#${code}`;
}

// Accepts the whole link, or just the code. Returns "" when there is nothing that looks like a code.
export function codeFromLink(input: string): string {
  const raw = input.trim();
  const hash = raw.includes("#") ? raw.slice(raw.indexOf("#") + 1) : raw;
  return CODE.test(hash) ? hash : "";
}
