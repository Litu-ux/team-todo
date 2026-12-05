export type Role = "owner" | "member";
export type TaskStatus = "open" | "done";

export interface Profile {
  id: string;
  name: string;
  avatar_url: string | null;
  color: string;
}

export interface Team {
  id: string;
  name: string;
  invite_code: string;
  created_at: string;
}

export interface Member extends Profile {
  role: Role;
  joined_at: string;
}

export interface Task {
  id: string;
  team_id: string;
  title: string;
  notes: string | null;
  /** Calendar date, `YYYY-MM-DD`. Never a timestamp (see CLAUDE.md §4). */
  due_date: string | null;
  /** Optional wall-clock time, `HH:mm`. */
  due_time: string | null;
  assignee_id: string | null;
  status: TaskStatus;
  completed_at: string | null;
  completed_by: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  sort_order: number;
}

export type NewTask = Pick<Task, "team_id" | "title"> &
  Partial<Pick<Task, "id" | "notes" | "due_date" | "due_time" | "assignee_id">>;

export type TaskPatch = Partial<
  Pick<Task, "title" | "notes" | "due_date" | "due_time" | "assignee_id" | "status">
>;
