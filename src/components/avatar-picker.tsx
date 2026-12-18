"use client";

import { AVATAR_CATALOG, illustrationUrl } from "@/lib/avatars";
import { cn } from "@/lib/utils";

/**
 * Selector de la biblioteca de avatares ilustrados de RAÍCES.
 * Muestra los personajes recortados en círculo y marca el elegido.
 */
export function AvatarPicker({
  value,
  onPick,
  disabled = false,
  compact = false,
  className,
}: {
  value: string | null;
  onPick: (key: string) => void;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label="Biblioteca de avatares ilustrados"
      className={cn("grid grid-cols-5 gap-2.5", compact && "gap-2", className)}
    >
      {AVATAR_CATALOG.map((c) => {
        const active = value === c.key;
        return (
          <button
            key={c.key}
            type="button"
            onClick={() => onPick(c.key)}
            disabled={disabled}
            aria-pressed={active}
            aria-label={`Ilustración: ${c.label}`}
            title={c.label}
            className={cn(
              "group relative aspect-square overflow-hidden rounded-full border-2 bg-cream transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sage/40 disabled:opacity-60",
              active ? "border-forest ring-4 ring-sage/45" : "border-transparent hover:-translate-y-0.5 hover:border-sage",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={illustrationUrl(c.key)} alt="" className="h-full w-full object-cover" loading="lazy" draggable={false} />
          </button>
        );
      })}
    </div>
  );
}
