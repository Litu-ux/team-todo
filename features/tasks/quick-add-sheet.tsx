"use client";

import { ArrowUp, Calendar, UserRound } from "lucide-react";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AssigneePanel, DatePickerPanel } from "@/components/pickers";
import { Sheet } from "@/components/sheet";
import { Avatar, Chip, cn, firstName } from "@/components/ui";
import { formatDue } from "@/lib/dates";
import { parseQuickAdd } from "@/lib/parse";
import type { Member, NewTask, Profile } from "@/lib/types";

type Panel = null | "date" | "assignee";
const UNSET = Symbol("unset");

/** Quick add: a sheet over the keyboard with Date + Assignee chips (CLAUDE.md §5.2). */
export function QuickAddSheet({
  open,
  onOpenChange,
  teamId,
  me,
  members,
  defaultAssignee,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  teamId: string;
  me: Profile | null;
  members: Member[];
  defaultAssignee: string | null;
  onCreate: (input: NewTask & { id: string }) => void;
}) {
  const [text, setText] = useState("");
  const [panel, setPanel] = useState<Panel>(null);
  const [manualDate, setManualDate] = useState<{ date: string | null; time: string | null } | typeof UNSET>(UNSET);
  const [manualAssignee, setManualAssignee] = useState<string | null | typeof UNSET>(UNSET);
  const [lastAdded, setLastAdded] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const parsed = useMemo(() => parseQuickAdd(text, members), [text, members]);
  const date = manualDate !== UNSET ? manualDate.date : parsed.dueDate;
  const time = manualDate !== UNSET ? manualDate.time : parsed.dueTime;
  const assigneeId = manualAssignee !== UNSET ? manualAssignee : (parsed.assigneeId ?? defaultAssignee);
  const assignee = members.find((m) => m.id === assigneeId);

  const reset = () => {
    setText("");
    setPanel(null);
    setManualDate(UNSET);
    setManualAssignee(UNSET);
  };


  const focusInput = () => requestAnimationFrame(() => inputRef.current?.focus());

  const submit = () => {
    if (!text.trim()) return;
    onCreate({
      id: crypto.randomUUID(),
      team_id: teamId,
      title: parsed.title.slice(0, 200),
      due_date: date,
      due_time: time,
      assignee_id: assigneeId,
    });
    setLastAdded(parsed.title);
    reset();
    focusInput(); // keep the sheet open for the next task
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  // Mirror behind the textarea to highlight parsed tokens like Todoist.
  const mirror = useMemo(() => {
    const out: React.ReactNode[] = [];
    let i = 0;
    parsed.tokens.forEach((t, idx) => {
      out.push(text.slice(i, t.start));
      out.push(
        <mark key={idx} className="token-mark text-transparent">
          {text.slice(t.start, t.end)}
        </mark>,
      );
      i = t.end;
    });
    out.push(text.slice(i) + "​");
    return out;
  }, [parsed.tokens, text]);

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          reset();
          setLastAdded(null);
        }
        onOpenChange(o);
      }}
      title="New task"
      hideTitle
      testId="quick-add"
      onOpenAutoFocus={(e) => {
        e.preventDefault();
        focusInput();
      }}
    >
      <form
        className="flex flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex items-end gap-2 px-4 pt-1">
          <div className="relative min-h-12 flex-1 text-[17px] leading-6">
            <div aria-hidden className="whitespace-pre-wrap break-words px-1 py-3 text-transparent">
              {mirror}
            </div>
            <textarea
              ref={inputRef}
              value={text}
              rows={1}
              maxLength={240}
              enterKeyHint="send"
              placeholder="What needs doing?"
              aria-label="Task title"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKeyDown}
              onFocus={() => setPanel(null)}
              className="absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent px-1 py-3 text-fg outline-none placeholder:text-muted"
            />
          </div>
          <button
            type="submit"
            aria-label="Add task"
            disabled={!text.trim()}
            className="mb-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg transition-opacity disabled:opacity-35"
          >
            <ArrowUp size={22} strokeWidth={2.5} />
          </button>
        </div>
        <p className="px-5 text-caption text-muted">
          Try <span className="font-medium text-fg">tomorrow 4pm @{firstName(members.find((m) => m.id !== me?.id)?.name ?? "sam").toLowerCase()}</span>
        </p>

        <div className="flex gap-2 overflow-x-auto px-4 pb-3 pt-3" role="group" aria-label="Task options">
          <Chip
            active={!!date}
            aria-expanded={panel === "date"}
            onClick={() => {
              inputRef.current?.blur();
              setPanel((p) => (p === "date" ? null : "date"));
            }}
          >
            <Calendar size={16} />
            {date ? formatDue(date, time) : "Date"}
          </Chip>
          <Chip
            active={!!assignee}
            aria-expanded={panel === "assignee"}
            onClick={() => {
              inputRef.current?.blur();
              setPanel((p) => (p === "assignee" ? null : "assignee"));
            }}
          >
            {assignee ? <Avatar person={assignee} size={20} /> : <UserRound size={16} />}
            {assignee ? (assignee.id === me?.id ? "Me" : firstName(assignee.name)) : "Assignee"}
          </Chip>
        </div>

        <div aria-live="polite" className={cn("px-5 text-caption text-success", lastAdded ? "pb-3" : "sr-only")}>
          {lastAdded && <>Added “{lastAdded}”</>}
        </div>
      </form>

      {panel === "date" && (
        <div className="border-t border-line pt-2">
          <DatePickerPanel
            date={date}
            time={time}
            onChange={(d, t, done) => {
              setManualDate({ date: d, time: t });
              if (done) {
                setPanel(null);
                focusInput();
              }
            }}
          />
        </div>
      )}
      {panel === "assignee" && (
        <div className="border-t border-line pt-2">
          <AssigneePanel
            members={members}
            me={me}
            value={assigneeId}
            onChange={(id) => {
              setManualAssignee(id);
              setPanel(null);
              focusInput();
            }}
          />
        </div>
      )}
    </Sheet>
  );
}
