"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/primitives";
import { Field, Input, Textarea } from "@/components/ui/input";
import { childWord } from "@/lib/genealogy";
import type { Person, RelationshipRole, SocialLink } from "@/lib/types";

type RelationChoice = "mother" | "father" | "child" | "partner";

export type PersonAnchor = { id: string; name: string; parentRole?: RelationshipRole };

export function PersonDialog({
  open,
  onOpenChange,
  familyId,
  person,
  anchor,
  userId,
  defaultRelation = "child",
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  familyId: string;
  person?: Person | null;
  anchor?: PersonAnchor | null;
  userId: string;
  defaultRelation?: RelationChoice;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const editing = !!person;
  const [saving, setSaving] = useState(false);
  const [loadingPerson, setLoadingPerson] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState<string>("__none");
  const [birthDate, setBirthDate] = useState("");
  const [deathDate, setDeathDate] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [links, setLinks] = useState<SocialLink[]>([]);
  const [relation, setRelation] = useState<RelationChoice>(defaultRelation);
  // Rol que tendrá la persona ancla respecto a la ficha nueva (se elige, no se deduce del género)
  const [ownParentRole, setOwnParentRole] = useState<"mother" | "father" | "parent">("parent");

  useEffect(() => {
    if (!open) {
      setLoadingPerson(false);
      return;
    }
    setError(null);
    setRelation(defaultRelation);
    setOwnParentRole(anchor?.parentRole === "mother" || anchor?.parentRole === "father" ? anchor.parentRole : "parent");
    if (person) {
      const apply = (src: Partial<Person>) => {
        setFirstName(src.first_name === "Perfil reservado" ? "" : src.first_name ?? "");
        setLastName(src.last_name ?? "");
        setNickname(src.nickname ?? "");
        setGender(src.gender ?? "__none");
        setBirthDate(src.birth_date ?? "");
        setDeathDate(src.death_date ?? "");
        setCity(src.city ?? "");
        setCountry(src.country ?? "");
        setPhone(src.phone ?? "");
        setBio(src.bio ?? "");
        setLinks(Array.isArray(src.social_links) ? src.social_links : []);
      };
      // La vista people_visible enmascara datos de fichas con privacidad mínima: al editar
      // cargamos la fila completa (RLS permite leerla a quien puede editarla) para no
      // mostrar valores vacíos ni sobrescribirlos al guardar. Mientras llega, el formulario
      // no se muestra para evitar que se escriba sobre datos que luego se reemplazarían.
      setLoadingPerson(true);
      let cancelled = false;
      supabase
        .from("people")
        .select("*")
        .eq("id", person.id)
        .maybeSingle()
        .then(({ data }: { data: Partial<Person> | null }) => {
          if (cancelled) return;
          if (data) apply({ ...person, ...data });
          setLoadingPerson(false);
        });
      return () => {
        cancelled = true;
      };
    } else {
      setFirstName("");
      setLastName("");
      setNickname("");
      setGender("__none");
      setBirthDate("");
      setDeathDate("");
      setCity("");
      setCountry("");
      setPhone("");
      setBio("");
      setLinks([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, person?.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (firstName.trim().length < 1) {
      setError("Escribe al menos el nombre.");
      return;
    }
    if (birthDate && deathDate && deathDate < birthDate) {
      setError("La fecha de fallecimiento no puede ser anterior al nacimiento.");
      return;
    }
    setSaving(true);

    const cleanLinks = links
      .map((l) => ({ label: l.label.trim() || "Enlace", url: l.url.trim() }))
      .filter((l) => l.url.length > 0);

    const payload = {
      first_name: firstName.trim(),
      last_name: lastName.trim() || null,
      nickname: nickname.trim() || null,
      gender: gender === "__none" ? null : gender,
      birth_date: birthDate || null,
      death_date: deathDate || null,
      city: city.trim() || null,
      country: country.trim() || null,
      phone: phone.trim() || null,
      bio: bio.trim() || null,
      social_links: cleanLinks,
    };

    if (editing && person) {
      const { error } = await supabase.from("people").update(payload).eq("id", person.id);
      if (error) {
        setSaving(false);
        setError(traducirError(error.message));
        return;
      }
    } else {
      const { data, error } = await supabase
        .from("people")
        .insert({ ...payload, family_id: familyId, created_by: userId, user_id: null, participation: "name_only" })
        .select("id")
        .single();
      if (error || !data) {
        setSaving(false);
        setError(traducirError(error?.message));
        return;
      }
      if (anchor) {
        // El rol (madre / padre / pareja) se guarda en la relación, no se deduce del género
        let rel: { kind: "parent" | "partner"; role: RelationshipRole; from_person: string; to_person: string };
        if (relation === "mother" || relation === "father") {
          rel = { kind: "parent", role: relation, from_person: data.id, to_person: anchor.id };
        } else if (relation === "child") {
          rel = { kind: "parent", role: ownParentRole, from_person: anchor.id, to_person: data.id };
        } else {
          rel = { kind: "partner", role: "partner", from_person: anchor.id, to_person: data.id };
        }
        const { error: relError } = await supabase
          .from("relationships")
          .insert({ ...rel, family_id: familyId, created_by: userId });
        if (relError) {
          toast.error("La ficha se creó, pero no se pudo enlazar: " + relError.message);
        }
      }
    }

    setSaving(false);
    toast.success(editing ? "Ficha actualizada" : `${firstName.trim()} ya está en el árbol`);
    onOpenChange(false);
    onSaved?.();
    router.refresh();
  }

  const relationLabel = anchor
    ? relation === "mother"
      ? `Es la madre de ${anchor.name}`
      : relation === "father"
        ? `Es el padre de ${anchor.name}`
        : relation === "child"
          ? `Es ${childWord(gender === "__none" ? null : (gender as Person["gender"]))} de ${anchor.name}`
          : `Es pareja de ${anchor.name}`
    : "";
  const childLabel =
    gender === "female" ? "Es su hija" : gender === "male" ? "Es su hijo" : "Es su hijo/a";
  const relationOptions: { value: RelationChoice; label: string }[] = [
    { value: "mother", label: "Es su madre" },
    { value: "father", label: "Es su padre" },
    { value: "child", label: childLabel },
    { value: "partner", label: "Es su pareja" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={editing ? "Editar ficha" : "Añadir un familiar"}
        description={
          editing
            ? "Actualiza los datos de perfil. La privacidad se gestiona en «Configuración y privacidad»."
            : "Solo el nombre es obligatorio. El resto de datos son opcionales y pueden añadirse más adelante."
        }
        className="max-w-2xl"
      >
        {editing && loadingPerson ? (
          <div className="flex items-center justify-center gap-2 py-12 text-[13.5px] text-stone" role="status">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Cargando ficha…
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-5 pb-1">
          {!editing && anchor && (
            <div className="rounded-2xl border border-line bg-white p-4">
              <Field label={`¿Qué relación tiene con ${anchor.name}?`}>
                <div className="grid grid-cols-2 gap-2">
                  {relationOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setRelation(opt.value)}
                      aria-pressed={relation === opt.value}
                      className={`rounded-xl border px-3 py-2.5 text-[13px] font-medium transition-colors ${
                        relation === opt.value
                          ? "border-forest bg-forest text-cream"
                          : "border-line bg-white text-ink hover:border-sage"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </Field>
              {relation === "child" && (
                <div className="mt-3 rounded-xl bg-sand/50 p-3">
                  <p className="text-[12.5px] text-stone">¿Qué es {anchor.name} para la persona nueva?</p>
                  <div role="group" aria-label="Parentesco de la persona ancla con la nueva" className="mt-2 grid grid-cols-3 gap-2">
                    {(
                      [
                        { value: "mother", label: "Madre" },
                        { value: "father", label: "Padre" },
                        { value: "parent", label: "Sin especificar" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setOwnParentRole(opt.value)}
                        aria-pressed={ownParentRole === opt.value}
                        className={`rounded-lg border px-2 py-2 text-[12.5px] font-medium transition-colors ${
                          ownParentRole === opt.value
                            ? "border-forest bg-forest text-cream"
                            : "border-line bg-white text-ink hover:border-sage"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="mt-2 text-[12px] text-stone">{relationLabel}</p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre *" htmlFor="p-first">
              <Input id="p-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} required maxLength={80} placeholder="María" />
            </Field>
            <Field label="Apellidos" htmlFor="p-last">
              <Input id="p-last" value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={120} placeholder="Herrera Ruiz" />
            </Field>
            <Field label="Apodo familiar" htmlFor="p-nick">
              <Input id="p-nick" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={80} placeholder="La yaya, Tito…" />
            </Field>
            <Field label="Género" hint="Es un dato de identidad, no cambia el parentesco. Solo decide palabras como «abuela/abuelo» o «hija/hijo».">
              <Select value={gender} onValueChange={setGender}>
                <SelectTrigger><SelectValue placeholder="Sin especificar" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Sin especificar</SelectItem>
                  <SelectItem value="female">Mujer</SelectItem>
                  <SelectItem value="male">Hombre</SelectItem>
                  <SelectItem value="other">Otro</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Fecha de nacimiento" htmlFor="p-birth">
              <Input id="p-birth" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
            </Field>
            <Field label="Fecha de fallecimiento" htmlFor="p-death">
              <Input id="p-death" type="date" value={deathDate} onChange={(e) => setDeathDate(e.target.value)} />
            </Field>
          </div>

          <details className="group rounded-2xl border border-line bg-white px-4 py-3" open={editing && !!(city || country || phone || bio || links.length)}>
            <summary className="cursor-pointer list-none text-[13.5px] font-medium text-forest">
              Más datos (ciudad, biografía, teléfono, enlaces) <span className="text-stone">— opcional</span>
            </summary>
            <div className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Ciudad" htmlFor="p-city">
                  <Input id="p-city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={120} placeholder="Sevilla" />
                </Field>
                <Field label="País" htmlFor="p-country">
                  <Input id="p-country" value={country} onChange={(e) => setCountry(e.target.value)} maxLength={120} placeholder="España" />
                </Field>
              </div>
              <Field label="Teléfono" htmlFor="p-phone" hint="Solo se mostrará si la persona activa «Compartir teléfono» en su privacidad.">
                <Input id="p-phone" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} placeholder="+34 600 000 000" />
              </Field>
              <Field label="Biografía" htmlFor="p-bio">
                <Textarea id="p-bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={4000} placeholder="Unas líneas sobre su vida, su carácter, lo que le gustaba…" />
              </Field>
              <div className="space-y-2.5">
                <p className="text-[13px] font-medium text-ink/80">Enlaces sociales o web</p>
                {links.map((link, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <Input
                      aria-label="Nombre del enlace"
                      placeholder="Facebook"
                      value={link.label}
                      onChange={(e) => setLinks(links.map((l, j) => (j === i ? { ...l, label: e.target.value } : l)))}
                      className="w-32 shrink-0 sm:w-36"
                    />
                    <Input
                      aria-label="URL"
                      placeholder="https://facebook.com/…"
                      value={link.url}
                      onChange={(e) => setLinks(links.map((l, j) => (j === i ? { ...l, url: e.target.value } : l)))}
                    />
                    <button
                      type="button"
                      onClick={() => setLinks(links.filter((_, j) => j !== i))}
                      className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-stone hover:bg-sand hover:text-ink"
                      aria-label="Quitar enlace"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setLinks([...links, { label: "", url: "" }])}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-forest hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden /> Añadir enlace
                </button>
              </div>
            </div>
          </details>

          {!editing && (
            <p className="flex items-start gap-2 rounded-2xl bg-sage-mist/70 px-4 py-3 text-[12.5px] leading-relaxed text-forest-ink">
              <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              Esta ficha aparecerá solo con nombre y parentesco, sin foto ni datos personales, hasta que la
              persona la reclame y decida qué quiere compartir.
            </p>
          )}

          {error && <p role="alert" className="text-[13.5px] text-[#8c463c]">{error}</p>}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" loading={saving}>{editing ? "Guardar cambios" : "Añadir al árbol"}</Button>
          </div>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function traducirError(message?: string) {
  if (!message) return "No se pudo guardar. Inténtalo de nuevo.";
  if (message.includes("row-level security")) return "No tienes permiso para hacer este cambio.";
  if (message.includes("duplicate")) return "Esa relación ya existe.";
  if (message.includes("ciclo")) return "Esa relación crearía un ciclo en el árbol.";
  if (message.includes("misma familia")) return "Las dos personas deben pertenecer a la misma familia.";
  return message;
}
