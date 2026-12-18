import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({
  kicker,
  title,
  description,
  actions,
  backHref,
  backLabel,
  className,
}: {
  kicker?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  className?: string;
}) {
  return (
    <header className={cn("mb-8", className)}>
      {backHref && (
        <Link
          href={backHref}
          className="mb-5 inline-flex items-center gap-1.5 text-[13px] text-stone transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          {backLabel ?? "Volver"}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="max-w-2xl">
          {kicker && <p className="kicker mb-2.5">{kicker}</p>}
          <h1 className="font-serif text-[2.15rem] leading-[1.06] text-ink sm:text-[2.6rem]">{title}</h1>
          {description && (
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-stone text-pretty">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </header>
  );
}
