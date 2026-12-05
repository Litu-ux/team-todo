"use client";

import { formatDistanceToNowStrict } from "date-fns";
import { Calendar, ChevronRight, MoreHorizontal, NotebookPen, Trash2, UserRound } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AssigneePanel, DatePickerPanel } from "@/components/pickers";
import { Sheet } from "@/components/sheet";
import { Avatar, Button, CheckCircle, cn, firstName } from "@/components/ui";
import { formatDue, todayISO } from "@/lib/dates";
import type { Member, Profile, Task, TaskPatch } from "@/lib/types";

const AUTOSAVE_MS = 400;

function useDebouncedSave(value: string, saved: string, save: (v: string) => void) {
  const latest = useRef({ value, saved, save });
  useLayoutEffect(() => {
    latest.current = { value, saved, save };
  });
  useEffect(() => {
    if (value === saved) return;
    const id = setTimeout(() => save(value), AUTOSAVE_MS);
    return () => clearTimeout(id);
  }, [value, saved, save]);
  // Flush on unmount so closing the sheet never loses typing.
  useEffect(
    () => () => {
      const { value: v, saved: s, save: fn } = latest.current;
      if (v !== s) fn(v);
    },
    [],
  );
}

function Editor({
  task,
  me,
  members,
  memberById,
  onUpdate,
  onDelete,
}: {
  task: Task;
  me: Profile | null;
  members: Member[];
  memberById: Map<string, Member>;
  onUpdate: (patch: TaskPatch) => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? "");
  const [panel, setPanel] = useState<null | "date" | "assignee">(null);
  const [menu, setMenu] = useState<null | "menu" | "confirm">(null);

  useDebouncedSave(title, task.title, (v) => {
    if (v.trim()) onUpdate({ title: v.trim().slice(0, 200) });
  });
  useDebouncedSave(notes, task.notes ?? "", (v) => onUpdate({ notes: v || null }));

  const done = task.status === "done";
  const assignee = task.assignee_id ? memberById.get(task.assignee_id) : undefined;
  const creator = memberById.get(task.created_by);
  const completer = task.completed_by ? memberById.get(task.completed_by) : undefined;
  const nameOf = (p: Member | undefined) => (p ? (p.id === me?.id ? "you" : firstName(p.name)) : "someone");
  const ago = (iso: string) => formatDistanceToNowStrict(new Date(iso), { addSuffix: true });
  const overdue = !!task.due_date && !done && task.due_date < todayISO();

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-start gap-1 px-2 pt-1">
        <button
          type="button"
          aria-pressed={done}
          aria-label={done ? "Mark as not done" : "Mark as done"}
          className="flex h-12 w-12 shrink-0 items-center justify-center"
          onClick={() => onUpdate({ status: done ? "open" : "done" })}
        >
          <CheckCircle checked={done} size={26} />
        </button>
        <textarea
          value={title}
          onChange={(e) => setTitle(e.target.value.replace(/\n/g, " "))}
          aria-label="Title"
          rows={2}
          maxLength={200}
          className={cn("min-h-12 flex-1 resize-none bg-transparent py-2.5 text-xl font-semibold leading-7 outline-none", done && "text-muted line-through")}
        />
        <div className="relative">
          <button type="button" aria-label="More actions" aria-expanded={menu !== null} className="flex h-12 w-12 items-center justify-center rounded-full text-muted hover:bg-surface-2" onClick={() => setMenu((m) => (m ? null : "menu"))}>
            <MoreHorizontal size={22} />
          </button>
          {menu === "menu" && (
            <div className="absolute right-1 top-12 z-10 w-44 overflow-hidden rounded-card border border-line bg-surface shadow-float">
              <button type="button" className="flex min-h-12 w-full items-center gap-2 px-4 text-left text-danger hover:bg-surface-2" onClick={() => setMenu("confirm")}>
                <Trash2 size={18} /> Delete task
              </button>
            </div>
          )}
        </div>
      </div>

      {menu === "confirm" && (
        <div role="alertdialog" aria-label="Delete task" className="mx-4 mb-2 rounded-card border border-danger/30 bg-surface-2 p-4">
          <p className="font-semibold">Delete this task?</p>
          <p className="mt-0.5 text-meta text-muted">This can’t be undone.</p>
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setMenu(null)}>
              Cancel
            </Button>
            <Button className="flex-1 !bg-danger !text-white dark:!text-bg" onClick={onDelete}>
              Delete
            </Button>
          </div>
        </div>
      )}

      <ul className="mx-4 divide-y divide-line rounded-card border border-line">
        <li>
          <button type="button" className="flex min-h-14 w-full items-center gap-3 px-3 text-left" aria-expanded={panel === "assignee"} onClick={() => setPanel((p) => (p === "assignee" ? null : "assignee"))}>
            <UserRound size={20} className="text-muted" />
            <span className="w-24 text-meta text-muted">Assignee</span>
            <span className="flex flex-1 items-center gap-2">
              {assignee ? (
                <>
                  <Avatar person={assignee} size={24} />
                  {assignee.name}
                  {assignee.id === me?.id && <span className="text-muted">(me)</span>}
                </>
              ) : (
                <span className="text-muted">Unassigned</span>
              )}
            </span>
            <ChevronRight size={18} className={cn("text-muted transition-transform", panel === "assignee" && "rotate-90")} />
          </button>
          {panel === "assignee" && (
            <AssigneePanel
              members={members}
              me={me}
              value={task.assignee_id}
              onChange={(id) => {
                onUpdate({ assignee_id: id });
                setPanel(null);
              }}
            />
          )}
        </li>
        <li>
          <button type="button" className="flex min-h-14 w-full items-center gap-3 px-3 text-left" aria-expanded={panel === "date"} onClick={() => setPanel((p) => (p === "date" ? null : "date"))}>
            <Calendar size={20} className="text-muted" />
            <span className="w-24 text-meta text-muted">Due date</span>
            <span className={cn("flex-1", !task.due_date && "text-muted", overdue && "font-medium text-danger")}>{task.due_date ? formatDue(task.due_date, task.due_time) : "No date"}</span>
            <ChevronRight size={18} className={cn("text-muted transition-transform", panel === "date" && "rotate-90")} />
          </button>
          {panel === "date" && (
            <DatePickerPanel
              date={task.due_date}
              time={task.due_time}
              onChange={(d, t, close) => {
                onUpdate({ due_date: d, due_time: t });
                if (close) setPanel(null);
              }}
            />
          )}
        </li>
        <li className="flex gap-3 px-3 py-3">
          <NotebookPen size={20} className="mt-0.5 text-muted" />
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add notes" aria-label="Notes" rows={4} className="min-h-24 flex-1 resize-none bg-transparent text-base outline-none placeholder:text-muted" />
        </li>
      </ul>

      <div className="mt-auto space-y-0.5 px-5 pb-4 pt-6 text-caption text-muted">
        <p>
          Created by {nameOf(creator)} · {ago(task.created_at)}
        </p>
        {done && task.completed_at && (
          <p>
            Completed by {nameOf(completer)} · {ago(task.completed_at)}
          </p>
        )}
        <p className="pt-1">Changes save automatically.</p>
      </div>
    </div>
  );
}

/** Task detail: a ~90% sheet with icon rows and autosave (CLAUDE.md §5.5). */
export function TaskDetailSheet({
  task,
  onOpenChange,
  ...rest
}: {
  task: Task | null;
  onOpenChange: (o: boolean) => void;
  me: Profile | null;
  members: Member[];
  memberById: Map<string, Member>;
  onUpdate: (patch: TaskPatch) => void;
  onDelete: () => void;
}) {
  return (
    <Sheet open={!!task} onOpenChange={onOpenChange} title="Task details" hideTitle tall testId="task-detail">
      {task && <Editor key={task.id} task={task} {...rest} />}
    </Sheet>
  );
}
