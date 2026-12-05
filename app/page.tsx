"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useApp } from "@/features/app/app-context";

export default function Home() {
  const { ready, me, team } = useApp();
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    router.replace(!me ? "/sign-in" : team ? "/tasks" : "/onboarding");
  }, [ready, me, team, router]);
  return <main className="min-h-dvh" aria-busy="true" />;
}
