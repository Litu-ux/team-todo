"use client";

import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { Calendar, CalendarCheck2, CalendarX2, ChevronLeft, ChevronRight, Clock, Search, Sofa, Sun, UserX } from "lucide-react";
import { useMemo, useState } from "react";
import { fromISODate, PRESETS, presetDate, todayISO, toISODate, type PresetKey } from "@/lib/dates";
import type { Member, Profile } from "@/lib/types";
import { Avatar, cn } from "./ui";

const PRESET_ICONS: Record<PresetKey, typeof Sun> = {
  today: Sun,
  tomorrow: CalendarCheck2,
  weekend: Sofa,
  nextweek: Calendar,
};

/** Presets first, then a compact month calendar, then an optional time (CLAUDE.md §5.3). */
export function DatePickerPanel({
  date,
  time,
  onChange,
}: {
  date: string | null;
  time: string | null;
  onChange: (date: string | null, time: string | null, done?: boolean) => void;
}) {
  const today = todayISO();
  const [month, setMonth] = useState(() => startOfMonth(date ? fromISODate(date) : new Date()));
  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(month, { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) }),
    [month],
  );

  return (
    <div className="flex flex-col gap-3 px-4 pb-4" data-testid="date-picker">
      <ul className="flex flex-col">
        {PRESETS.map((p) => {
          const value = presetDate(p.key);
          const Icon = PRESET_ICONS[p.key];
          const selected = date === value;
          return (
            <li key={p.key}>
              <button
                type="button"
                className={cn("flex min-h-12 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-surface-2", selected && "text-accent")}
                onClick={() => onChange(value, time, true)}
              >
                <Icon size={20} className={selected ? "text-accent" : "text-muted"} />
                <span className="flex-1 text-base">{p.label}</span>
                <span className="text-caption text-muted">{format(fromISODate(value), "EEE d MMM")}</span>
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" className={cn("flex min-h-12 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-surface-2", !date && "text-accent")} onClick={() => onChange(null, null, true)}>
            <CalendarX2 size={20} className={!date ? "text-accent" : "text-muted"} />
            <span className="flex-1 text-base">No date</span>
          </button>
        </li>
      </ul>

      <div className="rounded-card border border-line p-2">
        <div className="flex items-center justify-between px-1">
          <button type="button" aria-label="Previous month" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-2" onClick={() => setMonth((m) => addMonths(m, -1))}>
            <ChevronLeft size={20} />
          </button>
          <span className="text-meta font-semibold" aria-live="polite">
            {format(month, "MMMM yyyy")}
          </span>
          <button type="button" aria-label="Next month" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-2" onClick={() => setMonth((m) => addMonths(m, 1))}>
            <ChevronRight size={20} />
          </button>
        </div>
        <div className="grid grid-cols-7 text-center text-caption text-muted" aria-hidden>
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} className="py-1">
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7" role="grid" aria-label="Calendar">
          {days.map((d) => {
            const iso = toISODate(d);
            const selected = iso === date;
            const isToday = iso === today;
            return (
              <button
                key={iso}
                type="button"
                aria-label={format(d, "EEEE d MMMM yyyy")}
                aria-pressed={selected}
                onClick={() => onChange(iso, time, !time)}
                className={cn(
                  "mx-auto flex h-11 w-11 items-center justify-center rounded-full text-meta",
                  !isSameMonth(d, month) && "text-muted/60",
                  isToday && !selected && "font-bold text-accent",
                  selected ? "bg-accent font-semibold text-accent-fg" : "hover:bg-surface-2",
                )}
              >
                {format(d, "d")}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex min-h-12 items-center gap-3 rounded-card border border-line px-3">
        <Clock size={20} className="text-muted" />
        <span className="flex-1 text-base">Time</span>
        {time !== null ? (
          <>
            <input
              type="time"
              value={time}
              aria-label="Due time"
              onChange={(e) => onChange(date ?? today, e.target.value || null)}
              className="min-h-11 rounded-lg bg-surface-2 px-2 text-base"
            />
            <button type="button" className="min-h-11 px-2 text-meta text-muted" onClick={() => onChange(date, null)}>
              Clear
            </button>
          </>
        ) : (
          <button type="button" className="min-h-11 rounded-lg px-3 text-meta font-semibold text-accent" onClick={() => onChange(date ?? today, "09:00")}>
            Add time
          </button>
        )}
      </label>
    </div>
  );
}

/** Searchable members, "Me" pinned on top, "Unassigned" at the bottom (CLAUDE.md §5.4). */
export function AssigneePanel({
  members,
  me,
  value,
  onChange,
}: {
  members: Member[];
  me: Profile | null | undefined;
  value: string | null;
  onChange: (userId: string | null) => void;
}) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const others = members.filter((m) => m.id !== me?.id).sort((a, b) => a.name.localeCompare(b.name));
    const mine = members.find((m) => m.id === me?.id);
    const all = mine ? [mine, ...others] : others;
    const needle = q.trim().toLowerCase();
    return needle ? all.filter((m) => m.name.toLowerCase().includes(needle)) : all;
  }, [members, me, q]);

  return (
    <div className="flex flex-col px-4 pb-4" data-testid="assignee-picker">
      {members.length > 6 && (
        <label className="mb-2 flex min-h-11 items-center gap-2 rounded-card bg-surface-2 px-3">
          <Search size={18} className="text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search teammates" className="min-h-11 flex-1 bg-transparent text-base outline-none" aria-label="Search teammates" />
        </label>
      )}
      <ul role="listbox" aria-label="Assignee">
        {list.map((m) => {
          const selected = value === m.id;
          return (
            <li key={m.id} role="option" aria-selected={selected}>
              <button type="button" onClick={() => onChange(m.id)} className={cn("flex min-h-12 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-surface-2", selected && "bg-accent-soft")}>
                <Avatar person={m} size={32} />
                <span className="flex-1 text-base">
                  {m.name}
                  {m.id === me?.id && <span className="text-muted"> (me)</span>}
                </span>
                {selected && <span className="text-caption font-semibold text-accent">Assigned</span>}
              </button>
            </li>
          );
        })}
        {!q && (
          <li role="option" aria-selected={value === null}>
            <button type="button" onClick={() => onChange(null)} className={cn("flex min-h-12 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-surface-2", value === null && "bg-accent-soft")}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-muted/60">
                <UserX size={16} className="text-muted" />
              </span>
              <span className="flex-1 text-base">Unassigned</span>
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}
