import { assetUri } from "@/components/remind/fixture";
import { demoById } from "@/components/rooms/demo";
import { DEMO_SHOTS, type DemoShot } from "@/lib/fixtures";
import type { AskResult, Shots } from "./AnswerBlock";
import { isSamBookQuestion } from "./focus";
import { sampleNextAnswer } from "./sampleNext";
import { FLIGHT_LATE_IMAGE, MOM_PIZZA_IMAGE } from "@/lib/act/scenarios/images";
import { dueThisWeek, isFlightDelayQuestion, isMomPizzaQuestion, NOT_IN_SAMPLES, sampleAnswerText, searchSamples } from "./sampleSearch";
import { answerFrom, suggestionsFrom, type SuggestionRow } from "./suggestions";

// Sample-data side of the Ask chips: suggestions and answers drawn from the demo screenshots, never from Convex.
const rows: SuggestionRow[] = DEMO_SHOTS.filter((s) => s.id !== "01-pottery-flyer").map((s) => ({ ...s, readAt: Date.parse(s.savedAt) }));

export const FIXTURE_SUGGESTIONS = suggestionsFrom(rows);

function detail(shot: DemoShot) {
  return {
    _id: shot.id,
    status: "ready",
    title: shot.title,
    summary: shot.summary,
    reason: shot.reason,
    amount: shot.amount ?? null,
    category: shot.room,
    userMoved: false,
    lineKey: null,
    imageUrl: assetUri(shot.image),
    importance: shot.importance,
    // The same saved time Rooms and the screenshot page show for this sample, so "saved Nov 11" agrees everywhere.
    takenAt: demoById(`demo-${shot.id.slice(0, 2)}`)?.takenAt ?? Date.parse(shot.savedAt),
    error: null,
    dates: shot.dates.map((d) => ({ ...d, reminder: null })),
  };
}

// A chip question answers from its own screenshot; the pottery flyer is handled by the caller.
export function fixtureAnswer(question: string): { result: AskResult; shots: Shots } | null {
  if (isSamBookQuestion(question)) {
    const book = DEMO_SHOTS.find((s) => s.id === "11-book-dm");
    if (!book) return null;
    return {
      result: { answer: book.summary.replace(/^Sam recommends/, "Sam recommended"), found: true, sources: [{ screenshotId: book.id as never, title: book.title, imageUrl: assetUri(book.image) }] },
      shots: { [book.id]: detail(book) } as unknown as Shots,
    };
  }
  // "What's due this week?": every sample deadline in the next 7 days, each with its screenshot.
  const due = dueThisWeek(question, DEMO_SHOTS);
  if (due) {
    const shots = due.items.map((d) => DEMO_SHOTS.find((s) => s.id === d.id)!).filter((s, i, a) => a.indexOf(s) === i);
    return {
      result: { answer: due.answer, found: true, sources: shots.map((s) => ({ screenshotId: s.id as never, title: s.title, imageUrl: assetUri(s.image) })) },
      shots: Object.fromEntries(shots.map((s) => [s.id, detail(s)])) as unknown as Shots,
    };
  }
  if (isMomPizzaQuestion(question)) {
    return {
      result: {
        answer: "Mom asked which pizza you want tonight. A reply is drafted. Nothing is sent until you confirm.",
        found: true,
        sources: [{ screenshotId: "mom-pizza" as never, title: "Text from Mom", imageUrl: assetUri(MOM_PIZZA_IMAGE), href: "/act/mom-pizza" }],
      },
      shots: {} as Shots,
    };
  }
  if (isFlightDelayQuestion(question)) {
    return {
      result: {
        answer: "NW 88 to San Francisco is running late. Sample only. Shots doesn't check real flights.",
        found: true,
        sources: [{ screenshotId: "flight-status" as never, title: "Boarding pass", imageUrl: assetUri(FLIGHT_LATE_IMAGE), href: "/act/flight-status" }],
      },
      shots: {} as Shots,
    };
  }
  const hit = answerFrom(question, rows);
  const chip = hit && DEMO_SHOTS.find((s) => s.id === hit.screenshotId);
  // Any other question: search the sample readings themselves, in the browser.
  const found = chip ? null : searchSamples(question, DEMO_SHOTS);
  const shot = chip ?? (found ? DEMO_SHOTS.find((s) => s.id === found.id) : undefined);
  if (!shot) return null;
  return {
    result: { answer: hit && chip ? hit.answer : sampleAnswerText(shot), found: true, sources: [{ screenshotId: shot.id as never, title: shot.title, imageUrl: assetUri(shot.image) }] },
    shots: { [shot.id]: detail(shot) } as unknown as Shots,
  };
}

// An "Ask next" chip about one sample screenshot: answered from that screenshot's own reading, shown with it.
export function fixtureFollowUp(question: string, shotId: string): { result: AskResult; shots: Shots } | null {
  const shot = DEMO_SHOTS.find((s) => s.id === shotId);
  const answer = shot ? sampleNextAnswer(question, shot.id) : null;
  if (!shot || !answer) return null;
  return {
    result: { answer, found: true, sources: [{ screenshotId: shot.id as never, title: shot.title, imageUrl: assetUri(shot.image) }] },
    shots: { [shot.id]: detail(shot) } as unknown as Shots,
  };
}

// Sample mode, nothing matched: say so plainly; the Ask screen shows three questions that do work under it.
export const notInSamples: AskResult = { answer: NOT_IN_SAMPLES, found: false, sources: [] };
