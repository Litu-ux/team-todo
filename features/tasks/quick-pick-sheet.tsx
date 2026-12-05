"use client";

import { AssigneePanel, DatePickerPanel } from "@/components/pickers";
import { Sheet } from "@/components/sheet";
import type { Member, Profile, Task, TaskPatch } from "@/lib/types";

/** Sheet opened from the swipe-left actions on a row: just the date or assignee picker. */
export function QuickPickSheet({
  task,
  kind,
  onClose,
  me,
  members,
  onUpdate,
}: {
  task: Task | null;
  kind: "date" | "assign";
  onClose: () => void;
  me: Profile | null;
  members: Member[];
  onUpdate: (id: string, patch: TaskPatch) => void;
}) {
  return (
    <Sheet open={!!task} onOpenChange={(o) => !o && onClose()} title={kind === "date" ? "Due date" : "Assign to"} description={task?.title}>
      <div className="pt-2">
        {task && kind === "date" && (
          <DatePickerPanel
            date={task.due_date}
            time={task.due_time}
            onChange={(d, t, done) => {
              onUpdate(task.id, { due_date: d, due_time: t });
              if (done) onClose();
            }}
          />
        )}
        {task && kind === "assign" && (
          <AssigneePanel
            members={members}
            me={me}
            value={task.assignee_id}
            onChange={(id) => {
              onUpdate(task.id, { assignee_id: id });
              onClose();
            }}
          />
        )}
      </div>
    </Sheet>
  );
}
