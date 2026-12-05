"use client";

import { m } from "framer-motion";
import { Check } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { Profile } from "@/lib/types";

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return ((parts[0][0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** Initials on a stable per-user colour (Asana style). 20px in rows, 32px in pickers. */
export function Avatar({ person, size = 20, className }: { person: Pick<Profile, "name" | "color"> | null | undefined; size?: number; className?: string }) {
  if (!person) return null;
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white", className)}
      style={{ width: size, height: size, background: person.color, fontSize: Math.max(9, Math.round(size * 0.4)) }}
    >
      {initials(person.name)}
    </span>
  );
}

export function AvatarStack({ people, max = 4 }: { people: Pick<Profile, "id" | "name" | "color">[]; max?: number }) {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <span className="flex items-center" aria-label={`${people.length} members`}>
      {shown.map((p) => (
        <Avatar key={p.id} person={p} size={28} className="-ml-1.5 ring-2 ring-bg first:ml-0" />
      ))}
      {extra > 0 && (
        <span className="-ml-2 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-surface-2 px-1.5 text-caption font-semibold text-muted ring-2 ring-bg">
          +{extra}
        </span>
      )}
    </span>
  );
}

/**
 * Round checkbox. A real <button aria-pressed>. The visual circle is 24px; callers make the
 * whole row height the hit area (CLAUDE.md §7).
 */
export function CheckCircle({ checked, size = 24 }: { checked: boolean; size?: number }) {
  return (
    <m.span
      aria-hidden
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-150",
        checked ? "border-success bg-success" : "border-muted/60 bg-transparent",
      )}
      style={{ width: size, height: size }}
      animate={checked ? { scale: [1, 1.18, 1] } : { scale: 1 }}
      transition={{ duration: 0.15 }}
    >
      <Check className={cn("text-white transition-opacity duration-150 dark:text-bg", checked ? "opacity-100" : "opacity-0")} size={size * 0.62} strokeWidth={3.2} />
    </m.span>
  );
}

export function Chip({ active, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-meta font-medium transition-colors",
        active ? "border-accent/30 bg-accent-soft text-accent" : "border-line bg-surface text-fg hover:bg-surface-2",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Button({
  variant = "primary",
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-card px-5 text-base font-semibold transition-[background,opacity,transform] active:scale-[0.98] disabled:opacity-50",
        variant === "primary" && "bg-accent text-accent-fg hover:opacity-95",
        variant === "secondary" && "border border-line bg-surface text-fg hover:bg-surface-2",
        variant === "ghost" && "text-accent hover:bg-accent-soft",
        variant === "danger" && "border border-line bg-surface text-danger hover:bg-surface-2",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; badge?: number }[];
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="relative grid rounded-card bg-surface-2 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            type="button"
            aria-selected={selected}
            onClick={() => onChange(o.value)}
            className={cn("relative z-10 flex min-h-10 items-center justify-center gap-1.5 rounded-[9px] text-meta font-semibold transition-colors", selected ? "text-fg" : "text-muted")}
          >
            {selected && (
              <m.span layoutId={`seg-${label}`} className="absolute inset-0 -z-10 rounded-[9px] bg-surface shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
            )}
            {o.label}
            {!!o.badge && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold text-white dark:text-bg" aria-label={`${o.badge} new`}>
                {o.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 pb-10 pt-16 text-center">
      <div aria-hidden className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft">
        <Check className="text-accent" size={30} strokeWidth={2.5} />
      </div>
      <p className="text-base font-semibold">{title}</p>
      {body && <p className="mt-1 max-w-[280px] text-meta text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
