// Small helpers shared by the public HTTP routes (/siri/ask, /upload).

export const text = (body: string, status = 200, headers: Record<string, string> = {}) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", ...headers } });

// The caller's address as the first entry of x-forwarded-for, or "unknown" when there is none.
export const clientIp = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";

// A key as a Shortcut may send it: with spaces, a newline or quotes around it.
export const cleanKey = (raw: string) => raw.replace(/[\s"'‘’“”]/g, "");
export const bearerKey = (req: Request) => cleanKey(/^Bearer\s+(.+)$/i.exec(req.headers.get("authorization") ?? "")?.[1] ?? "");

export const TOO_MANY = "Too many requests. Wait a minute and try again.";
export const retryAfter = (ms: number) => ({ "Retry-After": String(Math.max(1, Math.ceil(ms / 1000))) });

// The body, or null when it is larger than `max` bytes. A Content-Length over the limit is refused before
// anything is read; a body without one is read only until it passes the limit.
export async function readLimited(req: Request, max: number): Promise<Uint8Array | null> {
  const declared = Number(req.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > max) return null;
  if (req.body === null) return new Uint8Array(0);
  const reader = req.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.byteLength;
  }
  return out;
}
