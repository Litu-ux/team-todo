import { describe, expect, it } from "vitest";
import { formatDue, groupDone, groupKeyFor, groupTasks, presetDate, todayISO } from "./dates";
import { parseQuickAdd } from "./parse";
import type { Task } from "./types";

// Wednesday 9 Dec 2026, 23:30 local time.
const lateWed = new Date(2026, 11, 9, 23, 30);
// Wednesday 9 Dec 2026, 00:15 local time.
const earlyWed = new Date(2026, 11, 9, 0, 15);

function task(p: Partial<Task>): Task {
  return {
    id: Math.random().toString(36).slice(2),
    team_id: "t",
    title: "x",
    notes: null,
    due_date: null,
    due_time: null,
    assignee_id: null,
    status: "open",
    completed_at: null,
    completed_by: null,
    created_by: "u",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    sort_order: 0,
    ...p,
  };
}

describe("time zones", () => {
  it(`today follows the device clock, not UTC (TZ=${process.env.TZ ?? "system"})`, () => {
    expect(todayISO(lateWed)).toBe("2026-12-09");
    expect(todayISO(earlyWed)).toBe("2026-12-09");
  });

  it("a task due today stays in Today late at night and just after midnight", () => {
    expect(groupKeyFor("2026-12-09", lateWed)).toBe("today");
    expect(groupKeyFor("2026-12-09", earlyWed)).toBe("today");
    expect(groupKeyFor("2026-12-08", earlyWed)).toBe("overdue");
  });
});

describe("groupTasks", () => {
  it("orders sections Overdue → Today → Upcoming → Later → No date", () => {
    const groups = groupTasks(
      [
        task({ due_date: null }),
        task({ due_date: "2026-12-30" }),
        task({ due_date: "2026-12-11" }),
        task({ due_date: "2026-12-09" }),
        task({ due_date: "2026-12-01" }),
      ],
      lateWed,
    );
    expect(groups.map((g) => g.key)).toEqual(["overdue", "today", "upcoming", "later", "nodate"]);
  });

  it("treats 7 days out as upcoming and 8 as later", () => {
    expect(groupKeyFor("2026-12-16", lateWed)).toBe("upcoming");
    expect(groupKeyFor("2026-12-17", lateWed)).toBe("later");
  });

  it("sorts by date, then time, with untimed last", () => {
    const [today] = groupTasks(
      [
        task({ id: "c", due_date: "2026-12-09" }),
        task({ id: "b", due_date: "2026-12-09", due_time: "16:00" }),
        task({ id: "a", due_date: "2026-12-09", due_time: "09:00" }),
      ],
      lateWed,
    );
    expect(today.tasks.map((t) => t.id)).toEqual(["a", "b", "c"]);
  });

  it("groups completed tasks by local completion day, newest first", () => {
    const groups = groupDone(
      [
        task({ id: "old", status: "done", completed_at: new Date(2026, 11, 8, 10).toISOString() }),
        task({ id: "new", status: "done", completed_at: new Date(2026, 11, 9, 23, 0).toISOString() }),
      ],
      lateWed,
    );
    expect(groups.map((g) => g.label)).toEqual(["Today", "Yesterday"]);
  });
});

describe("formatting and presets", () => {
  it("formats relative days and times", () => {
    expect(formatDue("2026-12-09", null, lateWed)).toBe("Today");
    expect(formatDue("2026-12-10", "16:00", lateWed)).toBe("Tomorrow 4 PM");
    expect(formatDue("2026-12-11", "09:30", lateWed)).toBe("Fri 9:30 AM");
    expect(formatDue("2026-12-25", null, lateWed)).toBe("25 Dec");
    expect(formatDue("2027-01-05", null, lateWed)).toBe("5 Jan 2027");
  });

  it("computes presets", () => {
    expect(presetDate("tomorrow", lateWed)).toBe("2026-12-10");
    expect(presetDate("weekend", lateWed)).toBe("2026-12-12");
    expect(presetDate("nextweek", lateWed)).toBe("2026-12-14");
    expect(presetDate("weekend", new Date(2026, 11, 13))).toBe("2026-12-13"); // Sunday
  });
});

describe("parseQuickAdd", () => {
  const members = [
    { id: "sam", name: "Sam Lee" },
    { id: "ana", name: "Ana Costa" },
  ];

  it("parses date, time and assignee and strips them from the title", () => {
    const r = parseQuickAdd("Submit report by fri 4pm @sam", members, lateWed);
    expect(r.title).toBe("Submit report");
    expect(r.dueDate).toBe("2026-12-11");
    expect(r.dueTime).toBe("16:00");
    expect(r.assigneeId).toBe("sam");
    expect(r.tokens.map((t) => t.kind)).toEqual(["date", "time", "assignee"]);
  });

  it("understands today / tomorrow", () => {
    expect(parseQuickAdd("Call client tomorrow", members, lateWed).dueDate).toBe("2026-12-10");
    expect(parseQuickAdd("Ship it today", members, lateWed).dueDate).toBe("2026-12-09");
  });

  it("ignores unknown mentions and never empties the title", () => {
    const r = parseQuickAdd("Ping @nobody", members, lateWed);
    expect(r.assigneeId).toBeNull();
    expect(r.title).toBe("Ping @nobody");
    expect(parseQuickAdd("tomorrow", members, lateWed).title).toBe("tomorrow");
  });

  it("does not treat words like 'monitor' as a weekday", () => {
    expect(parseQuickAdd("Buy a monitor", members, lateWed).dueDate).toBeNull();
  });
});
