"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { useApp } from "@/features/app/app-context";
import { startTour } from "@/features/onboarding/tour";
import { useJoinTeam } from "@/features/tasks/api";

const PENDING_JOIN_KEY = "teamtodo:pending-join";

/** Invite link target: /join?code=XXXX. Signs you in first if needed, then joins. */
function Join() {
  const params = useSearchParams();
  const code = (params.get("code") ?? "").toUpperCase();
  const { ready, me, teams, setTeamId } = useApp();
  const join = useJoinTeam();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!ready || started.current) return;
    if (!code) return void router.replace("/onboarding?step=join");
    if (!me) {
      try {
        localStorage.setItem(PENDING_JOIN_KEY, code);
      } catch {
        /* ignore */
      }
      return void router.replace("/sign-in");
    }
    started.current = true;
    try {
      localStorage.removeItem(PENDING_JOIN_KEY);
    } catch {
      /* ignore */
    }
    const first = teams.length === 0;
    join
      .mutateAsync(code)
      .then((team) => {
        setTeamId(team.id);
        if (first) startTour();
        router.replace("/tasks");
      })
      .catch((e: Error) => setError(e.message));
  }, [ready, me, code, teams.length, join, router, setTeamId]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col items-center justify-center px-6 text-center">
      {error ? (
        <>
          <p className="text-lg font-semibold">Couldn’t join</p>
          <p className="mt-1 text-meta text-muted">{error}</p>
          <Button className="mt-5" onClick={() => router.replace("/onboarding?step=join")}>
            Enter a code
          </Button>
        </>
      ) : (
        <p className="text-muted" role="status">
          Joining team {code}…
        </p>
      )}
    </main>
  );
}

export default function JoinPage() {
  return (
    <Suspense>
      <Join />
    </Suspense>
  );
}
