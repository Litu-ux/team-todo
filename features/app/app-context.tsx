"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getRepository } from "@/features/data";
import { qk, useMe, useMembers, useRealtime, useTeams } from "@/features/tasks/api";
import { useStored, writeStored } from "@/lib/storage";
import type { Member, Profile, Team } from "@/lib/types";

const TEAM_KEY = "teamtodo:team";

interface AppState {
  ready: boolean;
  mode: "demo" | "supabase";
  me: Profile | null;
  teams: Team[];
  team: Team | null;
  setTeamId: (id: string) => void;
  members: Member[];
  memberById: Map<string, Member>;
  isOwner: boolean;
}

const AppContext = createContext<AppState | null>(null);

export function useApp() {
  const v = useContext(AppContext);
  if (!v) throw new Error("useApp must be used inside <AppProvider>");
  return v;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const repo = getRepository();
  const meQ = useMe();
  const me = meQ.data ?? null;
  const teamsQ = useTeams(!!me);
  const teams = useMemo(() => teamsQ.data ?? [], [teamsQ.data]);
  const teamId = useStored(TEAM_KEY);

  // Re-read the session whenever auth changes (magic link return, sign-out in another tab…).
  useEffect(() => repo.onAuthChange(() => void qc.invalidateQueries()), [repo, qc]);

  const team = useMemo(() => teams.find((t) => t.id === teamId) ?? teams[0] ?? null, [teams, teamId]);

  const setTeamId = useCallback((id: string) => writeStored(TEAM_KEY, id), []);

  const membersQ = useMembers(team?.id);
  const members = useMemo(() => membersQ.data ?? [], [membersQ.data]);
  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  useRealtime(team?.id);

  // Keep "me" fresh when my profile changes through the members list.
  useEffect(() => {
    const mine = me ? memberById.get(me.id) : undefined;
    if (mine && me && mine.name !== me.name) qc.setQueryData(qk.me, { ...me, name: mine.name });
  }, [memberById, me, qc]);

  const ready = !meQ.isPending && (!me || !teamsQ.isPending);

  const value: AppState = {
    ready,
    mode: repo.mode,
    me,
    teams,
    team,
    setTeamId,
    members,
    memberById,
    isOwner: !!me && memberById.get(me.id)?.role === "owner",
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
