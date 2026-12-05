"use client";

import { Copy, LogOut, Share2, UserMinus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { Avatar, Button } from "@/components/ui";
import { useApp } from "@/features/app/app-context";
import { useLeaveTeam, useRemoveMember, useTasks } from "@/features/tasks/api";

export default function TeamPage() {
  const { team, members, me, isOwner } = useApp();
  const toast = useToast();
  const router = useRouter();
  const tasksQ = useTasks(team?.id);
  const leave = useLeaveTeam();
  const remove = useRemoveMember(team?.id);
  const [confirm, setConfirm] = useState<null | { kind: "leave" } | { kind: "remove"; id: string; name: string }>(null);

  if (!team || !me) return null;
  const link = typeof window !== "undefined" ? `${window.location.origin}/join?code=${team.invite_code}` : "";
  const openCount = (id: string) => (tasksQ.data ?? []).filter((t) => t.status === "open" && t.assignee_id === id).length;
  const sorted = [...members].sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === "owner" ? -1 : 1));

  const share = async () => {
    const text = `Join “${team.name}” on Team To-Do. Code: ${team.invite_code}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Join my team", text, url: link });
        return;
      } catch {
        /* cancelled — fall back to copy */
      }
    }
    await copy();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.show({ message: "Invite link copied" });
    } catch {
      toast.show({ message: `Invite code: ${team.invite_code}` });
    }
  };

  return (
    <main className="px-4 pt-safe">
      <h1 className="pt-4 text-[22px] font-bold tracking-tight">Team</h1>
      <p className="text-meta text-muted">{team.name}</p>

      <section className="mt-5 rounded-card border border-line bg-surface p-4" aria-labelledby="invite-h">
        <h2 id="invite-h" className="font-semibold">
          Invite teammates
        </h2>
        <p className="mt-0.5 text-meta text-muted">Share the link, or have them enter this code.</p>
        <div className="mt-3 flex items-center justify-between rounded-lg bg-surface-2 px-4 py-3">
          <span className="font-mono text-xl font-bold tracking-[0.2em]" data-testid="invite-code">
            {team.invite_code}
          </span>
          <button type="button" onClick={copy} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface" aria-label="Copy invite link">
            <Copy size={18} />
          </button>
        </div>
        <Button className="mt-3 w-full" onClick={share}>
          <Share2 size={18} /> Invite
        </Button>
      </section>

      <section className="mt-6" aria-labelledby="members-h">
        <h2 id="members-h" className="px-1 pb-1.5 text-caption font-semibold uppercase tracking-wide text-muted">
          Members · {members.length}
        </h2>
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {sorted.map((m) => (
            <li key={m.id} className="flex min-h-16 items-center gap-3 px-4 py-2">
              <Avatar person={m} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {m.name}
                  {m.id === me.id && <span className="font-normal text-muted"> (you)</span>}
                </p>
                <p className="text-caption text-muted">
                  {m.role === "owner" ? "Owner" : "Member"} · {openCount(m.id)} open
                </p>
              </div>
              {isOwner && m.id !== me.id && (
                <button type="button" aria-label={`Remove ${m.name}`} onClick={() => setConfirm({ kind: "remove", id: m.id, name: m.name })} className="flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-surface-2">
                  <UserMinus size={18} />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {confirm && (
        <div role="alertdialog" aria-label="Confirm" className="mt-4 rounded-card border border-danger/30 bg-surface p-4">
          <p className="font-semibold">{confirm.kind === "leave" ? `Leave ${team.name}?` : `Remove ${confirm.name}?`}</p>
          <p className="mt-0.5 text-meta text-muted">
            {confirm.kind === "leave" ? "You’ll lose access to the team’s tasks. Tasks assigned to you become unassigned." : "Their open tasks become unassigned."}
          </p>
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              className="flex-1 !bg-danger !text-white dark:!text-bg"
              onClick={async () => {
                if (confirm.kind === "leave") {
                  await leave.mutateAsync(team.id);
                  router.replace("/tasks");
                } else {
                  await remove.mutateAsync(confirm.id);
                  toast.show({ message: `${confirm.name} removed` });
                }
                setConfirm(null);
              }}
            >
              {confirm.kind === "leave" ? "Leave" : "Remove"}
            </Button>
          </div>
        </div>
      )}

      <Button variant="danger" className="mb-8 mt-6 w-full" onClick={() => setConfirm({ kind: "leave" })}>
        <LogOut size={18} /> Leave team
      </Button>
    </main>
  );
}
