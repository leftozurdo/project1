"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Lock, Pencil, Trash2, UserCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, ConfirmDialog, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/primitives";
import { Field, Input, Textarea } from "@/components/ui/input";
import { AudiencePicker } from "@/components/pickers";
import { MediaLightbox } from "@/components/media-lightbox";
import { AudioPlayer } from "./audio-player";
import { CHAPTERS } from "@/lib/constants";
import type { Person, Recording } from "@/lib/types";
import { formatLongDate, formatShortDate } from "@/lib/utils";

export function RecordingDetail({
  recording,
  people,
  familyId,
  userId,
  selectedPersonIds,
  ownerHref,
}: {
  recording: Recording;
  people: Person[];
  familyId: string;
  userId: string;
  selectedPersonIds: string[];
  ownerHref: string | null;
}) {
  const router = useRouter();
  const supabase = createClient();
  const mine = recording.owner_user === userId;
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);

  // Edición
  const [title, setTitle] = useState(recording.title);
  const [description, setDescription] = useState(recording.description ?? "");
  const [chapter, setChapter] = useState(recording.chapter ?? "__none");
  const [audience, setAudience] = useState<Recording["audience"]>(recording.audience);
  const [selectedIds, setSelectedIds] = useState<string[]>(selectedPersonIds);
  const [error, setError] = useState<string | null>(null);

  function openEdit() {
    setTitle(recording.title);
    setDescription(recording.description ?? "");
    setChapter(recording.chapter ?? "__none");
    setAudience(recording.audience);
    setSelectedIds(selectedPersonIds);
    setError(null);
    setEditOpen(true);
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 2) {
      setError("El título es demasiado corto.");
      return;
    }
    if (audience === "selected" && selectedIds.length === 0) {
      setError("Elige al menos a una persona.");
      return;
    }
    setBusy(true);
    const { error: updError } = await supabase
      .from("recordings")
      .update({
        title: title.trim(),
        description: description.trim() || null,
        chapter: chapter === "__none" ? null : chapter,
        audience,
      })
      .eq("id", recording.id);
    if (updError) {
      setBusy(false);
      setError(updError.message);
      return;
    }
    await supabase.from("audience_members").delete().eq("resource_type", "recording").eq("resource_id", recording.id);
    if (audience === "selected") {
      await supabase.from("audience_members").insert(
        selectedIds.map((pid) => ({ family_id: familyId, resource_type: "recording", resource_id: recording.id, person_id: pid })),
      );
    }
    setBusy(false);
    setEditOpen(false);
    toast.success("Grabación actualizada");
    router.refresh();
  }

  async function deleteRecording() {
    setBusy(true);
    const { error } = await supabase.from("recordings").delete().eq("id", recording.id);
    if (error) {
      setBusy(false);
      toast.error("No se pudo eliminar la grabación");
      return;
    }
    await supabase.storage.from("raices").remove([recording.storage_path, ...(recording.photos ?? []).map((p) => p.storage_path)]);
    toast.success("Grabación eliminada");
    router.push("/app/voz");
    router.refresh();
  }

  const chapterOptions = recording.chapter && !(CHAPTERS as readonly string[]).includes(recording.chapter)
    ? [...CHAPTERS, recording.chapter]
    : CHAPTERS;

  const audienceInfo =
    recording.audience === "family"
      ? { icon: Users, label: "Puede escucharla toda la familia" }
      : recording.audience === "selected"
        ? { icon: UserCheck, label: `Solo ${selectedIds.length} ${selectedIds.length === 1 ? "persona" : "personas"} elegida${selectedIds.length === 1 ? "" : "s"}` }
        : { icon: Lock, label: "Privada: solo tú puedes escucharla" };
  const AudienceIcon = audienceInfo.icon;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-7">
        <section className="relative overflow-hidden rounded-[2rem] border border-line bg-white p-6 shadow-soft sm:p-8">
          <div className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-sage-light/60" aria-hidden />
          <div className="relative">
            <p className="kicker">{recording.chapter ?? "Sin capítulo"}</p>
            <h1 className="mt-3 font-serif text-[2.2rem] leading-[1.06] text-ink sm:text-[2.6rem]">{recording.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Badge variant="sand">
                <CalendarDays className="h-3 w-3" aria-hidden /> {formatShortDate(recording.recorded_on)}
              </Badge>
              {recording.audience !== "family" && (
                <Badge variant="outline">{recording.audience === "only_me" ? "Solo yo" : "Personas concretas"}</Badge>
              )}
            </div>

            <div className="mt-6 rounded-[1.5rem] bg-cream/80 px-4 py-4 sm:px-5">
              {recording.audio_url ? (
                <AudioPlayer
                  src={recording.audio_url}
                  duration={recording.duration_seconds}
                  downloadName={`${recording.title}.${(recording.mime ?? "").includes("mp4") ? "m4a" : "webm"}`}
                />
              ) : (
                <p className="text-[13px] text-stone">No se pudo cargar el audio.</p>
              )}
            </div>

            {recording.description && (
              <p className="mt-5 whitespace-pre-line text-[15.5px] leading-relaxed text-ink/85 text-pretty">{recording.description}</p>
            )}
          </div>
        </section>

        {recording.photos && recording.photos.length > 0 && (
          <section>
            <h2 className="mb-4 font-serif text-[1.5rem] text-ink">Fotografías de esta historia</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {recording.photos.map((p) =>
                p.url ? (
                  <button key={p.id} type="button" onClick={() => setLightbox(p.url!)} className="group aspect-square overflow-hidden rounded-2xl bg-sand" aria-label="Ampliar fotografía">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                  </button>
                ) : null,
              )}
            </div>
          </section>
        )}
      </div>

      <aside className="space-y-6">
        <section className="rounded-[2rem] border border-line bg-white p-6">
          <p className="kicker">La voz</p>
          <div className="mt-4 flex items-center gap-3.5">
            <Avatar name={recording.owner_name ?? "Familiar"} src={recording.owner_avatar_url} size="lg" tone="forest" />
            <div className="min-w-0">
              <p className="font-serif text-[1.25rem] leading-tight text-ink">{mine ? "Tú" : recording.owner_name}</p>
              <p className="mt-0.5 text-[12.5px] text-stone">
                {mine ? "Esta grabación es tuya" : "Grabado con su propia voz"}
              </p>
              {ownerHref && (
                <Link href={ownerHref} className="mt-1 inline-flex items-center gap-1 text-[12.5px] font-medium text-forest hover:underline">
                  Ver su ficha <ArrowRight className="h-3 w-3" aria-hidden />
                </Link>
              )}
            </div>
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-stone">
            Registrada el {formatLongDate(recording.recorded_on)}. El audio original se conserva sin editar y puede
            descargarse desde el reproductor.
          </p>
        </section>

        <section className="rounded-[2rem] bg-sage-mist p-6">
          <p className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-forest">
            <AudienceIcon className="h-4 w-4" aria-hidden /> Privacidad
          </p>
          <p className="mt-2 text-[14px] font-medium text-forest-ink">{audienceInfo.label}</p>
          {mine && (
            <p className="mt-2 text-[12.5px] leading-relaxed text-forest/80">
              Puedes cambiar quién puede escucharla cuando quieras.
            </p>
          )}
        </section>

        {mine && (
          <section className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={openEdit}>
              <Pencil className="h-3.5 w-3.5" aria-hidden /> Editar
            </Button>
            <Button type="button" variant="ghost" size="sm" className="text-[#8c463c] hover:bg-[#fbf1ee]" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden /> Eliminar
            </Button>
          </section>
        )}
      </aside>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent title="Editar grabación" description="Cambia el título, el capítulo o quién puede escucharla. El audio no se modifica.">
          <form onSubmit={saveEdit} className="space-y-4 pb-1">
            <Field label="Título" htmlFor="edit-title">
              <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} required />
            </Field>
            <Field label="Descripción" htmlFor="edit-desc">
              <Textarea id="edit-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} rows={3} />
            </Field>
            <Field label="Capítulo">
              <Select value={chapter} onValueChange={setChapter}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Sin capítulo</SelectItem>
                  {chapterOptions.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="¿Quién puede escucharla?">
              <AudiencePicker value={audience} onChange={setAudience} people={people} selectedIds={selectedIds} onSelectedChange={setSelectedIds} />
            </Field>
            {error && <p role="alert" className="text-[13px] text-[#8c463c]">{error}</p>}
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>Cancelar</Button>
              <Button type="submit" loading={busy}>Guardar cambios</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="¿Eliminar esta grabación?"
        description="Se borrará el audio original y sus fotografías para siempre. Esta acción no se puede deshacer."
        confirmLabel="Eliminar grabación"
        destructive
        loading={busy}
        onConfirm={deleteRecording}
      />

      <MediaLightbox open={!!lightbox} onOpenChange={(v) => !v && setLightbox(null)} url={lightbox} kind="image" />
    </div>
  );
}
