import {
  addDays,
  differenceInCalendarDays,
  format,
  isSameYear,
  nextMonday,
  parseISO,
} from "date-fns";
import type { Task } from "./types";

/** Local calendar date as `YYYY-MM-DD` — uses the device time zone, never UTC. */
export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

/** Parse `YYYY-MM-DD` as a *local* date (parseISO keeps date-only strings local). */
export function fromISODate(s: string): Date {
  return parseISO(s);
}

export type GroupKey = "overdue" | "today" | "upcoming" | "later" | "nodate";

export const GROUP_LABELS: Record<GroupKey, string> = {
  overdue: "Overdue",
  today: "Today",
  upcoming: "Upcoming",
  later: "Later",
  nodate: "No date",
};

export const GROUP_ORDER: GroupKey[] = ["overdue", "today", "upcoming", "later", "nodate"];

export function groupKeyFor(dueDate: string | null, now: Date = new Date()): GroupKey {
  if (!dueDate) return "nodate";
  const today = todayISO(now);
  if (dueDate < today) return "overdue";
  if (dueDate === today) return "today";
  const diff = differenceInCalendarDays(fromISODate(dueDate), fromISODate(today));
  return diff <= 7 ? "upcoming" : "later";
}

function compareTasks(a: Task, b: Task): number {
  const ad = a.due_date ?? "9999-99-99";
  const bd = b.due_date ?? "9999-99-99";
  if (ad !== bd) return ad < bd ? -1 : 1;
  const at = a.due_time ?? "99:99";
  const bt = b.due_time ?? "99:99";
  if (at !== bt) return at < bt ? -1 : 1;
  if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
  return a.created_at < b.created_at ? -1 : 1;
}

export interface TaskGroup {
  key: GroupKey;
  label: string;
  tasks: Task[];
}

export function groupTasks(tasks: Task[], now: Date = new Date()): TaskGroup[] {
  const buckets = new Map<GroupKey, Task[]>();
  for (const t of tasks) {
    const k = groupKeyFor(t.due_date, now);
    const list = buckets.get(k) ?? [];
    list.push(t);
    buckets.set(k, list);
  }
  return GROUP_ORDER.filter((k) => buckets.has(k)).map((k) => ({
    key: k,
    label: GROUP_LABELS[k],
    tasks: buckets.get(k)!.sort(compareTasks),
  }));
}

/** Completed tasks grouped by local completion day, newest first. */
export function groupDone(tasks: Task[], now: Date = new Date()): TaskGroup[] {
  const sorted = [...tasks].sort((a, b) =>
    (b.completed_at ?? "") < (a.completed_at ?? "") ? -1 : 1,
  );
  const groups: TaskGroup[] = [];
  for (const t of sorted) {
    const day = t.completed_at ? toISODate(new Date(t.completed_at)) : "unknown";
    let g = groups.find((x) => x.key === (day as GroupKey));
    if (!g) {
      g = { key: day as GroupKey, label: day === "unknown" ? "Earlier" : formatDay(day, now), tasks: [] };
      groups.push(g);
    }
    g.tasks.push(t);
  }
  return groups;
}

export function formatTime(t: string): string {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "Today", "Tomorrow", "Yesterday", "Fri", "12 Dec", "12 Dec 2027". */
export function formatDay(date: string, now: Date = new Date()): string {
  const d = fromISODate(date);
  const diff = differenceInCalendarDays(d, fromISODate(todayISO(now)));
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return format(d, "EEE");
  return isSameYear(d, now) ? format(d, "d MMM") : format(d, "d MMM yyyy");
}

export function formatDue(date: string, time: string | null, now: Date = new Date()): string {
  const day = formatDay(date, now);
  return time ? `${day} ${formatTime(time)}` : day;
}

export type PresetKey = "today" | "tomorrow" | "weekend" | "nextweek";

export function presetDate(key: PresetKey, now: Date = new Date()): string {
  switch (key) {
    case "today":
      return todayISO(now);
    case "tomorrow":
      return toISODate(addDays(now, 1));
    case "weekend": {
      const dow = now.getDay(); // 0 Sun … 6 Sat
      if (dow === 6 || dow === 0) return todayISO(now);
      return toISODate(addDays(now, 6 - dow));
    }
    case "nextweek":
      return toISODate(nextMonday(now));
  }
}

export const PRESETS: { key: PresetKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "tomorrow", label: "Tomorrow" },
  { key: "weekend", label: "This weekend" },
  { key: "nextweek", label: "Next week" },
];
