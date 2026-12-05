"use client";

import { Check, LogIn, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Sheet } from "@/components/sheet";
import { cn } from "@/components/ui";
import { useApp } from "./app-context";

export function TeamSwitcher({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { teams, team, setTeamId } = useApp();
  const router = useRouter();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Your teams">
      <ul className="px-3 pb-2 pt-1">
        {teams.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => {
                setTeamId(t.id);
                onOpenChange(false);
              }}
              className={cn("flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-surface-2", t.id === team?.id && "font-semibold")}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-meta font-bold text-accent">{t.name[0]?.toUpperCase()}</span>
              <span className="flex-1">{t.name}</span>
              {t.id === team?.id && <Check size={18} className="text-accent" aria-label="Current team" />}
            </button>
          </li>
        ))}
      </ul>
      <div className="mx-4 mb-4 border-t border-line pt-2">
        <button type="button" className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-accent hover:bg-surface-2" onClick={() => router.push("/onboarding?step=create")}>
          <Plus size={20} /> Create a team
        </button>
        <button type="button" className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-accent hover:bg-surface-2" onClick={() => router.push("/onboarding?step=join")}>
          <LogIn size={20} /> Join with a code
        </button>
      </div>
    </Sheet>
  );
}
