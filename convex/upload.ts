import { v } from "convex/values";
import { internal } from "./_generated/api";
import { httpAction, internalMutation } from "./_generated/server";
import { sha256Hex } from "./lib/hash";
import { TOO_MANY, bearerKey, cleanKey, clientIp, readLimited, retryAfter, text } from "./lib/http";
import { addScreenshot } from "./screenshots";

// POST /upload: an iPhone Shortcut sends a screenshot to Shots without opening the app.
// The key is the person's Siri key (siri.ts): "Authorization: Bearer <key>", or a "key" field in a multipart form.
// Never from the address. The body is the image itself with an image content type, or a multipart form whose
// "image" field is the file. It goes through the same path as the app's screenshots.create, so the same
// duplicate check, removed list and allowance apply.

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
// No HEIC: the vision model can't read it and nothing here converts it, so it would be "Added" and then fail to read.
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
// Per client IP and per key, each a minute. Enough for a Shortcut sending a day's screenshots one after another.
export const UPLOAD_LIMITS = { ip: 120, key: 60, windowMs: 60_000 };

const UNKNOWN_KEY = "Shots doesn't know this key. Make a new Shortcut key in Shots, under Settings, and use that.";
const WRONG_TYPE = "Shots takes JPEG, PNG or WebP images. In your Shortcut, add Convert Image (to JPEG) before this step.";
const TOO_BIG = "That image is too big. Shots takes images up to 10 MB.";

const mediaType = (raw: string | null | undefined) => (raw ?? "").split(";")[0].trim().toLowerCase();

// "on Sunday after 9:14 AM", in the person's own time zone when Shots knows it.
function whenPhrase(ms: number, zone: string | null) {
  const timeZone = zone ?? "UTC";
  const day = new Date(ms).toLocaleDateString("en-US", { timeZone, weekday: "long" });
  const time = new Date(ms).toLocaleTimeString("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
  return `on ${day} after ${time}${zone === null ? " UTC" : ""}`;
}

export const add = internalMutation({
  args: { userId: v.id("users"), deviceAssetId: v.string(), storageId: v.id("_storage"), takenAt: v.number() },
  handler: async (ctx, { userId, ...args }) => {
    const result = await addScreenshot(ctx, userId, args);
    const user = await ctx.db.get(userId);
    return { kind: result.kind, resetsAt: result.kind === "capped" ? result.resetsAt : null, timeZone: user?.timeZone ?? null };
  },
});

export const upload = httpAction(async (ctx, req) => {
  const { windowMs } = UPLOAD_LIMITS;
  const byIp = await ctx.runMutation(internal.rateLimit.hit, { key: `upload:ip:${clientIp(req)}`, limit: UPLOAD_LIMITS.ip, windowMs });
  if (!byIp.ok) return text(TOO_MANY, 429, retryAfter(byIp.retryAfterMs));

  const userFor = async (key: string) =>
    key === "" ? null : await ctx.runQuery(internal.siri.userForKey, { keyHash: await sha256Hex(key) });
  // A key in the header is checked before the body is read, so a wrong key costs no 10 MB read.
  let key = bearerKey(req);
  let userId = await userFor(key);
  if (key !== "" && userId === null) return text(UNKNOWN_KEY, 401);

  const body = await readLimited(req, MAX_UPLOAD_BYTES);
  if (body === null) return text(TOO_BIG, 413);

  const contentType = req.headers.get("content-type") ?? "";
  let image: { bytes: Uint8Array; type: string } | null = null;
  if (mediaType(contentType) === "multipart/form-data") {
    const form = await new Response(body as Uint8Array<ArrayBuffer>, { headers: { "content-type": contentType } }).formData().catch(() => null);
    // Field names matched case-insensitively, as siri.ts does. (React Native's FormData type has no get.)
    const fields = new Map<string, unknown>();
    (form as { forEach(cb: (value: unknown, name: string) => void): void } | null)?.forEach((value, name) => fields.set(name.toLowerCase(), value));
    if (key === "") {
      const field = fields.get("key");
      key = typeof field === "string" ? cleanKey(field) : "";
      userId = await userFor(key);
    }
    const file = fields.get("image");
    if (file instanceof Blob) image = { bytes: new Uint8Array(await file.arrayBuffer()), type: mediaType(file.type) };
  } else {
    image = { bytes: body, type: mediaType(contentType) };
  }
  if (userId === null) return text(UNKNOWN_KEY, 401);

  const keyHash = await sha256Hex(key);
  const byKey = await ctx.runMutation(internal.rateLimit.hit, { key: `upload:key:${keyHash}`, limit: UPLOAD_LIMITS.key, windowMs });
  if (!byKey.ok) return text(TOO_MANY, 429, retryAfter(byKey.retryAfterMs));

  if (image === null || !IMAGE_TYPES.has(image.type)) return text(WRONG_TYPE, 415);
  if (image.bytes.byteLength === 0) return text("That image is empty.", 400);

  // The same image sent twice has the same id, so it is imported once.
  const deviceAssetId = `upload:${await sha256Hex(image.bytes)}`;
  const storageId = await ctx.storage.store(new Blob([image.bytes as Uint8Array<ArrayBuffer>], { type: image.type }));
  const result = await ctx.runMutation(internal.upload.add, { userId, deviceAssetId, storageId, takenAt: Date.now() });
  switch (result.kind) {
    case "added":
      return text("Added to Shots.");
    case "exists":
      return text("Already in Shots.");
    case "removed":
      return text("You removed this one from Shots, so it wasn't added again.");
    case "refused":
      return text(WRONG_TYPE, 415);
    case "capped": {
      const resetsAt = result.resetsAt as number;
      return text(
        `You've added as many screenshots as Shots can read for now. You can add more ${whenPhrase(resetsAt, result.timeZone)}.`,
        429,
        retryAfter(resetsAt - Date.now()),
      );
    }
  }
});
