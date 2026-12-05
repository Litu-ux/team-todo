"use client";

import { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import { useStored, writeStored } from "@/lib/storage";
import type { Task } from "@/lib/types";

/**
 * In-app notification badge: tasks someone else assigned to me that I haven't seen yet
 * (CLAUDE.md §6). Seen ids are kept per user in localStorage.
 */
export function useUnseenAssigned(tasks: Task[] | undefined, meId: string | undefined) {
  const key = meId ? `teamtodo:seen:${meId}` : null;
  const raw = useStored(key);

  const mineFromOthers = useMemo(
    () => (tasks ?? []).filter((t) => t.status === "open" && t.assignee_id === meId && t.created_by !== meId),
    [tasks, meId],
  );

  // First run for this user: everything that already exists counts as seen.
  useEffect(() => {
    if (key && tasks && raw === null) writeStored(key, JSON.stringify(mineFromOthers.map((t) => t.id)));
  }, [key, tasks, raw, mineFromOthers]);

  const seen = useMemo(() => {
    if (raw === null) return null;
    try {
      return new Set(JSON.parse(raw) as string[]);
    } catch {
      return new Set<string>();
    }
  }, [raw]);

  const unseen = useMemo(() => (seen ? mineFromOthers.filter((t) => !seen.has(t.id)) : []), [seen, mineFromOthers]);
  const unseenIds = useMemo(() => unseen.map((t) => t.id), [unseen]);

  const markSeen = useCallback(() => {
    if (!key || !seen || unseenIds.length === 0) return;
    writeStored(key, JSON.stringify([...seen, ...unseenIds]));
  }, [key, seen, unseenIds]);

  return { count: unseenIds.length, unseenIds, markSeen };
}

export type Unseen = ReturnType<typeof useUnseenAssigned>;
export const UnseenContext = createContext<Unseen>({ count: 0, unseenIds: [], markSeen: () => {} });
export const useUnseen = () => useContext(UnseenContext);
