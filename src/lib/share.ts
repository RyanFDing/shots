import { Platform, Share } from "react-native";

export const isAbort = (e: unknown) => (e as { name?: string } | null)?.name === "AbortError";

export type ShareScreenshotInput = {
  uri?: string | null;
  title?: string | null;
  message?: string | null;
};

// uri is optional on purpose: a screenshot with no local file is shared as its reading only.
// Resolves "copied" when the browser had no share sheet and the reading went to the clipboard instead.
export async function shareScreenshot({ uri, title, message }: ShareScreenshotInput): Promise<boolean | "copied"> {
  const text = [title, message].filter((part): part is string => !!part?.trim()).join("\n");
  if (!uri && !text) return false;
  // Browsers without Web Share (desktop Chromium): copy the reading instead of failing.
  if (Platform.OS === "web" && typeof navigator !== "undefined" && typeof navigator.share !== "function") {
    if (!text || typeof navigator.clipboard?.writeText !== "function") return false;
    await navigator.clipboard.writeText(text);
    return "copied";
  }
  const content =
    Platform.OS === "ios" && uri
      ? { url: uri, ...(text ? { message: text } : {}), ...(title ? { title } : {}) }
      : { message: text || uri!, ...(title ? { title } : {}) };
  try {
    const result = await Share.share(content, title ? { subject: title, dialogTitle: title } : undefined);
    return result.action === Share.sharedAction;
  } catch (e) {
    // Closing the browser's share sheet rejects with AbortError. That is the person's choice, not a failure.
    if (isAbort(e)) return false;
    throw e;
  }
}
