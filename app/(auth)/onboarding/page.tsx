"use client";

import { ArrowLeft, LogIn, Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { useApp } from "@/features/app/app-context";
import { startTour } from "@/features/onboarding/tour";
import { useCreateTeam, useJoinTeam } from "@/features/tasks/api";

function Onboarding() {
  const { ready, me, teams, setTeamId } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get("step");
  const [step, setStep] = useState<"choose" | "create" | "join">(initial === "create" || initial === "join" ? initial : "choose");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const create = useCreateTeam();
  const join = useJoinTeam();

  useEffect(() => {
    if (ready && !me) router.replace("/sign-in");
  }, [ready, me, router]);

  const done = (teamId: string, firstTeam: boolean) => {
    setTeamId(teamId);
    if (firstTeam) startTour();
    router.replace("/tasks");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const firstTeam = teams.length === 0;
    try {
      const team = step === "create" ? await create.mutateAsync(value) : await join.mutateAsync(value);
      done(team.id, firstTeam);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  const busy = create.isPending || join.isPending;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-6 pt-safe pb-safe">
      <div className="flex min-h-14 items-center">
        {(step !== "choose" || teams.length > 0) && (
          <button
            type="button"
            aria-label="Back"
            className="-ml-3 flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-2"
            onClick={() => (step === "choose" ? router.back() : (setStep("choose"), setError(null), setValue("")))}
          >
            <ArrowLeft size={22} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-center pb-16">
        {step === "choose" ? (
          <>
            <h1 className="text-[26px] font-bold tracking-tight">{me ? `Hi ${me.name.split(" ")[0]}! ` : ""}Set up your team</h1>
            <p className="mt-1 text-base text-muted">Create a new team, or join one with an invite code.</p>
            <div className="mt-6 flex flex-col gap-3">
              <button type="button" onClick={() => setStep("create")} className="flex min-h-20 items-center gap-4 rounded-card border border-line bg-surface p-4 text-left hover:border-accent">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <Plus size={22} />
                </span>
                <span>
                  <span className="block font-semibold">Create a team</span>
                  <span className="block text-meta text-muted">You’ll get a code to invite others.</span>
                </span>
              </button>
              <button type="button" onClick={() => setStep("join")} className="flex min-h-20 items-center gap-4 rounded-card border border-line bg-surface p-4 text-left hover:border-accent">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <LogIn size={22} />
                </span>
                <span>
                  <span className="block font-semibold">Join with a code</span>
                  <span className="block text-meta text-muted">Someone already invited you.</span>
                </span>
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={submit}>
            <h1 className="text-[26px] font-bold tracking-tight">{step === "create" ? "Name your team" : "Enter invite code"}</h1>
            <p className="mt-1 text-base text-muted">{step === "create" ? "You can invite teammates next." : "Ask a teammate for the code on their Team screen."}</p>
            <input
              key={step}
              required
              autoFocus
              value={value}
              onChange={(e) => setValue(step === "join" ? e.target.value.toUpperCase() : e.target.value)}
              placeholder={step === "create" ? "e.g. Design Squad" : "e.g. DESIGN"}
              aria-label={step === "create" ? "Team name" : "Invite code"}
              maxLength={step === "create" ? 60 : 12}
              autoCapitalize={step === "join" ? "characters" : "words"}
              className={`mt-6 block min-h-14 w-full rounded-card border border-line bg-surface px-4 text-lg outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 ${step === "join" ? "font-mono tracking-[0.2em]" : ""}`}
            />
            {error && (
              <p role="alert" className="mt-2 text-meta text-danger">
                {error}
              </p>
            )}
            <Button type="submit" className="mt-4 w-full" disabled={busy || !value.trim()}>
              {step === "create" ? "Create team" : "Join team"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense>
      <Onboarding />
    </Suspense>
  );
}
