import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Member, NewTask, Profile, Role, Task, TaskPatch, Team } from "@/lib/types";
import { RepoError, type Repository } from "./repository";

/** Production backend. Schema + RLS live in `supabase/migrations`. */
export class SupabaseRepository implements Repository {
  readonly mode = "supabase" as const;
  private sb: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.sb = createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }

  private fail(error: { message: string } | null): asserts error is null {
    if (error) throw new RepoError(error.message);
  }

  private async uid(): Promise<string> {
    const { data } = await this.sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new RepoError("Not signed in");
    return id;
  }

  async getCurrentUser(): Promise<Profile | null> {
    const { data } = await this.sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) return null;
    const { data: p, error } = await this.sb.from("profiles").select("id,name,avatar_url,color").eq("id", id).maybeSingle();
    this.fail(error);
    return (p as Profile | null) ?? null;
  }

  async signInWithEmail(email: string) {
    const { error } = await this.sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/tasks` },
    });
    this.fail(error);
    return { signedIn: false };
  }

  async signInWithGoogle() {
    const { error } = await this.sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/tasks` },
    });
    this.fail(error);
  }

  async signOut() {
    await this.sb.auth.signOut();
  }

  async updateProfile(patch: Partial<Pick<Profile, "name">>) {
    const id = await this.uid();
    const { data, error } = await this.sb.from("profiles").update(patch).eq("id", id).select("id,name,avatar_url,color").single();
    this.fail(error);
    return data as Profile;
  }

  async deleteAccount() {
    const { error } = await this.sb.rpc("delete_my_account");
    this.fail(error);
    await this.sb.auth.signOut();
  }

  onAuthChange(cb: () => void) {
    const { data } = this.sb.auth.onAuthStateChange(() => cb());
    return () => data.subscription.unsubscribe();
  }

  async listMyTeams() {
    const id = await this.uid();
    const { data, error } = await this.sb
      .from("memberships")
      .select("teams(id,name,invite_code,created_at)")
      .eq("user_id", id);
    this.fail(error);
    return (data ?? []).map((r) => (r as unknown as { teams: Team }).teams).filter(Boolean);
  }

  async createTeam(name: string) {
    const { data, error } = await this.sb.rpc("create_team", { team_name: name.trim() });
    this.fail(error);
    return data as Team;
  }

  async joinTeam(code: string) {
    const { data, error } = await this.sb.rpc("join_team", { code: code.trim() });
    this.fail(error);
    return data as Team;
  }

  async leaveTeam(teamId: string) {
    const id = await this.uid();
    const { error } = await this.sb.from("memberships").delete().eq("team_id", teamId).eq("user_id", id);
    this.fail(error);
  }

  async listMembers(teamId: string) {
    const { data, error } = await this.sb
      .from("memberships")
      .select("role,joined_at,profiles(id,name,avatar_url,color)")
      .eq("team_id", teamId);
    this.fail(error);
    type Row = { role: Role; joined_at: string; profiles: Profile };
    return ((data ?? []) as unknown as Row[]).map((r) => ({ ...r.profiles, role: r.role, joined_at: r.joined_at }) satisfies Member);
  }

  async removeMember(teamId: string, userId: string) {
    const { error } = await this.sb.from("memberships").delete().eq("team_id", teamId).eq("user_id", userId);
    this.fail(error);
  }

  async listTasks(teamId: string) {
    const { data, error } = await this.sb.from("tasks").select("*").eq("team_id", teamId);
    this.fail(error);
    return (data ?? []).map(normalizeTask);
  }

  async createTask(input: NewTask) {
    const created_by = await this.uid();
    const { data, error } = await this.sb
      .from("tasks")
      .insert({ ...input, title: input.title.trim(), created_by, sort_order: Date.now() })
      .select("*")
      .single();
    this.fail(error);
    return normalizeTask(data);
  }

  async updateTask(id: string, patch: TaskPatch) {
    // completed_at / completed_by are set by a database trigger when status changes.
    const { data, error } = await this.sb.from("tasks").update(patch).eq("id", id).select("*").single();
    this.fail(error);
    return normalizeTask(data);
  }

  async deleteTask(id: string) {
    const { error } = await this.sb.from("tasks").delete().eq("id", id);
    this.fail(error);
  }

  subscribe(teamId: string, cb: (e: { table: "tasks" | "memberships" }) => void) {
    const channel = this.sb
      .channel(`team:${teamId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `team_id=eq.${teamId}` }, () =>
        cb({ table: "tasks" }),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "memberships", filter: `team_id=eq.${teamId}` }, () =>
        cb({ table: "memberships" }),
      )
      .subscribe();
    return () => {
      void this.sb.removeChannel(channel);
    };
  }
}

/** Postgres returns `time` as `HH:mm:ss`; the app uses `HH:mm`. */
function normalizeTask(row: unknown): Task {
  const t = row as Task;
  return { ...t, due_time: t.due_time ? t.due_time.slice(0, 5) : null };
}
