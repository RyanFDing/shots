import { buildIcs, mailtoUrl, safeEventTitle, smsUrl } from "../calendar-links";
import { downloadText } from "../download";
import type { ActStep } from "./types";

export type EffectResult = "done" | "opened" | "fallback";
export type EffectEdit = { body?: string; subject?: string };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const PHONE = /^\+?[\d\s().-]{7,}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HOUR = 3600000;

const onIOS = () => process.env.EXPO_OS === "ios";
const onWeb = () => process.env.EXPO_OS === "web";
const ua = () => (typeof navigator === "undefined" ? "" : navigator.userAgent);
const onPhone = () => /iPhone|Android/i.test(ua());

// Web: the browser hands the draft to the phone's own apps; nothing is sent from here.
function openLink(url: string): EffectResult {
  window.location.href = url;
  return "opened";
}

export function parseEventWhen(when: string, now: Date = new Date()): Date | null {
  const year = /\b(20\d{2})\b/.exec(when)?.[1];
  const m = /\b([A-Za-z]{3})[a-z]*\.? (\d{1,2})\b[^\d]*(\d{1,2})(?::(\d{2}))?\s?([AP]M)\b/i.exec(when.replace(/\b20\d{2}\b/, ""));
  if (!m) return null;
  const month = MONTHS.indexOf(m[1].toLowerCase());
  if (month < 0) return null;
  const hour = (+m[3] % 12) + (m[5][0].toUpperCase() === "P" ? 12 : 0);
  const start = new Date(year ? +year : now.getFullYear(), month, +m[2], hour, m[4] ? +m[4] : 0);
  if (!year && start.getTime() < now.getTime() - 12 * HOUR) start.setFullYear(start.getFullYear() + 1);
  return start;
}

async function sendText(to: string, body: string): Promise<EffectResult> {
  const SMS = await import("expo-sms");
  if (!(await SMS.isAvailableAsync())) return "fallback";
  const { result } = await SMS.sendSMSAsync(PHONE.test(to.trim()) ? [to.trim()] : [], body);
  return result === "sent" ? "done" : "opened";
}

async function sendMail(to: string, subject: string, body: string): Promise<EffectResult> {
  const recipients = EMAIL.test(to.trim()) ? [to.trim()] : [];
  const Mail = await import("expo-mail-composer");
  if (await Mail.isAvailableAsync()) {
    const { status } = await Mail.composeAsync({ recipients, subject, body });
    // Only SENT counts: a draft saved in Mail was not sent, and "done" makes the screen say "Mail says it was sent."
    return onIOS() && status === Mail.MailComposerStatus.SENT ? "done" : "opened";
  }
  const { openURL } = await import("expo-linking");
  await openURL("mailto:" + recipients.join(",") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body));
  return "opened";
}

async function addEvent(step: Extract<ActStep, { kind: "calendar" }>): Promise<EffectResult> {
  const start = parseEventWhen(step.when);
  if (!start) return "fallback";
  if (onWeb()) {
    downloadText(
      "event.ics",
      buildIcs({
        title: safeEventTitle(step.title),
        start,
        end: new Date(start.getTime() + HOUR),
        location: step.where,
        notes: step.leaveBy ? "Leave by " + step.leaveBy + ". This is an estimate, not a route time." : undefined,
      }),
    );
    return "opened";
  }
  const Calendar = await import("expo-calendar");
  const { granted } = await Calendar.requestCalendarPermissions();
  if (!granted) return "fallback";
  const calendar = onIOS() ? Calendar.getDefaultCalendarSync() : (await Calendar.getCalendars()).find((c) => c.allowsModifications);
  if (!calendar) return "fallback";
  const created = await calendar.createEvent({
    title: step.title,
    startDate: start,
    endDate: new Date(start.getTime() + HOUR),
    location: step.where,
    notes: step.leaveBy ? "Leave by " + step.leaveBy + ". This is an estimate, not a route time." : undefined,
  });
  return created?.id ? "done" : "fallback";
}

export async function runEffect(step: ActStep, edit: EffectEdit = {}): Promise<EffectResult> {
  try {
    if (onWeb()) {
      if (step.kind === "draft-message") return openLink(smsUrl(PHONE.test(step.to.trim()) ? step.to.trim() : "", edit.body ?? step.body, /iPhone|iPad|iPod/i.test(ua())));
      if (step.kind === "email-draft") return openLink(mailtoUrl(EMAIL.test(step.to.trim()) ? step.to.trim() : "", edit.subject ?? step.subject, edit.body ?? step.body));
    }
    if (step.kind === "draft-message") return await sendText(step.to, edit.body ?? step.body);
    if (step.kind === "email-draft") return await sendMail(step.to, edit.subject ?? step.subject, edit.body ?? step.body);
    if (step.kind === "calendar") return await addEvent(step);
    return "fallback";
  } catch {
    return "fallback";
  }
}

export async function effectLabel(step: ActStep): Promise<string | null> {
  try {
    if (onWeb()) {
      if (step.kind === "draft-message") return onPhone() ? "Open in Messages" : null;
      if (step.kind === "email-draft") return "Open in Mail";
      return step.kind === "calendar" ? "Add to Calendar" : null;
    }
    if (step.kind === "draft-message") return (await (await import("expo-sms")).isAvailableAsync()) ? "Open in Messages" : null;
    // With no account in Mail, runEffect opens a mailto: link (the default mail app), as the web does, so the
    // button is still offered. Null only when the module itself is missing.
    if (step.kind === "email-draft") {
      await (await import("expo-mail-composer")).isAvailableAsync(); // throws when the module is missing
      return "Open in Mail";
    }
    if (step.kind === "calendar") {
      const { status, canAskAgain } = await (await import("expo-calendar")).getCalendarPermissions();
      return status === "denied" && !canAskAgain ? null : "Add to Calendar";
    }
    return null;
  } catch {
    return null;
  }
}

export function realEffectEnd(step: ActStep | undefined, result: EffectResult | undefined): { title: string; body: string } | null {
  if (!step || !result || result === "fallback") return null;
  if (step.kind === "calendar" && onWeb()) return { title: "Calendar file ready.", body: "Open it, then tap Add to save the event. Nothing is saved until you do." };
  if (step.kind === "calendar") return { title: "Added to your calendar.", body: "Your calendar saved it." };
  const app = step.kind === "email-draft" ? "Mail" : "Messages";
  return { title: "Opened in " + app + ".", body: result === "done" ? app + " says it was sent." : "Shots can't see whether you sent it." };
}

export function confirmNote(step: ActStep): string | null {
  if (step.kind === "draft-message") return "Messages opens with this ready. Nothing is sent until you press Send.";
  if (step.kind === "email-draft") return "Mail opens with this ready. Nothing is sent until you press Send.";
  if (step.kind === "calendar" && onWeb()) return "Shots makes a calendar file for this event. Nothing is saved until you add it.";
  if (step.kind === "calendar") return "Shots asks for calendar access first. If you allow it, this event is added.";
  return null;
}
