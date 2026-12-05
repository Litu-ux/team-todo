"use client";

import { AnimatePresence, m } from "framer-motion";
import { useCallback, useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui";
import { useStored, writeStored } from "@/lib/storage";

export const TOUR_KEY = "teamtodo:tour";

const STEPS = [
  { target: "fab", title: "Add", body: "Tap + to add a task. Type “tomorrow 4pm @sam” to set the date and assignee as you go." },
  { target: "row", title: "Assign", body: "Tap any task to set a due date or assign it to a teammate. Swipe left for quick actions." },
  { target: "check", title: "Done", body: "Tap the circle when it’s finished, or swipe right. You can always undo." },
] as const;

export function startTour() {
  writeStored(TOUR_KEY, "pending");
}

/** Optional 3-step tooltip tour, Things style (CLAUDE.md §5.8). */
export function Tour({ ready }: { ready: boolean }) {
  const pending = useStored(TOUR_KEY) === "pending";
  const [current, setStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = ready && pending ? current : null;

  const measure = useCallback(() => {
    if (step === null) return;
    const el = document.querySelector<HTMLElement>(`[data-tour="${STEPS[step].target}"]`);
    setRect(el ? el.getBoundingClientRect() : null);
  }, [step]);

  useLayoutEffect(() => {
    // Measuring the DOM after layout is exactly what layout effects are for.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const finish = () => {
    writeStored(TOUR_KEY, "done");
    setStep(0);
  };

  if (step === null) return null;
  const s = STEPS[step];
  const pad = 6;
  const below = rect ? rect.top < window.innerHeight / 2 : false;

  return (
    <AnimatePresence>
      <m.div key="tour" className="fixed inset-0 z-[70]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="dialog" aria-modal="true" aria-label={`Tip ${step + 1} of ${STEPS.length}: ${s.title}`}>
        {rect ? (
          <div
            aria-hidden
            className="pointer-events-none absolute rounded-card transition-all duration-200"
            style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)" }}
          />
        ) : (
          <div aria-hidden className="absolute inset-0 bg-black/55" />
        )}
        <m.div
          key={step}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute inset-x-4 mx-auto max-w-[400px] rounded-sheet bg-surface p-5 shadow-float"
          style={rect ? (below ? { top: rect.bottom + 16 } : { bottom: window.innerHeight - rect.top + 16 }) : { top: "35%" }}
        >
          <p className="text-caption font-semibold uppercase tracking-wide text-accent">
            {step + 1} of {STEPS.length}
          </p>
          <p className="mt-1 text-lg font-semibold">{s.title}</p>
          <p className="mt-1 text-meta text-muted">{s.body}</p>
          <div className="mt-4 flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={finish}>
              Skip
            </Button>
            <Button className="flex-1" autoFocus onClick={() => (step < STEPS.length - 1 ? setStep(step + 1) : finish())}>
              {step < STEPS.length - 1 ? "Next" : "Got it"}
            </Button>
          </div>
        </m.div>
      </m.div>
    </AnimatePresence>
  );
}
