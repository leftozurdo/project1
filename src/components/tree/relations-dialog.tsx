"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/primitives";
import type { Person, Relationship } from "@/lib/types";
import { displayName } from "@/lib/utils";

type KindChoice = "parent_of" | "child_of" | "partner_of";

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
  const [kind, setKind] = useState<KindChoice>("parent_of");
  const [otherId, setOtherId] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const mine = relationships.filter((r) => r.from_person === person.id || r.to_person === person.id);

  const describe = (r: Relationship) => {
    const otherId = r.from_person === person.id ? r.to_person : r.from_person;
    const other = byId.get(otherId);
    const otherName = other ? displayName(other) : "Familiar";
    if (r.kind === "partner") return { text: `Pareja de ${otherName}`, other: otherName };
    if (r.to_person === person.id) return { text: `${otherName} es su madre / padre`, other: otherName };
    return { text: `${otherName} es su hijo / hija`, other: otherName };
  };

  const candidates = people.filter((p) => {
    if (p.id === person.id) return false;
    const exists = mine.some((r) => (r.from_person === p.id && r.to_person === person.id) || (r.to_person === p.id && r.from_person === person.id));
    return !exists;
  });

  async function addRelation() {
    if (!otherId) return;
    setBusy(true);
    const rel =
      kind === "parent_of"
        ? { kind: "parent", from_person: otherId, to_person: person.id }
        : kind === "child_of"
          ? { kind: "parent", from_person: person.id, to_person: otherId }
          : { kind: "partner", from_person: person.id, to_person: otherId };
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
        description="Padres, hijos y parejas. Los cambios se reflejan al instante en el árbol."
        className="max-w-xl"
      >
        <div className="space-y-5">
          <ul className="space-y-2">
            {mine.length === 0 && (
              <li className="rounded-2xl border border-dashed border-sand-deep px-4 py-5 text-center text-[13px] text-stone">
                Todavía no tiene relaciones en el árbol.
              </li>
            )}
            {mine.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3">
                <span className="text-[13.5px] text-ink">{describe(r).text}</span>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => removeRelation(r.id)}
                    disabled={busy}
                    className="grid h-8 w-8 place-items-center rounded-full text-stone transition-colors hover:bg-[#fbf1ee] hover:text-[#8c463c] disabled:opacity-50"
                    aria-label={`Eliminar relación con ${describe(r).other}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </li>
            ))}
          </ul>

          {canEdit ? (
            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="mb-3 inline-flex items-center gap-2 text-[13px] font-medium text-ink">
                <UserPlus className="h-4 w-4 text-forest" aria-hidden /> Añadir una relación
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Select value={kind} onValueChange={(v) => setKind(v as KindChoice)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="parent_of">Es madre / padre de…</SelectItem>
                    <SelectItem value="child_of">Es hijo / hija de…</SelectItem>
                    <SelectItem value="partner_of">Es pareja de…</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={otherId} onValueChange={setOtherId}>
                  <SelectTrigger><SelectValue placeholder="Elige a la persona" /></SelectTrigger>
                  <SelectContent>
                    {candidates.length === 0 && <SelectItem value="__none" disabled>No hay más personas</SelectItem>}
                    {candidates.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{displayName(c)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
