"use client";

import type { ReactNode } from "react";
import { Drawer } from "vaul";
import { cn } from "./ui";

/**
 * Bottom sheet (Vaul). Swipe down to close; stays above the on-screen keyboard
 * (Vaul repositions inputs using visualViewport). Desktop: centred column, max 640px.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  tall,
  hideTitle,
  onOpenAutoFocus,
  testId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  tall?: boolean;
  hideTitle?: boolean;
  onOpenAutoFocus?: (e: Event) => void;
  testId?: string;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/35 dark:bg-black/60" />
        <Drawer.Content
          data-testid={testId}
          onOpenAutoFocus={onOpenAutoFocus}
          aria-describedby={undefined}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 mx-auto flex w-full max-w-[640px] flex-col rounded-t-sheet bg-surface outline-none shadow-float",
            tall ? "h-[90dvh]" : "max-h-[92dvh]",
          )}
        >
          <div aria-hidden className="mx-auto mb-1 mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line" />
          <Drawer.Title className={cn("px-5 pb-1 pt-2 text-lg font-semibold", hideTitle && "sr-only")}>{title}</Drawer.Title>
          {description && <Drawer.Description className="px-5 text-meta text-muted">{description}</Drawer.Description>}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-safe">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
