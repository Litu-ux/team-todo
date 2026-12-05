import type { Member, NewTask, Profile, Task, TaskPatch, Team } from "@/lib/types";

/**
 * The only door to persistence. Components never talk to Supabase (or localStorage) directly —
 * they go through the hooks in `features/tasks/api.ts`, which call this interface.
 */
export interface Repository {
  readonly mode: "demo" | "supabase";

  // Auth
  getCurrentUser(): Promise<Profile | null>;
  /** Demo mode: signs in immediately. Supabase mode: sends a magic link. */
  signInWithEmail(email: string, name?: string): Promise<{ signedIn: boolean }>;
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
  updateProfile(patch: Partial<Pick<Profile, "name">>): Promise<Profile>;
  onAuthChange(cb: () => void): () => void;
  /** Permanently deletes the signed-in user's account (see Privacy Policy) and signs out. */
  deleteAccount(): Promise<void>;

  // Teams
  listMyTeams(): Promise<Team[]>;
  createTeam(name: string): Promise<Team>;
  joinTeam(code: string): Promise<Team>;
  leaveTeam(teamId: string): Promise<void>;
  listMembers(teamId: string): Promise<Member[]>;
  removeMember(teamId: string, userId: string): Promise<void>;

  // Tasks
  listTasks(teamId: string): Promise<Task[]>;
  createTask(input: NewTask): Promise<Task>;
  updateTask(id: string, patch: TaskPatch): Promise<Task>;
  deleteTask(id: string): Promise<void>;

  /** Realtime: calls back whenever tasks or members of the team change elsewhere. */
  subscribe(teamId: string, cb: (event: { table: "tasks" | "memberships" }) => void): () => void;
}

export class RepoError extends Error {}
