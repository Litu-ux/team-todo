"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LegalLinks } from "@/components/legal-page";
import { Button } from "@/components/ui";
import { useApp } from "@/features/app/app-context";
import { getRepository } from "@/features/data";
import { useSignIn } from "@/features/tasks/api";

const PENDING_JOIN_KEY = "teamtodo:pending-join";

export default function SignInPage() {
  const { ready, me, team, mode } = useApp();
  const router = useRouter();
  const signIn = useSignIn();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready || !me) return;
    let pending: string | null = null;
    try {
      pending = localStorage.getItem(PENDING_JOIN_KEY);
    } catch {
      /* ignore */
    }
    if (pending) router.replace(`/join?code=${encodeURIComponent(pending)}`);
    else router.replace(team ? "/tasks" : "/onboarding");
  }, [ready, me, team, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await signIn.mutateAsync(mode === "demo" ? { email: `${name}@demo`, name } : { email });
      if (!res.signedIn) setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col justify-center px-6 pt-safe pb-safe">
      <div className="mb-8">
        <div aria-hidden className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-fg">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="m8 12.5 2.8 2.8L16.5 9.5" />
          </svg>
        </div>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight">Get your team’s tasks done.</h1>
        <p className="mt-2 text-base text-muted">Add a task, set a date, assign it, tick it off. That’s it.</p>
      </div>

      {sent ? (
        <div className="rounded-card border border-line bg-surface p-5" role="status">
          <Mail className="text-accent" />
          <p className="mt-2 font-semibold">Check your email</p>
          <p className="mt-1 text-meta text-muted">We sent a sign-in link to {email}. Open it on this device.</p>
          <Button variant="ghost" className="mt-3 -ml-3" onClick={() => setSent(false)}>
            Use a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          {mode === "demo" ? (
            <label>
              <span className="text-meta font-medium">Your name</span>
              <input
                required
                autoFocus
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Mutaher"
                maxLength={60}
                className="mt-1 block min-h-12 w-full rounded-card border border-line bg-surface px-4 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
              />
            </label>
          ) : (
            <label>
              <span className="text-meta font-medium">Work email</span>
              <input
                required
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="mt-1 block min-h-12 w-full rounded-card border border-line bg-surface px-4 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
              />
            </label>
          )}
          {error && (
            <p role="alert" className="text-meta text-danger">
              {error}
            </p>
          )}
          <Button type="submit" disabled={signIn.isPending}>
            {mode === "demo" ? "Continue" : "Email me a sign-in link"}
          </Button>
          {mode === "supabase" && (
            <Button variant="secondary" onClick={() => getRepository().signInWithGoogle().catch((e: Error) => setError(e.message))}>
              <svg aria-hidden viewBox="0 0 24 24" width="18" height="18">
                <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8Z" />
                <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9A11 11 0 0 0 12 23Z" />
                <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 10l3.7-2.9Z" />
                <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4Z" />
              </svg>
              Continue with Google
            </Button>
          )}
          {mode === "demo" && (
            <p className="mt-2 text-center text-caption text-muted">
              Demo mode: data stays on this device. Join the sample team with code <span className="font-mono font-semibold text-fg">DESIGN</span>.
            </p>
          )}
        </form>
      )}
      <p className="mt-8 text-center text-caption text-muted">
        By continuing you agree to the{" "}
        <Link href="/terms" className="underline underline-offset-2">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>
      <LegalLinks className="mt-2" />
    </main>
  );
}
