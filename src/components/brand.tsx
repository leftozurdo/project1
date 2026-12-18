import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-8 w-8", className)} aria-hidden fill="none">
      <path d="M32 51V27" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M32 33c0-8 5-14 14-15 0 9-5 15-14 15Z" fill="#A7B5A0" />
      <path d="M32 39c0-7-5-12-13-13 0 8 5 13 13 13Z" fill="currentColor" />
      <path d="M22 52h20" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M26 56c1.5-2 4-3 6-3s4.5 1 6 3" stroke="#A7B5A0" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
  wordmarkClassName,
  compact = false,
}: {
  href?: string;
  className?: string;
  wordmarkClassName?: string;
  compact?: boolean;
}) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 text-forest", className)} aria-label="Raíces — inicio">
      <LogoMark className="h-8 w-8 shrink-0" />
      <span
        className={cn(
          "font-serif text-[1.28rem] font-medium uppercase leading-none tracking-[0.24em] text-ink",
          compact && "text-[1.05rem] tracking-[0.2em]",
          wordmarkClassName,
        )}
      >
        Raíces
      </span>
    </Link>
  );
}
