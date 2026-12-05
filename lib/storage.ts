"use client";

import { useSyncExternalStore } from "react";

/** Tiny reactive wrapper around localStorage for per-device UI preferences. */
const listeners = new Set<() => void>();

export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* private mode / quota — preferences are best-effort */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function useStored(key: string | null): string | null {
  return useSyncExternalStore(
    subscribe,
    () => (key ? readStored(key) : null),
    () => null,
  );
}
