"use client";

import { Check, Users } from "lucide-react";
import { Avatar } from "@/components/avatar";
import type { Person } from "@/lib/types";
import { cn, displayName } from "@/lib/utils";

export function PersonPicker({
  people,
  selected,
  onChange,
  emptyLabel = "No hay otras personas en tu familia.",
  className,
}: {
  people: Person[];
  selected: string[];
  onChange: (ids: string[]) => void;
  emptyLabel?: string;
  className?: string;
}) {
  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  }
  if (people.length === 0) {
    return <p className="text-[13px] text-stone">{emptyLabel}</p>;
  }
  return (
    <div className={cn("max-h-56 space-y-1 overflow-y-auto rounded-2xl border border-line bg-white p-1.5", className)}>
      {people.map((p) => {
        const active = selected.includes(p.id);
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => toggle(p.id)}
            aria-pressed={active}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors",
              active ? "bg-sage-mist" : "hover:bg-sand/40",
            )}
          >
            <Avatar name={displayName(p)} src={p.avatar_url} size="xs" />
            <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">{displayName(p)}</span>
            <span
              className={cn(
                "grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors",
                active ? "border-forest bg-forest text-cream" : "border-sand-deep",
              )}
              aria-hidden
            >
              {active && <Check className="h-3 w-3" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function PersonPickerInline({
  people,
  selected,
  onChange,
}: {
  people: Person[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {people.map((p) => {
        const active = selected.includes(p.id);
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onChange(active ? selected.filter((x) => x !== p.id) : [...selected, p.id])}
            aria-pressed={active}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-[12.5px] font-medium transition-colors",
              active ? "border-forest bg-forest text-cream" : "border-line bg-white text-ink hover:border-sage",
            )}
          >
            <Avatar name={displayName(p)} src={p.avatar_url} size="xs" tone={active ? "cream" : "sage"} className="h-6 w-6 text-[9px]" />
            {p.first_name}
            {active && <Check className="h-3 w-3" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}

export function AudiencePicker({
  value,
  onChange,
  people,
  selectedIds,
  onSelectedChange,
  allowOnlyMe = true,
  hint,
}: {
  value: "family" | "selected" | "only_me";
  onChange: (v: "family" | "selected" | "only_me") => void;
  people: Person[];
  selectedIds: string[];
  onSelectedChange: (ids: string[]) => void;
  allowOnlyMe?: boolean;
  hint?: string;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { value: "family", label: "Mi familia", icon: Users },
            { value: "selected", label: "Personas concretas", icon: Users },
            ...(allowOnlyMe ? [{ value: "only_me", label: "Solo yo", icon: Users }] : []),
          ] as { value: "family" | "selected" | "only_me"; label: string; icon: typeof Users }[]
        ).map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors",
                active ? "border-forest bg-forest text-cream" : "border-line bg-white text-ink/75 hover:border-sage",
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
      {value === "selected" && (
        <PersonPicker people={people} selected={selectedIds} onChange={onSelectedChange} />
      )}
      {value === "selected" && selectedIds.length === 0 && (
        <p className="text-[12px] text-stone">Elige al menos a una persona para que pueda verlo.</p>
      )}
      {hint && <p className="text-[12px] leading-relaxed text-stone">{hint}</p>}
    </div>
  );
}
