"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/primitives";
import { childWord, parentRoleWord } from "@/lib/genealogy";
import type { Person, Relationship, RelationshipRole } from "@/lib/types";
import { cn, displayName } from "@/lib/utils";

type AddChoice = "mother" | "father" | "child" | "partner";
type ParentRoleChoice = "mother" | "father" | "parent";

const ROLE_OPTIONS: { value: ParentRoleChoice; label: string }[] = [
  { value: "mother", label: "Madre" },
  { value: "father", label: "Padre" },
  { value: "parent", label: "Sin especificar" },
];

const ADD_OPTIONS: { value: AddChoice; label: string }[] = [
  { value: "mother", label: "Es su madre" },
  { value: "father", label: "Es su padre" },
  { value: "child", label: "Es su hijo/a" },
  { value: "partner", label: "Es su pareja" },
];

export function RelationsDialog({
  open,
  onOpenChange,
  person,
  people,
  relationships,
  familyId,
  userId,
  canEdit,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  person: Person;
  people: Person[];
  relationships: Relationship[];
  familyId: string;
  userId: string;
  canEdit: boolean;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [choice, setChoice] = useState<AddChoice>("mother");
  const [otherId, setOtherId] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  // Cambio optimista del rol mientras el servidor confirma y refresca el árbol
  const [roleDraft, setRoleDraft] = useState<Record<string, ParentRoleChoice>>({});

  useEffect(() => {
    if (!open) {
      setRoleDraft({});
      setOtherId("");
      setBusy(false);
      setSavingId(null);
    }
  }, [open]);

  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const mine = useMemo(
    () => relationships.filter((r) => r.from_person === person.id || r.to_person === person.id),
    [relationships, person.id],
  );

  const effectiveRole = (r: Relationship): ParentRoleChoice => {
    if (r.kind === "partner") return "parent";
    return roleDraft[r.id] ?? (r.role === "mother" || r.role === "father" ? r.role : "parent");
  };

  const describe = (r: Relationship) => {
    const otherId = r.from_person === person.id ? r.to_person : r.from_person;
    const other = byId.get(otherId);
    const otherName = other ? displayName(other) : "Familiar";
    if (r.kind === "partner") return { text: `Pareja de ${otherName}`, otherName };
    if (r.to_person === person.id) {
      // La otra persona es madre/padre de esta ficha
      return { text: `${otherName} es su ${parentRoleWord(effectiveRole(r))}`, otherName };
    }
    // Esta ficha es madre/padre de la otra persona
    return { text: `${otherName} es su ${childWord(other?.gender)}`, otherName };
  };

  // Candidatos según el tipo de relación elegido: solo se excluye lo que ya existe
  const candidates = useMemo(() => {
    return people.filter((p) => {
      if (p.id === person.id) return false;
      if (choice === "partner") {
        return !relationships.some(
          (r) =>
            r.kind === "partner" &&
            ((r.from_person === person.id && r.to_person === p.id) || (r.to_person === person.id && r.from_person === p.id)),
        );
      }
      if (choice === "child") {
        // ya es hijo/a de esta persona
        return !relationships.some((r) => r.kind === "parent" && r.from_person === person.id && r.to_person === p.id);
      }
      // madre / padre: ya es progenitor de esta persona
      return !relationships.some((r) => r.kind === "parent" && r.from_person === p.id && r.to_person === person.id);
    });
  }, [people, relationships, person.id, choice]);

  const selectedOther = otherId ? byId.get(otherId) : undefined;

  async function updateRole(rel: Relationship, next: ParentRoleChoice) {
    if (rel.kind !== "parent") return;
    setRoleDraft((d) => ({ ...d, [rel.id]: next }));
    setSavingId(rel.id);
    const { data, error } = await supabase.from("relationships").update({ role: next }).eq("id", rel.id).select("id");
    setSavingId(null);
    if (error || !data || data.length === 0) {
      setRoleDraft((d) => {
        const copy = { ...d };
        delete copy[rel.id];
        return copy;
      });
      toast.error("No se pudo cambiar el parentesco", {
        description: error?.message.includes("row-level security")
          ? "Solo quien creó la relación, la propia persona o un administrador pueden editarla."
          : error?.message,
      });
      return;
    }
    toast.success("Parentesco actualizado", { description: describe({ ...rel, role: next as RelationshipRole }).text });
    router.refresh();
  }

  async function addRelation() {
    if (!otherId) return;
    setBusy(true);
    let rel: { kind: "parent" | "partner"; role: RelationshipRole; from_person: string; to_person: string };
    if (choice === "mother" || choice === "father") {
      rel = { kind: "parent", role: choice, from_person: otherId, to_person: person.id };
    } else if (choice === "child") {
      // El rol de la persona como madre/padre es independiente del hijo/a que se añade
      const known = mine.find((r) => r.kind === "parent" && r.from_person === person.id && (r.role === "mother" || r.role === "father"));
      const role: RelationshipRole =
        known?.role === "mother" || known?.role === "father"
          ? known.role
          : person.gender === "female"
            ? "mother"
            : person.gender === "male"
              ? "father"
              : "parent";
      rel = { kind: "parent", role, from_person: person.id, to_person: otherId };
    } else {
      rel = { kind: "partner", role: "partner", from_person: person.id, to_person: otherId };
    }
    const { error } = await supabase.from("relationships").insert({ ...rel, family_id: familyId, created_by: userId });
    setBusy(false);
    if (error) {
      const msg = error.message.includes("ciclo")
        ? "Esa relación crearía un ciclo en el árbol familiar."
        : error.message.includes("duplicate")
          ? "Esa relación ya existe."
          : error.message;
      toast.error("No se pudo añadir la relación", { description: msg });
      return;
    }
    toast.success("Relación añadida");
    setOtherId("");
    router.refresh();
  }

  async function removeRelation(id: string) {
    setBusy(true);
    const { error } = await supabase.from("relationships").delete().eq("id", id);
    setBusy(false);
    if (error) {
      toast.error("No se pudo eliminar la relación");
      return;
    }
    toast.success("Relación eliminada");
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={`Relaciones de ${person.first_name}`}
        description="Revisa o corrige el parentesco de cada vínculo. Los cambios se reflejan al instante en el árbol."
        className="max-w-xl"
      >
        <div className="space-y-5">
          <ul className="space-y-2">
            {mine.length === 0 && (
              <li className="rounded-2xl border border-dashed border-sand-deep px-4 py-5 text-center text-[13px] text-stone">
                Todavía no tiene relaciones en el árbol.
              </li>
            )}
            {mine.map((r) => {
              const info = describe(r);
              const isParentLink = r.kind === "parent";
              return (
                <li key={r.id} className="space-y-2 rounded-2xl border border-line bg-white px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13.5px] text-ink">{info.text}</span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => removeRelation(r.id)}
                        disabled={busy}
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-stone transition-colors hover:bg-[#fbf1ee] hover:text-[#8c463c] disabled:opacity-50"
                        aria-label={`Eliminar relación con ${info.otherName}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    )}
                  </div>
                  {isParentLink && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[12px] text-stone">
                        {r.to_person === person.id
                          ? `Parentesco de ${info.otherName}`
                          : `Parentesco de ${person.first_name}`}
                      </span>
                      {canEdit ? (
                        <Select
                          value={effectiveRole(r)}
                          onValueChange={(v) => updateRole(r, v as ParentRoleChoice)}
                          disabled={savingId === r.id}
                        >
                          <SelectTrigger
                            className="h-8 w-[168px] rounded-full text-[12.5px]"
                            aria-label={`Parentesco de ${r.to_person === person.id ? info.otherName : person.first_name} con ${r.to_person === person.id ? person.first_name : info.otherName}`}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ROLE_OPTIONS.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="rounded-full bg-sand px-2.5 py-0.5 text-[11.5px] font-medium text-ink/80">
                          {ROLE_OPTIONS.find((o) => o.value === effectiveRole(r))?.label}
                        </span>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {canEdit ? (
            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="mb-3 inline-flex items-center gap-2 text-[13px] font-medium text-ink">
                <UserPlus className="h-4 w-4 text-forest" aria-hidden /> Añadir una relación
              </p>
              <div className="mb-2.5 grid grid-cols-2 gap-2">
                {ADD_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setChoice(opt.value);
                      setOtherId("");
                    }}
                    aria-pressed={choice === opt.value}
                    className={cn(
                      "rounded-xl border px-3 py-2 text-[12.5px] font-medium transition-colors",
                      choice === opt.value
                        ? "border-forest bg-forest text-cream"
                        : "border-line bg-white text-ink hover:border-sage",
                    )}
                  >
                    {opt.value === "child" && selectedOther ? `Es su ${childWord(selectedOther.gender)}` : opt.label}
                  </button>
                ))}
              </div>
              <Select value={otherId} onValueChange={setOtherId}>
                <SelectTrigger aria-label="Persona con la que crear la relación">
                  <SelectValue placeholder="Elige a la persona" />
                </SelectTrigger>
                <SelectContent>
                  {candidates.length === 0 && (
                    <SelectItem value="__none" disabled>
                      No hay más personas para esta relación
                    </SelectItem>
                  )}
                  {candidates.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {displayName(c)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" className="mt-3 w-full" onClick={addRelation} disabled={!otherId} loading={busy}>
                Añadir relación
              </Button>
            </div>
          ) : (
            <p className="rounded-2xl bg-sand/50 px-4 py-3 text-[12.5px] leading-relaxed text-stone">
              Solo quien creó la relación, la propia persona o un administrador de la familia pueden editarlas.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
