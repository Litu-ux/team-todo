"use client";

import { useEffect } from "react";

type CapWindow = Window & { Capacitor?: { isNativePlatform?: () => boolean } };

export function isNativeApp() {
  return typeof window !== "undefined" && !!(window as CapWindow).Capacitor?.isNativePlatform?.();
}

/**
 * Android integration (only runs inside the Capacitor app):
 * the hardware back button closes an open sheet first, then goes back, then exits.
 */
export function NativeBridge() {
  useEffect(() => {
    if (!isNativeApp()) return;
    let remove: (() => void) | undefined;
    void import("@capacitor/app").then(async ({ App }) => {
      const handle = await App.addListener("backButton", ({ canGoBack }) => {
        const openDialog = document.querySelector('[role="dialog"][data-state="open"], [role="dialog"][aria-modal="true"]');
        if (openDialog) {
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          (document.activeElement as HTMLElement | null)?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          return;
        }
        const atRoot = ["/tasks", "/tasks/", "/sign-in", "/sign-in/", "/"].includes(window.location.pathname);
        if (canGoBack && !atRoot) window.history.back();
        else void App.exitApp();
      });
      remove = () => void handle.remove();
    });
    return () => remove?.();
  }, []);
  return null;
}
