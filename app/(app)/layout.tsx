"use client";

import { CheckSquare, Settings, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { cn } from "@/components/ui";
import { useApp } from "@/features/app/app-context";
import { useTasks } from "@/features/tasks/api";
import { UnseenContext, useUnseenAssigned } from "@/features/tasks/use-unseen";

const TABS = [
  { href: "/tasks", label: "My tasks", Icon: CheckSquare },
  { href: "/team", label: "Team", Icon: Users },
  { href: "/settings", label: "Settings", Icon: Settings },
] as const;

export default function AppLayout({ children }: { children: ReactNode }) {
  const { ready, me, team } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const tasksQ = useTasks(team?.id);
  const unseen = useUnseenAssigned(tasksQ.data, me?.id);

  useEffect(() => {
    if (!ready) return;
    if (!me) router.replace("/sign-in");
    else if (!team) router.replace("/onboarding");
  }, [ready, me, team, router]);

  return (
    <UnseenContext.Provider value={unseen}>
      <div className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col bg-bg pb-[calc(64px+env(safe-area-inset-bottom))]">
        {ready && me && team ? children : <ShellSkeleton />}
      </div>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur pb-safe">
        <ul className="mx-auto grid h-16 max-w-[640px] grid-cols-3">
          {TABS.map(({ href, label, Icon }) => {
            const active = pathname.startsWith(href);
            const badge = href === "/tasks" ? unseen.count : 0;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn("relative flex h-full flex-col items-center justify-center gap-0.5 text-caption font-medium", active ? "text-accent" : "text-muted")}
                >
                  <span className="relative">
                    <Icon size={22} strokeWidth={active ? 2.4 : 2} aria-hidden />
                    {badge > 0 && (
                      <span className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white dark:text-bg" data-testid="tab-badge">
                        {badge}
                        <span className="sr-only"> newly assigned to you</span>
                      </span>
                    )}
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </UnseenContext.Provider>
  );
}

function ShellSkeleton() {
  return (
    <div className="px-4 pt-6" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-7 w-40" />
      <div className="skeleton mt-5 h-11 w-full" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="mt-4 flex items-center gap-3">
          <div className="skeleton h-6 w-6 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
