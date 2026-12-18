"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Panel lateral (estilo sheet). Se usa para la navegación móvil y para
 * la vista rápida de una persona en el árbol.
 */
export function Sheet({
  open,
  onOpenChange,
  side = "right",
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: "left" | "right" | "bottom";
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const sideClasses =
    side === "left"
      ? "sheet-left inset-y-0 left-0 h-full w-[86vw] max-w-sm rounded-r-[1.75rem]"
      : side === "bottom"
        ? "sheet-bottom inset-x-0 bottom-0 max-h-[88dvh] w-full rounded-t-[1.75rem]"
        : "sheet-right inset-y-0 right-0 h-full w-full max-w-md rounded-l-[1.75rem]";

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[3px] data-[state=open]:animate-fade" />
        <DialogPrimitive.Content
          className={cn(
            "fixed z-50 flex flex-col border border-line bg-cream shadow-lift",
            sideClasses,
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-6">
            <div>
              <DialogPrimitive.Title className="font-serif text-[1.4rem] leading-tight text-ink">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-1 text-sm text-stone">
                  {description}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-stone transition-colors hover:bg-sand hover:text-ink"
              aria-label="Cerrar"
            >
              <X className="h-4.5 w-4.5" />
            </DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
