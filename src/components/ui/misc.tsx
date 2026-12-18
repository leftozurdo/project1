import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "sand",
  children,
}: {
  className?: string;
  variant?: "sand" | "sage" | "forest" | "outline" | "white";
  children: React.ReactNode;
}) {
  const variants: Record<string, string> = {
    sand: "bg-sand text-ink/75",
    sage: "bg-sage-light text-forest-ink",
    forest: "bg-forest text-cream",
    outline: "border border-line bg-transparent text-stone",
    white: "bg-white/90 text-forest-ink backdrop-blur",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium leading-none tracking-wide",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-sand-deep bg-white/60 px-6 py-12 text-center",
        className,
      )}
    >
      {icon && (
        <div className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-sage-mist text-forest">
          {icon}
        </div>
      )}
      <h3 className="font-serif text-[1.35rem] text-ink">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-stone text-pretty">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Separador editorial con etiqueta */
export function SectionTitle({
  kicker,
  title,
  description,
  action,
  className,
}: {
  kicker?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="max-w-2xl space-y-2">
        {kicker && <p className="kicker">{kicker}</p>}
        <h2 className="font-serif text-[1.75rem] leading-[1.15] text-ink sm:text-[2rem]">{title}</h2>
        {description && (
          <p className="text-[15px] leading-relaxed text-stone text-pretty">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
