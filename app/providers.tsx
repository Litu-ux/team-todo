"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LazyMotion, MotionConfig } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import { ToastProvider } from "@/components/toast";
import { AppProvider } from "@/features/app/app-context";
import { isNativeApp, NativeBridge } from "@/features/app/native-bridge";

const loadMotionFeatures = () => import("@/features/motion-features").then((m) => m.default);

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // offlineFirst: try immediately; if the network is down, pause and retry when it returns.
          queries: { networkMode: "offlineFirst", staleTime: 30_000, refetchOnWindowFocus: true },
          mutations: { networkMode: "offlineFirst", retry: 2 },
        },
      }),
  );

  useEffect(() => {
    // The Android app already bundles every file, so it doesn't need the offline service worker.
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator && !isNativeApp()) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <QueryClientProvider client={client}>
      <LazyMotion features={loadMotionFeatures} strict>
        <MotionConfig reducedMotion="user">
          <ToastProvider>
            <AppProvider>{children}</AppProvider>
            <NativeBridge />
          </ToastProvider>
        </MotionConfig>
      </LazyMotion>
    </QueryClientProvider>
  );
}
