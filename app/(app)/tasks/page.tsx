"use client";

import { AnimatePresence, m } from "framer-motion";
import { ChevronDown, Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { TaskRow } from "@/components/task-row";
import { useToast } from "@/components/toast";
import { AvatarStack, Button, EmptyState, SegmentedControl, cn } from "@/components/ui";
import { useApp } from "@/features/app/app-context";
import { useCreateTask, useDeleteTask, useTasks, useUpdateTask } from "@/features/tasks/api";
import { useUnseen } from "@/features/tasks/use-unseen";
import { groupDone, groupTasks, type TaskGroup } from "@/lib/dates";
import { useStored, writeStored } from "@/lib/storage";
import type { Task } from "@/lib/types";

// Sheets, pickers and the tour are split out of the first load (CLAUDE.md §7) and
// mounted on first use; they are prefetched while the browser is idle.
const loadQuickAdd = () => import("@/features/tasks/quick-add-sheet").then((m) => m.QuickAddSheet);
const loadDetail = () => import("@/features/tasks/task-detail-sheet").then((m) => m.TaskDetailSheet);
const loadQuickPick = () => import("@/features/tasks/quick-pick-sheet").then((m) => m.QuickPickSheet);
const loadSwitcher = () => import("@/features/app/team-switcher").then((m) => m.TeamSwitcher);
const QuickAddSheet = dynamic(loadQuickAdd, { ssr: false });
const TaskDetailSheet = dynamic(loadDetail, { ssr: false });
const QuickPickSheet = dynamic(loadQuickPick, { ssr: false });
const TeamSwitcher = dynamic(loadSwitcher, { ssr: false });
const Tour = dynamic(() => import("@/features/onboarding/tour").then((m) => m.Tour), { ssr: false });

type Segment = "mine" | "all" | "done";
const SEGMENT_KEY = "teamtodo:segment";
const EXIT_DELAY = 600;

export default function TasksPage() {
  const { me, team, members, memberById } = useApp();
  const toast = useToast();
  const unseen = useUnseen();
  const tasksQ = useTasks(team?.id);
  const createTask = useCreateTask(me);
  const updateTask = useUpdateTask(team?.id, me);
  const deleteTask = useDeleteTask(team?.id);

  const segment = (useStored(SEGMENT_KEY) as Segment | null) ?? "mine";
  const [adding, setAdding] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [quick, setQuick] = useState<{ task: Task; kind: "date" | "assign" } | null>(null);
  const [switcher, setSwitcher] = useState(false);
  const [completing, setCompleting] = useState<Set<string>>(new Set());
  const [mounted, setMounted] = useState({ add: false, detail: false, quick: false, switcher: false });
  const mount = (k: keyof typeof mounted) => setMounted((m) => (m[k] ? m : { ...m, [k]: true }));
  const tourPending = useStored("teamtodo:tour") === "pending";

  useEffect(() => {
    const idle = (cb: () => void) => ("requestIdleCallback" in window ? window.requestIdleCallback(cb) : setTimeout(cb, 1500));
    const t = setTimeout(() => idle(() => void Promise.all([loadQuickAdd(), loadDetail(), loadQuickPick(), loadSwitcher()])), 2000);
    return () => clearTimeout(t);
  }, []);
  const [highlight, setHighlight] = useState<Set<string>>(new Set());

  const changeSegment = (s: Segment) => writeStored(SEGMENT_KEY, s);

  const tasks = useMemo(() => tasksQ.data ?? [], [tasksQ.data]);

  // Realtime: briefly highlight tasks that teammates just added.
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!tasksQ.data) return;
    if (!known.current) {
      known.current = new Set(tasksQ.data.map((t) => t.id));
      return;
    }
    const fresh = tasksQ.data.filter((t) => !known.current!.has(t.id) && t.created_by !== me?.id).map((t) => t.id);
    tasksQ.data.forEach((t) => known.current!.add(t.id));
    if (fresh.length) {
      setHighlight((h) => new Set([...h, ...fresh]));
      setTimeout(() => setHighlight((h) => new Set([...h].filter((id) => !fresh.includes(id)))), 2400);
    }
  }, [tasksQ.data, me?.id]);

  // Viewing "Mine" clears the badge.
  useEffect(() => {
    if (segment !== "mine" || unseen.count === 0) return;
    const t = setTimeout(() => unseen.markSeen(), 1200);
    return () => clearTimeout(t);
  }, [segment, unseen]);

  const openTasks = tasks.filter((t) => t.status === "open" || completing.has(t.id));
  const visible = segment === "mine" ? openTasks.filter((t) => t.assignee_id === me?.id) : openTasks;
  const groups: TaskGroup[] = segment === "done" ? groupDone(tasks.filter((t) => t.status === "done")) : groupTasks(visible);
  const mineCount = tasks.filter((t) => t.status === "open" && t.assignee_id === me?.id).length;

  const toggle = useCallback(
    (task: Task) => {
      if (task.status === "open") {
        updateTask.mutate({ id: task.id, patch: { status: "done" } });
        setCompleting((s) => new Set(s).add(task.id));
        setTimeout(
          () =>
            setCompleting((s) => {
              const n = new Set(s);
              n.delete(task.id);
              return n;
            }),
          EXIT_DELAY,
        );
        toast.show({
          message: "Task completed",
          action: { label: "Undo", onClick: () => updateTask.mutate({ id: task.id, patch: { status: "open" } }) },
        });
      } else {
        updateTask.mutate({ id: task.id, patch: { status: "open" } });
        toast.show({
          message: "Task reopened",
          action: { label: "Undo", onClick: () => updateTask.mutate({ id: task.id, patch: { status: "done" } }) },
        });
      }
    },
    [updateTask, toast],
  );

  const openDetail = useCallback((t: Task) => {
    setMounted((m) => (m.detail ? m : { ...m, detail: true }));
    setDetailId(t.id);
  }, []);
  const quickDate = useCallback((t: Task) => {
    setMounted((m) => (m.quick ? m : { ...m, quick: true }));
    setQuick({ task: t, kind: "date" });
  }, []);
  const quickAssign = useCallback((t: Task) => {
    setMounted((m) => (m.quick ? m : { ...m, quick: true }));
    setQuick({ task: t, kind: "assign" });
  }, []);
  const openAdd = () => {
    mount("add");
    setAdding(true);
  };

  const detailTask = tasks.find((t) => t.id === detailId) ?? null;
  const quickTask = quick ? (tasks.find((t) => t.id === quick.task.id) ?? quick.task) : null;
  const loading = tasksQ.isPending;

  return (
    <>
      <header className="sticky top-0 z-20 bg-bg/95 px-4 pb-3 backdrop-blur pt-safe">
        <div className="flex items-center justify-between pt-3">
          <button
            type="button"
            onClick={() => {
              mount("switcher");
              setSwitcher(true);
            }}
            className="-ml-2 flex min-h-11 items-center gap-1 rounded-lg px-2 hover:bg-surface-2"
            aria-label={`Team: ${team?.name}. Switch team`}
          >
            <h1 className="text-[22px] font-bold tracking-tight">{team?.name}</h1>
            <ChevronDown size={20} className="text-muted" />
          </button>
          <AvatarStack people={members} />
        </div>
        <div className="mt-3">
          <SegmentedControl
            label="Filter tasks"
            value={segment}
            onChange={changeSegment}
            options={[
              { value: "mine", label: "Mine", badge: unseen.count },
              { value: "all", label: "All" },
              { value: "done", label: "Done" },
            ]}
          />
        </div>
      </header>

      <main className="flex-1" aria-busy={loading}>
        {loading ? (
          <ListSkeleton />
        ) : groups.length === 0 ? (
          <Empty segment={segment} onAdd={openAdd} />
        ) : (
          <div className="space-y-5 px-3 pb-28 pt-1">
            {segment === "mine" && <p className="sr-only">{mineCount} open tasks assigned to you</p>}
            {groups.map((g, gi) => (
              <section key={g.key} aria-labelledby={`h-${g.key}`}>
                <h2
                  id={`h-${g.key}`}
                  className={cn(
                    "flex items-center gap-2 px-2 pb-1.5 text-caption font-semibold uppercase tracking-wide",
                    g.key === "overdue" ? "text-danger" : "text-muted",
                  )}
                >
                  {g.label}
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-muted">{g.tasks.length}</span>
                </h2>
                <ul className="overflow-hidden rounded-card border border-line bg-surface">
                  <AnimatePresence initial={false}>
                    {g.tasks.map((t, ti) => (
                      <m.li
                        key={t.id}
                        layout="position"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0, transition: { duration: 0.22 } }}
                        className="border-b border-line last:border-b-0"
                        data-tour={gi === 0 && ti === 0 ? "row" : undefined}
                      >
                        <TaskRow
                          task={t}
                          assignee={t.assignee_id ? memberById.get(t.assignee_id) : undefined}
                          checked={t.status === "done"}
                          muted={segment === "done"}
                          highlight={highlight.has(t.id) || unseen.unseenIds.includes(t.id)}
                          onToggle={toggle}
                          onOpen={openDetail}
                          onQuickDate={segment === "done" ? undefined : quickDate}
                          onQuickAssign={segment === "done" ? undefined : quickAssign}
                        />
                      </m.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>

      <button
        type="button"
        aria-label="Add task"
        data-tour="fab"
        onClick={openAdd}
        className="fixed z-30 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-fg shadow-float transition-transform active:scale-95 bottom-safe-fab right-[max(1rem,calc(50%-304px))]"
      >
        <Plus size={28} strokeWidth={2.5} />
      </button>

      {team && mounted.add && (
        <QuickAddSheet
          open={adding}
          onOpenChange={setAdding}
          teamId={team.id}
          me={me}
          members={members}
          defaultAssignee={segment === "mine" ? (me?.id ?? null) : null}
          onCreate={(input) => createTask.mutate(input)}
        />
      )}

      {mounted.detail && (
        <TaskDetailSheet
          task={detailTask}
          onOpenChange={(o) => !o && setDetailId(null)}
          me={me}
          members={members}
          memberById={memberById}
          onUpdate={(patch) => detailTask && updateTask.mutate({ id: detailTask.id, patch })}
          onDelete={() => {
            if (!detailTask) return;
            deleteTask.mutate(detailTask.id);
            setDetailId(null);
          }}
        />
      )}

      {mounted.quick && (
        <QuickPickSheet
          task={quickTask}
          kind={quick?.kind ?? "date"}
          onClose={() => setQuick(null)}
          me={me}
          members={members}
          onUpdate={(id, patch) => updateTask.mutate({ id, patch })}
        />
      )}

      {mounted.switcher && <TeamSwitcher open={switcher} onOpenChange={setSwitcher} />}
      {tourPending && <Tour ready={!loading} />}
    </>
  );
}

function Empty({ segment, onAdd }: { segment: Segment; onAdd: () => void }) {
  if (segment === "done") return <EmptyState title="Nothing completed yet" body="Finished tasks land here, grouped by day." />;
  const addBtn = (
    <Button onClick={onAdd}>
      <Plus size={20} /> Add a task
    </Button>
  );
  if (segment === "mine") return <EmptyState title="You’re all caught up" body="Tasks assigned to you will show up here." action={addBtn} />;
  return <EmptyState title="No open tasks" body="Add the first task for your team." action={addBtn} />;
}

function ListSkeleton() {
  return (
    <div className="space-y-3 px-3 pt-2" aria-label="Loading tasks">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-card bg-surface p-4">
          <div className="skeleton h-6 w-6 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-2/3" />
            <div className="skeleton h-3 w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
}
