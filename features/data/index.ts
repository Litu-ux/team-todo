import { LocalRepository } from "./local-repository";
import type { Repository } from "./repository";

let repo: Repository | null = null;

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Supabase client code (~130 KB gz) is loaded on demand, so the first load stays small
 * (CLAUDE.md §7) and demo mode never downloads it.
 */
class LazySupabaseRepository implements Repository {
  readonly mode = "supabase" as const;
  private impl: Promise<Repository> | null = null;

  private load(): Promise<Repository> {
    this.impl ??= import("./supabase-repository").then((m) => new m.SupabaseRepository(SUPABASE_URL!, SUPABASE_KEY!));
    return this.impl;
  }

  getCurrentUser: Repository["getCurrentUser"] = async () => (await this.load()).getCurrentUser();
  signInWithEmail: Repository["signInWithEmail"] = async (e, n) => (await this.load()).signInWithEmail(e, n);
  signInWithGoogle: Repository["signInWithGoogle"] = async () => (await this.load()).signInWithGoogle();
  signOut: Repository["signOut"] = async () => (await this.load()).signOut();
  deleteAccount: Repository["deleteAccount"] = async () => (await this.load()).deleteAccount();
  updateProfile: Repository["updateProfile"] = async (p) => (await this.load()).updateProfile(p);
  listMyTeams: Repository["listMyTeams"] = async () => (await this.load()).listMyTeams();
  createTeam: Repository["createTeam"] = async (n) => (await this.load()).createTeam(n);
  joinTeam: Repository["joinTeam"] = async (c) => (await this.load()).joinTeam(c);
  leaveTeam: Repository["leaveTeam"] = async (t) => (await this.load()).leaveTeam(t);
  listMembers: Repository["listMembers"] = async (t) => (await this.load()).listMembers(t);
  removeMember: Repository["removeMember"] = async (t, u) => (await this.load()).removeMember(t, u);
  listTasks: Repository["listTasks"] = async (t) => (await this.load()).listTasks(t);
  createTask: Repository["createTask"] = async (i) => (await this.load()).createTask(i);
  updateTask: Repository["updateTask"] = async (id, p) => (await this.load()).updateTask(id, p);
  deleteTask: Repository["deleteTask"] = async (id) => (await this.load()).deleteTask(id);

  onAuthChange(cb: () => void) {
    return this.deferSubscription((r) => r.onAuthChange(cb));
  }

  subscribe(teamId: string, cb: Parameters<Repository["subscribe"]>[1]) {
    return this.deferSubscription((r) => r.subscribe(teamId, cb));
  }

  private deferSubscription(attach: (r: Repository) => () => void) {
    let cancelled = false;
    let off: (() => void) | null = null;
    void this.load().then((r) => {
      if (!cancelled) off = attach(r);
    });
    return () => {
      cancelled = true;
      off?.();
    };
  }
}

/**
 * Uses Supabase when NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are set,
 * otherwise a fully working local demo backend.
 */
export function getRepository(): Repository {
  repo ??= SUPABASE_URL && SUPABASE_KEY ? new LazySupabaseRepository() : new LocalRepository();
  return repo;
}

export { LocalRepository } from "./local-repository";
export { RepoError, type Repository } from "./repository";
