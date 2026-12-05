"use client";

import { m, useMotionValue, useTransform, type MotionValue } from "framer-motion";

/** Imperative spring, loaded lazily (the chunk is usually prefetched by then). */
function springTo(v: MotionValue<number>, to: number) {
  void import("framer-motion").then(({ animate }) => animate(v, to, { type: "spring", stiffness: 500, damping: 40 }));
}
import { Calendar, Check, UserPlus } from "lucide-react";
import { memo, useRef, useState } from "react";
import { formatDue, todayISO } from "@/lib/dates";
import type { Member, Task } from "@/lib/types";
import { Avatar, CheckCircle, cn, firstName } from "./ui";

const REVEAL = 152;

export interface TaskRowProps {
  task: Task;
  assignee: Member | undefined;
  /** Shows the task as checked even before the list removes it (completion animation). */
  checked: boolean;
  highlight?: boolean;
  muted?: boolean;
  onToggle: (task: Task) => void;
  onOpen: (task: Task) => void;
  onQuickDate?: (task: Task) => void;
  onQuickAssign?: (task: Task) => void;
}

/**
 * checkbox · title · meta line (due, assignee). Nothing else (CLAUDE.md §2).
 * Swipe right = complete, swipe left = reveal Date / Assign. Tap or long-press = open detail.
 */
export const TaskRow = memo(function TaskRow({ task, assignee, checked, highlight, muted, onToggle, onOpen, onQuickDate, onQuickAssign }: TaskRowProps) {
  const x = useMotionValue(0);
  const dragging = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const completeOpacity = useTransform(x, [0, 90], [0, 1]);
  const actionsOpacity = useTransform(x, [-REVEAL, -24, 0], [1, 0.4, 0]);
  const swipeable = !!onQuickDate && !!onQuickAssign;

  const today = todayISO();
  const dueTone =
    !task.due_date || checked || muted ? "text-muted" : task.due_date < today ? "text-danger font-medium" : task.due_date === today ? "text-accent font-medium" : "text-muted";

  const close = () => {
    setRevealed(false);
    springTo(x, 0);
  };

  return (
    <div className={cn("relative overflow-hidden", highlight && "animate-flash")} data-testid="task-row" data-task-id={task.id}>
      {swipeable && (
        <>
          <m.div aria-hidden style={{ opacity: completeOpacity }} className="absolute inset-y-0 left-0 flex w-1/2 items-center bg-success pl-5 text-white dark:text-bg">
            <Check size={22} strokeWidth={3} />
            <span className="ml-2 text-meta font-semibold">Done</span>
          </m.div>
          <m.div style={{ opacity: actionsOpacity }} className="absolute inset-y-0 right-0 flex" aria-hidden={!revealed}>
            <button
              type="button"
              tabIndex={revealed ? 0 : -1}
              className="flex w-[76px] flex-col items-center justify-center gap-0.5 bg-accent text-caption font-semibold text-accent-fg"
              onClick={() => {
                close();
                onQuickDate?.(task);
              }}
            >
              <Calendar size={18} />
              Date
            </button>
            <button
              type="button"
              tabIndex={revealed ? 0 : -1}
              className="flex w-[76px] flex-col items-center justify-center gap-0.5 bg-fg text-caption font-semibold text-bg"
              onClick={() => {
                close();
                onQuickAssign?.(task);
              }}
            >
              <UserPlus size={18} />
              Assign
            </button>
          </m.div>
        </>
      )}

      <m.div
        style={{ x, touchAction: "pan-y" }}
        drag={swipeable ? "x" : false}
        dragDirectionLock
        dragConstraints={{ left: -REVEAL, right: 120 }}
        dragElastic={0.08}
        dragMomentum={false}
        onDragStart={() => (dragging.current = true)}
        onDragEnd={(_, info) => {
          setTimeout(() => (dragging.current = false), 0);
          if (info.offset.x > 90) {
            close();
            onToggle(task);
          } else if (info.offset.x < -64) {
            setRevealed(true);
            springTo(x, -REVEAL);
          } else close();
        }}
        className="relative flex min-h-[60px] items-stretch bg-surface"
      >
        <button
          type="button"
          aria-pressed={checked}
          aria-label={checked ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
          onClick={() => {
            if (!dragging.current) onToggle(task);
          }}
          className="flex w-14 shrink-0 items-start justify-center pt-[18px]"
          data-tour="check"
        >
          <CheckCircle checked={checked} />
        </button>
        <button
          type="button"
          className="flex min-w-0 flex-1 flex-col justify-center py-3 pr-4 text-left"
          onClick={() => {
            if (dragging.current) return;
            if (x.get() !== 0) return void close();
            onOpen(task);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            onOpen(task);
          }}
        >
          <span className={cn("text-base leading-snug transition-colors duration-300", checked && "text-muted line-through decoration-muted/70")}>{task.title}</span>
          {(task.due_date || assignee) && (
            <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta">
              {task.due_date && (
                <span className={cn("inline-flex items-center gap-1", dueTone)}>
                  <Calendar size={14} aria-hidden />
                  <span>
                    <span className="sr-only">Due </span>
                    {formatDue(task.due_date, task.due_time)}
                  </span>
                </span>
              )}
              {assignee && (
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <Avatar person={assignee} size={20} />
                  <span>
                    <span className="sr-only">Assigned to </span>
                    {firstName(assignee.name)}
                  </span>
                </span>
              )}
            </span>
          )}
        </button>
      </m.div>
    </div>
  );
});
