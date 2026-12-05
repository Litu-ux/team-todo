"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useToast } from "@/components/toast";
import { getRepository } from "@/features/data";
import type { NewTask, Profile, Task, TaskPatch } from "@/lib/types";

/**
 * Typed data hooks. The only place UI code touches the repository (CLAUDE.md §9).
 * Every task mutation is optimistic and rolls back with a toast on failure (CLAUDE.md §6).
 */

export const qk = {
  me: ["me"] as const,
  teams: ["teams"] as const,
  members: (teamId: string) => ["members", teamId] as const,
  tasks: (teamId: string) => ["tasks", teamId] as const,
};

const repo = () => getRepository();

// ------------------------------------------------------------------ queries
export function useMe() {
  return useQuery({ queryKey: qk.me, queryFn: () => repo().getCurrentUser(), staleTime: Infinity });
}

export function useTeams(enabled: boolean) {
  return useQuery({ queryKey: qk.teams, queryFn: () => repo().listMyTeams(), enabled });
}

export function useMembers(teamId: string | undefined) {
  return useQuery({
    queryKey: qk.members(teamId ?? "none"),
    queryFn: () => repo().listMembers(teamId!),
    enabled: !!teamId,
  });
}

export function useTasks(teamId: string | undefined) {
  return useQuery({
    queryKey: qk.tasks(teamId ?? "none"),
    queryFn: () => repo().listTasks(teamId!),
    enabled: !!teamId,
  });
}

/** Live updates from teammates (Supabase Realtime, or BroadcastChannel in demo mode). */
export function useRealtime(teamId: string | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!teamId) return;
    return repo().subscribe(teamId, ({ table }) => {
      if (table === "tasks") void qc.invalidateQueries({ queryKey: qk.tasks(teamId) });
      else {
        void qc.invalidateQueries({ queryKey: qk.members(teamId) });
        void qc.invalidateQueries({ queryKey: qk.teams });
      }
    });
  }, [teamId, qc]);
}

// ------------------------------------------------------------------ task mutations
type Ctx = { prev?: Task[]; key: readonly unknown[] };

export function useCreateTask(me: Profile | null | undefined) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation<Task, Error, NewTask & { id: string }, Ctx>({
    mutationFn: (input) => repo().createTask(input),
    onMutate: async (input) => {
      const key = qk.tasks(input.team_id);
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Task[]>(key);
      const stamp = new Date().toISOString();
      const optimistic: Task = {
        id: input.id,
        team_id: input.team_id,
        title: input.title.trim(),
        notes: input.notes ?? null,
        due_date: input.due_date ?? null,
        due_time: input.due_time ?? null,
        assignee_id: input.assignee_id ?? null,
        status: "open",
        completed_at: null,
        completed_by: null,
        created_by: me?.id ?? "",
        created_at: stamp,
        updated_at: stamp,
        sort_order: Date.now(),
      };
      qc.setQueryData<Task[]>(key, (old = []) => [...old, optimistic]);
      return { prev, key };
    },
    onError: (_e, _v, ctx) => {
      if (ctx) qc.setQueryData(ctx.key, ctx.prev);
      toast.show({ message: "Couldn't add the task. Please try again." });
    },
    onSettled: (_d, _e, v) => qc.invalidateQueries({ queryKey: qk.tasks(v.team_id) }),
  });
}

export function useUpdateTask(teamId: string | undefined, me: Profile | null | undefined) {
  const qc = useQueryClient();
  const toast = useToast();
  const key = qk.tasks(teamId ?? "none");
  return useMutation<Task, Error, { id: string; patch: TaskPatch }, Ctx>({
    mutationFn: ({ id, patch }) => repo().updateTask(id, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Task[]>(key);
      qc.setQueryData<Task[]>(key, (old = []) =>
        old.map((t) => {
          if (t.id !== id) return t;
          const next: Task = { ...t, ...patch, updated_at: new Date().toISOString() };
          if (patch.status && patch.status !== t.status) {
            next.completed_at = patch.status === "done" ? new Date().toISOString() : null;
            next.completed_by = patch.status === "done" ? (me?.id ?? null) : null;
          }
          return next;
        }),
      );
      return { prev, key };
    },
    onError: (_e, _v, ctx) => {
      if (ctx) qc.setQueryData(ctx.key, ctx.prev);
      toast.show({ message: "Couldn't save that change. It has been undone." });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
}

export function useDeleteTask(teamId: string | undefined) {
  const qc = useQueryClient();
  const toast = useToast();
  const key = qk.tasks(teamId ?? "none");
  return useMutation<void, Error, string, Ctx>({
    mutationFn: (id) => repo().deleteTask(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Task[]>(key);
      qc.setQueryData<Task[]>(key, (old = []) => old.filter((t) => t.id !== id));
      return { prev, key };
    },
    onError: (_e, _v, ctx) => {
      if (ctx) qc.setQueryData(ctx.key, ctx.prev);
      toast.show({ message: "Couldn't delete the task." });
    },
    onSuccess: () => toast.show({ message: "Task deleted" }),
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
}

// ------------------------------------------------------------------ auth & teams
export function useSignIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ email, name }: { email: string; name?: string }) => repo().signInWithEmail(email, name),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repo().signOut(),
    onSuccess: () => qc.clear(),
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repo().deleteAccount(),
    onSuccess: () => qc.clear(),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => repo().updateProfile({ name }),
    onSuccess: (p) => {
      qc.setQueryData(qk.me, p);
      void qc.invalidateQueries({ queryKey: ["members"] });
    },
  });
}

export function useCreateTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => repo().createTeam(name),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.teams }),
  });
}

export function useJoinTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => repo().joinTeam(code),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.teams }),
  });
}

export function useLeaveTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (teamId: string) => repo().leaveTeam(teamId),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.teams }),
  });
}

export function useRemoveMember(teamId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => repo().removeMember(teamId!, userId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.members(teamId ?? "none") });
      void qc.invalidateQueries({ queryKey: qk.tasks(teamId ?? "none") });
    },
  });
}
