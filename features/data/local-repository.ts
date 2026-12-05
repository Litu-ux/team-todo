import { addDays } from "date-fns";
import { toISODate } from "@/lib/dates";
import type { Member, NewTask, Profile, Role, Task, TaskPatch, Team } from "@/lib/types";
import { RepoError, type Repository } from "./repository";

/**
 * Demo backend: everything lives in localStorage, and a BroadcastChannel stands in for
 * Supabase Realtime, so two tabs behave like two teammates' phones.
 */

interface Membership {
  team_id: string;
  user_id: string;
  role: Role;
  joined_at: string;
}

interface DB {
  version: 1;
  profiles: Profile[];
  teams: Team[];
  memberships: Membership[];
  tasks: Task[];
}

const DB_KEY = "teamtodo:db:v1";
const SESSION_KEY = "teamtodo:session";
const CHANNEL = "teamtodo";

export const AVATAR_COLORS = ["#4F46E5", "#0369A1", "#047857", "#B45309", "#BE185D", "#7C3AED", "#B91C1C", "#0F766E"];

const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

function colorFor(seed: string): string {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function seed(): DB {
  const team: Team = { id: uid(), name: "Design Squad", invite_code: "DESIGN", created_at: now() };
  const people: Profile[] = [
    { id: uid(), name: "Ana Costa", avatar_url: null, color: "#BE185D" },
    { id: uid(), name: "Sam Lee", avatar_url: null, color: "#0369A1" },
    { id: uid(), name: "Rafi Ahmed", avatar_url: null, color: "#047857" },
    { id: uid(), name: "Nadia Islam", avatar_url: null, color: "#B45309" },
  ];
  const [ana, sam, rafi, nadia] = people;
  const d = (n: number) => toISODate(addDays(new Date(), n));
  const t = (title: string, by: Profile, who: Profile | null, due: string | null, time: string | null = null, extra: Partial<Task> = {}): Task => ({
    id: uid(),
    team_id: team.id,
    title,
    notes: null,
    due_date: due,
    due_time: time,
    assignee_id: who?.id ?? null,
    status: "open",
    completed_at: null,
    completed_by: null,
    created_by: by.id,
    created_at: now(),
    updated_at: now(),
    sort_order: 0,
    ...extra,
  });
  const yesterday = new Date(Date.now() - 864e5).toISOString();
  return {
    version: 1,
    profiles: people,
    teams: [team],
    memberships: people.map((p, i) => ({ team_id: team.id, user_id: p.id, role: i === 0 ? "owner" : "member", joined_at: now() })),
    tasks: [
      t("Send revised invoice to Orbit", ana, sam, d(-1), "17:00"),
      t("Finalize onboarding copy", sam, ana, d(0), "15:00", { notes: "Keep it under 3 screens. Check tone with Nadia." }),
      t("Review pull request #42", rafi, ana, d(0)),
      t("Book meeting room for retro", nadia, nadia, d(0), "11:00"),
      t("Prepare sprint demo", ana, rafi, d(2)),
      t("Update icon set to Lucide", sam, sam, d(4)),
      t("Quarterly planning draft", ana, ana, d(12)),
      t("Order new team mugs", nadia, null, null),
      t("Collect feedback from beta users", rafi, ana, null),
      t("Fix login button contrast", sam, rafi, d(-2), null, { status: "done", completed_at: yesterday, completed_by: rafi.id }),
      t("Write release notes", ana, ana, d(-1), null, { status: "done", completed_at: new Date().toISOString(), completed_by: ana.id }),
    ],
  };
}

export class LocalRepository implements Repository {
  readonly mode = "demo" as const;
  private channel: BroadcastChannel | null = null;
  private listeners = new Set<(e: { table: "tasks" | "memberships" }) => void>();
  private authListeners = new Set<() => void>();

  constructor() {
    if (typeof window === "undefined") return;
    if ("BroadcastChannel" in window) {
      this.channel = new BroadcastChannel(CHANNEL);
      this.channel.onmessage = (ev: MessageEvent<{ table: "tasks" | "memberships" }>) => {
        this.listeners.forEach((l) => l(ev.data));
      };
    }
  }

  // ---------- storage helpers ----------
  private read(): DB {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) return JSON.parse(raw) as DB;
    } catch {
      /* fall through to seed */
    }
    const db = seed();
    this.write(db, false);
    return db;
  }

  private write(db: DB, broadcast: false | "tasks" | "memberships" = "tasks") {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      throw new RepoError("Storage is full or unavailable");
    }
    if (broadcast) this.channel?.postMessage({ table: broadcast });
  }

  private sessionId(): string | null {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  }

  private requireUser(db: DB): Profile {
    const id = this.sessionId();
    const me = db.profiles.find((p) => p.id === id);
    if (!me) throw new RepoError("Not signed in");
    return me;
  }

  private requireMember(db: DB, teamId: string, userId: string) {
    if (!db.memberships.some((m) => m.team_id === teamId && m.user_id === userId)) {
      throw new RepoError("You are not a member of this team");
    }
  }

  private async delay<T>(v: T): Promise<T> {
    // Tiny async hop so optimistic UI paths are exercised the same way as with a network.
    await new Promise((r) => setTimeout(r, 30));
    return v;
  }

  // ---------- auth ----------
  async getCurrentUser() {
    const db = this.read();
    const id = this.sessionId();
    return this.delay(db.profiles.find((p) => p.id === id) ?? null);
  }

  async signInWithEmail(email: string, name?: string) {
    const db = this.read();
    const display = (name ?? email.split("@")[0]).trim() || "Teammate";
    let me = db.profiles.find((p) => p.name.toLowerCase() === display.toLowerCase());
    if (!me) {
      me = { id: uid(), name: display, avatar_url: null, color: colorFor(display) };
      db.profiles.push(me);
      this.write(db, false);
    }
    localStorage.setItem(SESSION_KEY, me.id);
    this.authListeners.forEach((l) => l());
    return this.delay({ signedIn: true });
  }

  /** Demo only: act as an existing teammate. */
  async switchUser(userId: string) {
    localStorage.setItem(SESSION_KEY, userId);
    this.authListeners.forEach((l) => l());
  }

  async signInWithGoogle() {
    throw new RepoError("Google sign-in needs Supabase. Use your name to try the demo.");
  }

  async signOut() {
    localStorage.removeItem(SESSION_KEY);
    this.authListeners.forEach((l) => l());
  }

  async updateProfile(patch: Partial<Pick<Profile, "name">>) {
    const db = this.read();
    const me = this.requireUser(db);
    if (patch.name !== undefined) me.name = patch.name.trim() || me.name;
    this.write(db, "memberships");
    return this.delay({ ...me });
  }

  onAuthChange(cb: () => void) {
    this.authListeners.add(cb);
    const onStorage = (e: StorageEvent) => e.key === SESSION_KEY && cb();
    window.addEventListener("storage", onStorage);
    return () => {
      this.authListeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  }

  async deleteAccount() {
    const db = this.read();
    const me = this.requireUser(db);
    const myTeams = new Set(db.memberships.filter((m) => m.user_id === me.id).map((m) => m.team_id));
    db.memberships = db.memberships.filter((m) => m.user_id !== me.id);
    db.profiles = db.profiles.filter((p) => p.id !== me.id);
    db.tasks.forEach((t) => {
      if (t.assignee_id === me.id) t.assignee_id = null;
    });
    // Teams left with no members are removed together with their tasks.
    const empty = [...myTeams].filter((id) => !db.memberships.some((m) => m.team_id === id));
    db.teams = db.teams.filter((t) => !empty.includes(t.id));
    db.tasks = db.tasks.filter((t) => !empty.includes(t.team_id));
    this.write(db, "memberships");
    await this.signOut();
  }

  resetDemo() {
    localStorage.removeItem(DB_KEY);
    localStorage.removeItem(SESSION_KEY);
  }

  // ---------- teams ----------
  async listMyTeams() {
    const db = this.read();
    const me = this.requireUser(db);
    const ids = new Set(db.memberships.filter((m) => m.user_id === me.id).map((m) => m.team_id));
    return this.delay(db.teams.filter((t) => ids.has(t.id)));
  }

  async createTeam(name: string) {
    const db = this.read();
    const me = this.requireUser(db);
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const team: Team = { id: uid(), name: name.trim(), invite_code: code, created_at: now() };
    db.teams.push(team);
    db.memberships.push({ team_id: team.id, user_id: me.id, role: "owner", joined_at: now() });
    this.write(db, "memberships");
    return this.delay(team);
  }

  async joinTeam(code: string) {
    const db = this.read();
    const me = this.requireUser(db);
    const team = db.teams.find((t) => t.invite_code.toUpperCase() === code.trim().toUpperCase());
    if (!team) throw new RepoError("No team found with that code");
    if (!db.memberships.some((m) => m.team_id === team.id && m.user_id === me.id)) {
      db.memberships.push({ team_id: team.id, user_id: me.id, role: "member", joined_at: now() });
      this.write(db, "memberships");
    }
    return this.delay(team);
  }

  async leaveTeam(teamId: string) {
    const db = this.read();
    const me = this.requireUser(db);
    db.memberships = db.memberships.filter((m) => !(m.team_id === teamId && m.user_id === me.id));
    this.write(db, "memberships");
  }

  async listMembers(teamId: string) {
    const db = this.read();
    const me = this.requireUser(db);
    this.requireMember(db, teamId, me.id);
    const members: Member[] = db.memberships
      .filter((m) => m.team_id === teamId)
      .map((m) => {
        const p = db.profiles.find((x) => x.id === m.user_id)!;
        return { ...p, role: m.role, joined_at: m.joined_at };
      });
    return this.delay(members);
  }

  async removeMember(teamId: string, userId: string) {
    const db = this.read();
    const me = this.requireUser(db);
    const mine = db.memberships.find((m) => m.team_id === teamId && m.user_id === me.id);
    if (mine?.role !== "owner") throw new RepoError("Only owners can remove members");
    db.memberships = db.memberships.filter((m) => !(m.team_id === teamId && m.user_id === userId));
    db.tasks.forEach((t) => {
      if (t.team_id === teamId && t.assignee_id === userId) t.assignee_id = null;
    });
    this.write(db, "memberships");
  }

  // ---------- tasks ----------
  async listTasks(teamId: string) {
    const db = this.read();
    const me = this.requireUser(db);
    this.requireMember(db, teamId, me.id);
    return this.delay(db.tasks.filter((t) => t.team_id === teamId));
  }

  async createTask(input: NewTask) {
    const db = this.read();
    const me = this.requireUser(db);
    this.requireMember(db, input.team_id, me.id);
    const title = input.title.trim();
    if (title.length < 1 || title.length > 200) throw new RepoError("Title must be 1–200 characters");
    const task: Task = {
      id: input.id ?? uid(),
      team_id: input.team_id,
      title,
      notes: input.notes ?? null,
      due_date: input.due_date ?? null,
      due_time: input.due_time ?? null,
      assignee_id: input.assignee_id ?? null,
      status: "open",
      completed_at: null,
      completed_by: null,
      created_by: me.id,
      created_at: now(),
      updated_at: now(),
      sort_order: Date.now(),
    };
    db.tasks.push(task);
    this.write(db);
    return this.delay(task);
  }

  async updateTask(id: string, patch: TaskPatch) {
    const db = this.read();
    const me = this.requireUser(db);
    const task = db.tasks.find((t) => t.id === id);
    if (!task) throw new RepoError("Task not found");
    this.requireMember(db, task.team_id, me.id);
    if (patch.status && patch.status !== task.status) {
      task.completed_at = patch.status === "done" ? now() : null;
      task.completed_by = patch.status === "done" ? me.id : null;
    }
    Object.assign(task, patch, { updated_at: now() });
    this.write(db);
    return this.delay({ ...task });
  }

  async deleteTask(id: string) {
    const db = this.read();
    const me = this.requireUser(db);
    const task = db.tasks.find((t) => t.id === id);
    if (!task) return;
    this.requireMember(db, task.team_id, me.id);
    db.tasks = db.tasks.filter((t) => t.id !== id);
    this.write(db);
  }

  subscribe(_teamId: string, cb: (e: { table: "tasks" | "memberships" }) => void) {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }
}
