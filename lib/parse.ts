import { addDays } from "date-fns";
import { presetDate, toISODate } from "./dates";
import type { Profile } from "./types";

export interface ParsedToken {
  start: number;
  end: number;
  kind: "date" | "time" | "assignee";
}

export interface ParsedInput {
  /** Title with recognised tokens removed. Falls back to the raw text if nothing would be left. */
  title: string;
  dueDate: string | null;
  dueTime: string | null;
  assigneeId: string | null;
  tokens: ParsedToken[];
}

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function weekdayIndex(word: string): number {
  const w = word.toLowerCase();
  return WEEKDAYS.findIndex((d) => d === w || d.slice(0, 3) === w || (w.length >= 3 && d.startsWith(w)));
}

/** Next occurrence of a weekday; today counts (Todoist behaviour). */
function nextWeekday(idx: number, now: Date): string {
  const diff = (idx - now.getDay() + 7) % 7;
  return toISODate(addDays(now, diff));
}

const DATE_RE =
  /\b(?:(?:by|on|due)\s+)?(today|tod|tomorrow|tmrw?|next week|this weekend|weekend|(?:mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)(?:day|nesday|rsday|urday|sday)?)\b/i;
const TIME_RE = /\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\bat\s+(\d{1,2}):(\d{2})\b/i;
const MENTION_RE = /(^|\s)@([\p{L}\p{N}_-]+)/u;

/**
 * Light natural-language parsing for quick add (CLAUDE.md §5.2).
 * Pure and synchronous — it can never block saving.
 */
export function parseQuickAdd(raw: string, members: Pick<Profile, "id" | "name">[], now: Date = new Date()): ParsedInput {
  const tokens: ParsedToken[] = [];
  let dueDate: string | null = null;
  let dueTime: string | null = null;
  let assigneeId: string | null = null;

  const d = DATE_RE.exec(raw);
  if (d) {
    const word = d[1].toLowerCase();
    if (word === "today" || word === "tod") dueDate = presetDate("today", now);
    else if (word.startsWith("tom") || word.startsWith("tmr")) dueDate = presetDate("tomorrow", now);
    else if (word === "next week") dueDate = presetDate("nextweek", now);
    else if (word.includes("weekend")) dueDate = presetDate("weekend", now);
    else {
      const idx = weekdayIndex(word);
      if (idx >= 0) dueDate = nextWeekday(idx, now);
    }
    if (dueDate) tokens.push({ start: d.index, end: d.index + d[0].length, kind: "date" });
  }

  const t = TIME_RE.exec(raw);
  if (t) {
    let h: number;
    let m: number;
    if (t[3]) {
      h = Number(t[1]) % 12;
      m = t[2] ? Number(t[2]) : 0;
      if (t[3].toLowerCase() === "pm") h += 12;
    } else {
      h = Number(t[4]);
      m = Number(t[5]);
    }
    if (h < 24 && m < 60) {
      dueTime = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      tokens.push({ start: t.index, end: t.index + t[0].length, kind: "time" });
      if (!dueDate) dueDate = presetDate("today", now);
    }
  }

  const mention = MENTION_RE.exec(raw);
  if (mention) {
    const handle = mention[2].toLowerCase();
    const match =
      members.find((p) => p.name.split(/\s+/)[0].toLowerCase() === handle) ??
      members.find((p) => p.name.toLowerCase().startsWith(handle));
    if (match) {
      assigneeId = match.id;
      const start = mention.index + mention[1].length;
      tokens.push({ start, end: start + mention[2].length + 1, kind: "assignee" });
    }
  }

  tokens.sort((a, b) => a.start - b.start);
  let title = raw;
  for (const tok of [...tokens].reverse()) {
    title = title.slice(0, tok.start) + title.slice(tok.end);
  }
  title = title.replace(/\s{2,}/g, " ").trim();
  if (!title) title = raw.trim();

  return { title, dueDate, dueTime, assigneeId, tokens };
}
