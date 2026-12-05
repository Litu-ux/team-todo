"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ChevronRight, FileText, LifeBuoy, LogOut, Monitor, Moon, RotateCcw, ShieldCheck, Sparkles, Sun, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { Avatar, Button, cn } from "@/components/ui";
import { useApp } from "@/features/app/app-context";
import { getRepository, LocalRepository } from "@/features/data";
import { startTour } from "@/features/onboarding/tour";
import { useDeleteAccount, useSignOut, useUpdateProfile } from "@/features/tasks/api";
import { SITE } from "@/lib/site";
import { useStored, writeStored } from "@/lib/storage";

type Theme = "system" | "light" | "dark";
const THEME_KEY = "teamtodo:theme";

function applyTheme(t: Theme) {
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export default function SettingsPage() {
  const { me, members, mode } = useApp();
  const router = useRouter();
  const toast = useToast();
  const qc = useQueryClient();
  const signOut = useSignOut();
  const updateProfile = useUpdateProfile();
  const deleteAccount = useDeleteAccount();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [name, setName] = useState(me?.name ?? "");
  const theme = (useStored(THEME_KEY) as Theme | null) ?? "system";

  const chooseTheme = (t: Theme) => {
    writeStored(THEME_KEY, t);
    applyTheme(t);
  };

  if (!me) return null;
  const repo = getRepository();

  return (
    <main className="px-4 pb-8 pt-safe">
      <h1 className="pt-4 text-[22px] font-bold tracking-tight">Settings</h1>

      <section className="mt-5 rounded-card border border-line bg-surface p-4" aria-labelledby="profile-h">
        <h2 id="profile-h" className="sr-only">
          Profile
        </h2>
        <div className="flex items-center gap-3">
          <Avatar person={{ ...me, name: name || me.name }} size={48} />
          <form
            className="flex flex-1 gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!name.trim() || name.trim() === me.name) return;
              await updateProfile.mutateAsync(name.trim());
              toast.show({ message: "Name updated" });
            }}
          >
            <label className="flex-1">
              <span className="text-caption text-muted">Your name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="block min-h-11 w-full rounded-lg bg-surface-2 px-3 text-base outline-none focus:ring-2 focus:ring-accent" />
            </label>
            {name.trim() && name.trim() !== me.name && (
              <Button type="submit" className="self-end !min-h-11 px-4">
                Save
              </Button>
            )}
          </form>
        </div>
      </section>

      <section className="mt-5" aria-labelledby="theme-h">
        <h2 id="theme-h" className="px-1 pb-1.5 text-caption font-semibold uppercase tracking-wide text-muted">
          Appearance
        </h2>
        <div role="radiogroup" aria-labelledby="theme-h" className="grid grid-cols-3 gap-2">
          {(
            [
              ["system", "System", Monitor],
              ["light", "Light", Sun],
              ["dark", "Dark", Moon],
            ] as const
          ).map(([v, label, Icon]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={theme === v}
              onClick={() => chooseTheme(v)}
              className={cn("flex min-h-16 flex-col items-center justify-center gap-1 rounded-card border text-meta", theme === v ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line bg-surface")}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-5 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
        <button
          type="button"
          className="flex min-h-14 w-full items-center gap-3 px-4 text-left"
          onClick={() => {
            startTour();
            router.push("/tasks");
          }}
        >
          <Sparkles size={20} className="text-muted" /> Show tips again
        </button>
        <button
          type="button"
          className="flex min-h-14 w-full items-center gap-3 px-4 text-left text-danger"
          onClick={async () => {
            await signOut.mutateAsync();
            router.replace("/sign-in");
          }}
        >
          <LogOut size={20} /> Sign out
        </button>
      </section>

      <section className="mt-5 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface" aria-label="Help and legal">
        {(
          [
            ["/support", "Help & Support", LifeBuoy],
            ["/privacy", "Privacy Policy", ShieldCheck],
            ["/terms", "Terms of Use", FileText],
          ] as const
        ).map(([href, label, Icon]) => (
          <Link key={href} href={href} className="flex min-h-14 items-center gap-3 px-4">
            <Icon size={20} className="text-muted" />
            <span className="flex-1">{label}</span>
            <ChevronRight size={18} className="text-muted" />
          </Link>
        ))}
      </section>

      <section className="mt-5" aria-labelledby="danger-h">
        <h2 id="danger-h" className="sr-only">
          Delete account
        </h2>
        {!confirmDelete ? (
          <Button variant="danger" className="w-full" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={18} /> Delete account
          </Button>
        ) : (
          <div role="alertdialog" aria-label="Delete account" className="rounded-card border border-danger/30 bg-surface p-4">
            <p className="font-semibold">Delete your account?</p>
            <p className="mt-1 text-meta text-muted">
              Your profile and team memberships are removed permanently. Tasks you created stay with your teams without your name, and tasks assigned
              to you become unassigned. This can’t be undone.{" "}
              <Link href="/support#delete" className="text-accent underline">
                Learn more
              </Link>
            </p>
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
              <Button
                className="flex-1 !bg-danger !text-white dark:!text-bg"
                disabled={deleteAccount.isPending}
                onClick={async () => {
                  try {
                    await deleteAccount.mutateAsync();
                    writeStored("teamtodo:team", null);
                    router.replace("/sign-in");
                  } catch {
                    toast.show({ message: "Couldn’t delete your account. Please try again." });
                  }
                }}
              >
                Delete account
              </Button>
            </div>
          </div>
        )}
      </section>

      {mode === "demo" && repo instanceof LocalRepository && (
        <section className="mt-6 rounded-card border border-dashed border-line p-4" aria-labelledby="demo-h">
          <h2 id="demo-h" className="font-semibold">
            Demo mode
          </h2>
          <p className="mt-0.5 text-meta text-muted">Data is stored on this device. Switch to a teammate to see how assigning works. Open a second tab to see live updates.</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {members
              .filter((m) => m.id !== me.id)
              .map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-3 text-meta"
                    onClick={async () => {
                      await repo.switchUser(m.id);
                      await qc.invalidateQueries();
                      toast.show({ message: `You are now ${m.name}` });
                      router.push("/tasks");
                    }}
                  >
                    <Avatar person={m} size={22} /> Be {m.name.split(" ")[0]}
                  </button>
                </li>
              ))}
          </ul>
          <Button
            variant="secondary"
            className="mt-3 w-full"
            onClick={() => {
              repo.resetDemo();
              writeStored("teamtodo:team", null);
              void qc.invalidateQueries();
              router.replace("/sign-in");
            }}
          >
            <RotateCcw size={18} /> Reset demo data
          </Button>
        </section>
      )}

      <p className="mt-6 text-center text-caption text-muted">
        <Link href="/about" className="inline-flex min-h-11 items-center underline-offset-2 hover:underline">
          Team To-Do {SITE.version} · {mode === "demo" ? "Demo (on-device)" : "Synced with Supabase"}
        </Link>
      </p>
    </main>
  );
}
