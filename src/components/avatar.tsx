import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Avatar de una persona. `src` ya llega resuelto por `resolveAvatarUrl`:
 * fotografía firmada, ilustración elegida de la biblioteca de Raíces o una
 * ilustración genérica. Solo si no hay ninguna imagen (p. ej. perfil reservado)
 * se muestra un monograma con las iniciales.
 */
export function Avatar({
  name,
  src,
  size = "md",
  className,
  tone = "sage",
}: {
  name: string;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
  tone?: "sage" | "forest" | "cream" | "sand";
}) {
  const sizes: Record<string, string> = {
    xs: "h-7 w-7 text-[10px]",
    sm: "h-9 w-9 text-[12px]",
    md: "h-11 w-11 text-[14px]",
    lg: "h-16 w-16 text-[19px]",
    xl: "h-24 w-24 text-[28px]",
    "2xl": "h-32 w-32 text-[36px]",
  };
  const tones: Record<string, string> = {
    sage: "bg-sage-light text-forest-ink",
    forest: "bg-forest text-cream",
    cream: "bg-cream text-forest",
    sand: "bg-sand text-ink/70",
  };
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "·";

  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-serif font-medium leading-none",
        sizes[size],
        tones[tone],
        className,
      )}
      aria-hidden={!!src}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        initials
      )}
    </span>
  );
}
