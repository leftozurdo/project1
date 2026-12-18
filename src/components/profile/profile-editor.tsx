"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, ExternalLink, Link2, Plus, ShieldCheck, Sparkles, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import { AvatarPicker } from "@/components/avatar-picker";
import { avatarLabel, defaultIllustrationKey, illustrationUrl, isAvatarKey } from "@/lib/avatars";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/primitives";
import { uploadFamilyFile } from "@/lib/storage";
import type { Person, SocialLink } from "@/lib/types";

export function ProfileEditor({
  familyId,
  userId,
  me,
  email,
  photoUrl: initialPhotoUrl,
}: {
  familyId: string;
  userId: string;
  me: Person;
  email: string | null;
  /** URL firmada de la fotografía guardada (si existe) para poder alternar sin volver a subirla. */
  photoUrl: string | null;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(initialPhotoUrl);
  const [hasPhoto, setHasPhoto] = useState<boolean>(!!me.avatar_path);
  const [illustration, setIllustration] = useState<string | null>(isAvatarKey(me.avatar_illustration) ? me.avatar_illustration : null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Avatar que se muestra ahora mismo: ilustración elegida > fotografía > ilustración automática
  const avatarUrl = illustration
    ? illustrationUrl(illustration)
    : photoUrl ?? illustrationUrl(defaultIllustrationKey(me.id));
  const avatarModeLabel = illustration
    ? `Ilustración · ${avatarLabel(illustration) ?? "elegida"}`
    : hasPhoto
      ? "Tu fotografía"
      : "Ilustración automática";

  const [firstName, setFirstName] = useState(me.first_name);
  const [lastName, setLastName] = useState(me.last_name ?? "");
  const [nickname, setNickname] = useState(me.nickname ?? "");
  const [gender, setGender] = useState(me.gender ?? "__none");
  const [birthDate, setBirthDate] = useState(me.birth_date ?? "");
  const [deathDate, setDeathDate] = useState(me.death_date ?? "");
  const [city, setCity] = useState(me.city ?? "");
  const [country, setCountry] = useState(me.country ?? "");
  const [phone, setPhone] = useState(me.phone ?? "");
  const [bio, setBio] = useState(me.bio ?? "");
  const [links, setLinks] = useState<SocialLink[]>(me.social_links ?? []);

  async function uploadAvatar(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Elige una fotografía (JPG, PNG o WebP).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("La fotografía no puede superar los 8 MB.");
      return;
    }
    setUploading(true);
    try {
      const path = await uploadFamilyFile(supabase, familyId, "avatars", file, file.name);
      const { error: updErr } = await supabase
        .from("people")
        .update({ avatar_path: path, show_avatar: true, avatar_illustration: null })
        .eq("id", me.id);
      if (updErr) throw new Error(updErr.message);
      const { data: signed } = await supabase.storage.from("raices").createSignedUrl(path, 3600);
      setPhotoUrl(signed?.signedUrl ?? null);
      setHasPhoto(true);
      setIllustration(null);
      toast.success("Fotografía actualizada");
      router.refresh();
    } catch (err) {
      toast.error("No se pudo subir la fotografía", { description: err instanceof Error ? err.message : undefined });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removeAvatar() {
    setUploading(true);
    const { error: updErr } = await supabase.from("people").update({ avatar_path: null }).eq("id", me.id);
    setUploading(false);
    if (updErr) {
      toast.error("No se pudo quitar la fotografía");
      return;
    }
    setHasPhoto(false);
    setPhotoUrl(null);
    toast.success("Fotografía quitada", { description: "Se usará una ilustración de la biblioteca." });
    router.refresh();
  }

  async function chooseIllustration(key: string) {
    setSavingAvatar(true);
    const { error: updErr } = await supabase.from("people").update({ avatar_illustration: key }).eq("id", me.id);
    setSavingAvatar(false);
    if (updErr) {
      toast.error("No se pudo elegir la ilustración", { description: updErr.message });
      return;
    }
    setIllustration(key);
    setPickerOpen(false);
    toast.success("Ilustración elegida", {
      description: hasPhoto ? "Tu fotografía se conserva: puedes volver a ella cuando quieras." : "Puedes cambiarla cuando quieras.",
    });
    router.refresh();
  }

  async function usePhoto() {
    setSavingAvatar(true);
    const { error: updErr } = await supabase.from("people").update({ avatar_illustration: null }).eq("id", me.id);
    setSavingAvatar(false);
    if (updErr) {
      toast.error("No se pudo volver a tu fotografía", { description: updErr.message });
      return;
    }
    setIllustration(null);
    toast.success("Mostrando tu fotografía");
    router.refresh();
  }

  async function useAutoIllustration() {
    setSavingAvatar(true);
    const { error: updErr } = await supabase.from("people").update({ avatar_illustration: null }).eq("id", me.id);
    setSavingAvatar(false);
    if (updErr) {
      toast.error("No se pudo cambiar la ilustración", { description: updErr.message });
      return;
    }
    setIllustration(null);
    toast.success("Ilustración automática");
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (firstName.trim().length < 1) return setError("Escribe tu nombre.");
    if (birthDate && deathDate && deathDate < birthDate) return setError("Las fechas no tienen sentido: el fallecimiento es anterior al nacimiento.");
    setSaving(true);
    const cleanLinks = links.map((l) => ({ label: l.label.trim() || "Enlace", url: l.url.trim() })).filter((l) => l.url.length > 0);
    const { error: updErr } = await supabase
      .from("people")
      .update({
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
      })
      .eq("id", me.id);
    setSaving(false);
    if (updErr) {
      setError(updErr.message);
      return;
    }
    toast.success("Tu perfil se ha guardado");
    router.refresh();
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[320px_minmax(0,1fr)]">
      {/* Tarjeta lateral */}
      <aside className="space-y-5">
        <div className="rounded-[2rem] border border-line bg-white p-6 text-center shadow-soft">
          <div className="relative mx-auto w-fit">
            <Avatar name={firstName || "Yo"} src={avatarUrl} size="2xl" tone="forest" className="ring-4 ring-cream" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="absolute -bottom-1 -right-1 grid h-10 w-10 place-items-center rounded-full border-2 border-white bg-forest text-cream shadow-soft transition-colors hover:bg-forest-deep disabled:opacity-60"
              aria-label="Cambiar fotografía"
            >
              <Camera className="h-4 w-4" aria-hidden />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" id="avatar-input" onChange={(e) => uploadAvatar(e.target.files?.[0] ?? null)} />
          </div>
          <h2 className="mt-4 font-serif text-[1.5rem] leading-tight text-ink">
            {[firstName, lastName].filter(Boolean).join(" ") || "Tu ficha"}
          </h2>
          {nickname && <p className="mt-0.5 font-serif text-[13.5px] italic text-stone">«{nickname}»</p>}
          <p className="mt-1.5 text-[12.5px] text-stone">{email}</p>

          <p
            className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full bg-sage-mist px-3 py-1 text-[11.5px] font-medium text-forest-ink"
            data-testid="avatar-mode"
          >
            <Sparkles className="h-3 w-3" aria-hidden /> {avatarModeLabel}
          </p>

          <div className="mt-4 flex flex-col gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()} loading={uploading}>
              <Camera className="h-3.5 w-3.5" aria-hidden /> Subir fotografía
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setPickerOpen((v) => !v)}
              loading={savingAvatar}
              aria-expanded={pickerOpen}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> {pickerOpen ? "Cerrar biblioteca" : "Elegir ilustración"}
            </Button>
            {illustration && hasPhoto && (
              <button
                type="button"
                onClick={usePhoto}
                disabled={savingAvatar}
                className="text-[12px] font-medium text-forest underline-offset-2 hover:underline disabled:opacity-50"
              >
                Usar mi fotografía
              </button>
            )}
            {illustration && !hasPhoto && (
              <button
                type="button"
                onClick={useAutoIllustration}
                disabled={savingAvatar}
                className="text-[12px] text-stone underline-offset-2 hover:text-ink hover:underline disabled:opacity-50"
              >
                Volver a la ilustración automática
              </button>
            )}
            {hasPhoto && (
              <button
                type="button"
                onClick={removeAvatar}
                disabled={uploading}
                className="text-[12px] text-stone underline-offset-2 hover:text-ink hover:underline disabled:opacity-50"
              >
                Quitar fotografía
              </button>
            )}
          </div>

          {pickerOpen && (
            <div className="mt-4 rounded-2xl border border-line bg-cream/60 p-3 text-left">
              <p className="mb-2 text-[12px] font-medium text-ink/80">Biblioteca de ilustraciones</p>
              <AvatarPicker value={illustration} onPick={chooseIllustration} disabled={savingAvatar || uploading} compact />
              <p className="mt-2 text-[11.5px] leading-relaxed text-stone">
                {hasPhoto
                  ? "Tu fotografía se conserva: puedes volver a ella cuando quieras."
                  : "Elige un personaje o deja que Raíces asigne uno automáticamente."}
              </p>
            </div>
          )}

          <p className="mt-3 text-[11.5px] leading-relaxed text-stone/80">
            Tu fotografía y tu avatar solo se muestran si tu privacidad lo permite. Si no hay fotografía visible se usa
            una ilustración de la biblioteca de Raíces.
          </p>
          <Link
            href={`/app/arbol/${me.id}`}
            className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-forest hover:underline"
          >
            Ver mi ficha pública <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>

        <div className="rounded-[2rem] bg-sage-mist p-6">
          <p className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-forest">
            <ShieldCheck className="h-4 w-4" aria-hidden /> Tú decides
          </p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-forest-ink">
            Todo lo que escribes aquí es opcional. Puedes ocultar campos concretos o cambiar cómo apareces
            en el árbol desde Configuración y privacidad.
          </p>
          <Link href="/app/privacidad" className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-forest underline underline-offset-2">
            Configuración y privacidad
          </Link>
        </div>
      </aside>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="rounded-[2rem] border border-line bg-white p-6 shadow-soft sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nombre *" htmlFor="me-first">
            <Input id="me-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} required maxLength={80} />
          </Field>
          <Field label="Apellidos" htmlFor="me-last" hint="Puedes ocultarlos en tu privacidad sin borrarlos.">
            <Input id="me-last" value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={120} />
          </Field>
          <Field label="Apodo familiar" htmlFor="me-nick">
            <Input id="me-nick" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={80} placeholder="La yaya, Tito…" />
          </Field>
          <Field label="Género" hint="Se usa para mostrar «abuela» o «abuelo», «hija» o «hijo».">
            <Select value={gender} onValueChange={setGender}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">Sin especificar</SelectItem>
                <SelectItem value="female">Mujer</SelectItem>
                <SelectItem value="male">Hombre</SelectItem>
                <SelectItem value="other">Otro</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Fecha de nacimiento" htmlFor="me-birth">
            <Input id="me-birth" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
          </Field>
          <Field label="Fecha de fallecimiento" htmlFor="me-death" hint="Déjalo vacío si sigues con nosotros.">
            <Input id="me-death" type="date" value={deathDate} onChange={(e) => setDeathDate(e.target.value)} />
          </Field>
          <Field label="Ciudad" htmlFor="me-city">
            <Input id="me-city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={120} placeholder="Madrid" />
          </Field>
          <Field label="País" htmlFor="me-country">
            <Input id="me-country" value={country} onChange={(e) => setCountry(e.target.value)} maxLength={120} placeholder="España" />
          </Field>
          <Field label="Teléfono" htmlFor="me-phone" hint="Solo se muestra si activas «Compartir teléfono».">
            <Input id="me-phone" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} placeholder="+34 600 000 000" />
          </Field>
        </div>

        <div className="mt-5 space-y-5">
          <Field label="Biografía" htmlFor="me-bio" hint="Tu historia en unas líneas: de dónde vienes, a qué te dedicas, qué te gusta…">
            <Textarea id="me-bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={4000} rows={4} placeholder="Cuéntanos algo sobre ti." />
          </Field>

          <div className="space-y-2.5">
            <p className="text-[13px] font-medium text-ink/80">Enlaces sociales o web</p>
            {links.map((link, i) => (
              <div key={i} className="flex items-start gap-2">
                <Input aria-label="Nombre del enlace" placeholder="Facebook" value={link.label} onChange={(e) => setLinks(links.map((l, j) => (j === i ? { ...l, label: e.target.value } : l)))} className="w-32 shrink-0 sm:w-36" />
                <Input aria-label="URL" placeholder="https://facebook.com/…" value={link.url} onChange={(e) => setLinks(links.map((l, j) => (j === i ? { ...l, url: e.target.value } : l)))} />
                <button type="button" onClick={() => setLinks(links.filter((_, j) => j !== i))} className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-stone hover:bg-sand hover:text-ink" aria-label="Quitar enlace">
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setLinks([...links, { label: "", url: "" }])} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-forest hover:underline">
              <Plus className="h-3.5 w-3.5" aria-hidden /> Añadir enlace
            </button>
            <p className="flex items-start gap-1.5 text-[12px] text-stone">
              <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              Los enlaces solo son visibles si activas «Mostrar redes sociales» en tu privacidad.
            </p>
          </div>

          {error && <p role="alert" className="text-[13px] text-[#8c463c]">{error}</p>}

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
            <Button type="submit" loading={saving}>Guardar mi perfil</Button>
          </div>
        </div>
      </form>
    </div>
  );
}

/** Se muestra cuando la cuenta todavía no tiene ficha propia en el árbol. */
export function ClaimProfilePanel({
  familyId,
  userId,
  firstName,
  unclaimed,
}: {
  familyId: string;
  userId: string;
  firstName: string;
  unclaimed: Pick<Person, "id" | "first_name" | "last_name" | "birth_date">[];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [busy, setBusy] = useState(false);

  async function claim(id: string) {
    setBusy(true);
    const { error } = await supabase.rpc("claim_person", { p_person: id });
    setBusy(false);
    if (error) {
      toast.error("No se pudo reclamar la ficha", { description: error.message });
      return;
    }
    toast.success("¡Bienvenido/a a tu ficha!");
    router.refresh();
  }

  async function create() {
    setBusy(true);
    const { error } = await supabase
      .from("people")
      .insert({ family_id: familyId, user_id: userId, first_name: firstName || "Yo", created_by: userId, participation: "full", allow_messages: true })
      .select("id")
      .single();
    setBusy(false);
    if (error) {
      toast.error("No se pudo crear tu ficha", { description: error.message });
      return;
    }
    toast.success("Tu ficha ya está en el árbol");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-2xl rounded-[2rem] border border-line bg-white p-6 shadow-soft sm:p-8">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-sage-mist text-forest">
        <UserPlus className="h-5 w-5" aria-hidden />
      </span>
      <h2 className="mt-4 font-serif text-[1.9rem] leading-tight text-ink">Tu cuenta aún no tiene ficha en el árbol</h2>
      <p className="mt-2 text-[14.5px] leading-relaxed text-stone">
        ¿Alguien de tu familia ya te añadió? Reclama tu ficha para decidir cómo apareces y qué compartes. Si no,
        crea una nueva.
      </p>
      <div className="mt-5 space-y-2">
        {unclaimed.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={busy}
            onClick={() => claim(p.id)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-cream/50 px-4 py-3 text-left transition-colors hover:border-sage disabled:opacity-50"
          >
            <span className="text-[14px] font-medium text-ink">{p.first_name} {p.last_name ?? ""}</span>
            <span className="text-[13px] font-medium text-forest">Soy yo</span>
          </button>
        ))}
        <button
          type="button"
          disabled={busy}
          onClick={create}
          className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-sage bg-sage-mist/50 px-4 py-3 text-left transition-colors hover:bg-sage-mist disabled:opacity-50"
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-forest"><UserPlus className="h-4 w-4" aria-hidden /></span>
          <span className="text-[14px] font-medium text-ink">Crear mi propia ficha con el nombre «{firstName || "Yo"}»</span>
        </button>
      </div>
      <Link href="/app/privacidad" className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-forest hover:underline">
        Configurar mi privacidad <ExternalLink className="h-3.5 w-3.5" aria-hidden />
      </Link>
    </div>
  );
}
