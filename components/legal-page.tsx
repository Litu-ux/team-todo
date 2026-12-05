"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/** Shared layout for Privacy, Terms, Support and About: readable column, back button, footer links. */
export function LegalPage({ title, updated, children }: { title: string; updated?: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <div className="min-h-dvh bg-surface">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/95 backdrop-blur pt-safe">
        <div className="mx-auto flex h-14 max-w-[680px] items-center gap-1 px-2">
          <button
            type="button"
            aria-label="Back"
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-2"
            onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
          >
            <ArrowLeft size={22} />
          </button>
          <span className="font-semibold">{title}</span>
        </div>
      </header>
      <main className="mx-auto max-w-[680px] px-5 pb-16 pt-6 pb-safe">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight">{title}</h1>
        {updated && <p className="mt-1 text-meta text-muted">Last updated {updated}</p>}
        <div className="legal mt-6">{children}</div>
        <LegalLinks className="mt-12 border-t border-line pt-6" />
      </main>
    </div>
  );
}

export function LegalLinks({ className = "" }: { className?: string }) {
  const links = [
    ["Privacy", "/privacy"],
    ["Terms", "/terms"],
    ["Support", "/support"],
    ["About", "/about"],
  ] as const;
  return (
    <nav aria-label="Legal" className={`flex flex-wrap justify-center gap-x-1 text-caption text-muted ${className}`}>
      {links.map(([label, href]) => (
        <Link key={href} href={href} className="inline-flex min-h-11 items-center px-2 underline-offset-2 hover:text-fg hover:underline">
          {label}
        </Link>
      ))}
    </nav>
  );
}
