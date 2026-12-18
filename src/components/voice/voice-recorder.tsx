"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Mic, Pause, Play, RotateCcw, Square, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/primitives";
import { Field, Input, Textarea } from "@/components/ui/input";
import { AudiencePicker } from "@/components/pickers";
import { AudioPlayer } from "./audio-player";
import { uploadFamilyFile } from "@/lib/storage";
import { CHAPTERS } from "@/lib/constants";
import type { Person } from "@/lib/types";
import { cn, formatDuration } from "@/lib/utils";

type Stage = "record" | "review" | "details";
type RecState = "idle" | "recording" | "paused";

function pickMime() {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c)) return c;
    } catch {
      // seguimos probando
    }
  }
  return "";
}

export function VoiceRecorderDialog({
  open,
  onOpenChange,
  familyId,
  currentUserId,
  currentPersonId,
  people,
  initialChapter,
  initialPrompt,
  defaultAudience = "family",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  familyId: string;
  currentUserId: string;
  currentPersonId: string | null;
  people: Person[];
  initialChapter?: string | null;
  initialPrompt?: string | null;
  defaultAudience?: "family" | "selected" | "only_me";
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [stage, setStage] = useState<Stage>("record");
  const [recState, setRecState] = useState<RecState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);
  const [requesting, setRequesting] = useState(false);

  // Detalles
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [chapter, setChapter] = useState<string>("__none");
  const [audience, setAudience] = useState<"family" | "selected" | "only_me">(defaultAudience);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [recordedOn, setRecordedOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [saving, setSaving] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const accumulatedRef = useRef(0);
  const segmentStartRef = useRef(0);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSupported(typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined");
  }, []);

  const cleanupRecorder = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // ignorar
      }
    }
    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  // Reiniciar al abrir/cerrar
  useEffect(() => {
    if (open) {
      setStage("record");
      setRecState("idle");
      setElapsed(0);
      setError(null);
      setTitle("");
      setDescription(initialPrompt ? `Pregunta: «${initialPrompt}»` : "");
      setChapter(initialChapter && (CHAPTERS as readonly string[]).includes(initialChapter) ? initialChapter : "__none");
      setAudience(defaultAudience);
      setSelectedIds([]);
      setPhotos([]);
      setBlob(null);
      setBlobUrl(null);
      setDuration(0);
      accumulatedRef.current = 0;
      setRecordedOn(new Date().toISOString().slice(0, 10));
    } else {
      cleanupRecorder();
      setRecState("idle");
      setBlob(null);
      setBlobUrl((u) => {
        if (u) URL.revokeObjectURL(u);
        return null;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    return () => {
      cleanupRecorder();
    };
  }, [cleanupRecorder]);

  async function startRecording() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Este navegador no permite grabar audio. Prueba con Chrome, Safari o Edge actualizados.");
      return;
    }
    setRequesting(true);
    try {
      const stream = await Promise.race([
        navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        }),
        new Promise<MediaStream>((_, reject) =>
          window.setTimeout(() => reject(new DOMException("Tiempo de espera agotado", "NotAllowedError")), 20000),
        ),
      ]);
      setRequesting(false);
      streamRef.current = stream;
      const mime = pickMime();
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        if (chunksRef.current.length === 0) return;
        const type = recorder.mimeType || mime || "audio/webm";
        const b = new Blob(chunksRef.current, { type });
        setBlob(b);
        setBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(b);
        });
        setStage("review");
      };
      recorder.start(250);
      accumulatedRef.current = 0;
      segmentStartRef.current = Date.now();
      setElapsed(0);
      setRecState("recording");
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = window.setInterval(() => {
        const now = Date.now();
        const current = accumulatedRef.current + (now - segmentStartRef.current);
        setElapsed(current / 1000);
        if (current > 15 * 60 * 1000) {
          // Límite prudente de 15 minutos por grabación
          stopRecording();
        }
      }, 200);
    } catch (err) {
      setRequesting(false);
      const name = err instanceof DOMException ? err.name : "";
      setError(
        name === "NotAllowedError" || name === "SecurityError"
          ? "No tenemos permiso para usar el micrófono. Actívalo en los ajustes del navegador (icono del candado en la barra de direcciones) y vuelve a intentarlo."
          : name === "NotFoundError"
            ? "No se ha encontrado ningún micrófono conectado."
            : "No se pudo iniciar la grabación. Comprueba que el micrófono no esté siendo usado por otra aplicación.",
      );
    }
  }

  function pauseRecording() {
    const rec = recorderRef.current;
    if (!rec || rec.state !== "recording") return;
    accumulatedRef.current += Date.now() - segmentStartRef.current;
    rec.pause();
    setRecState("paused");
  }

  function resumeRecording() {
    const rec = recorderRef.current;
    if (!rec || rec.state !== "paused") return;
    segmentStartRef.current = Date.now();
    rec.resume();
    setRecState("recording");
  }

  function stopRecording() {
    const rec = recorderRef.current;
    if (!rec) return;
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const totalMs = accumulatedRef.current + (rec.state === "recording" ? Date.now() - segmentStartRef.current : 0);
    setDuration(totalMs / 1000);
    setElapsed(totalMs / 1000);
    setRecState("idle");
    try {
      rec.stop();
    } catch {
      // ignorar
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }

  function reRecord() {
    setBlob(null);
    setBlobUrl((u) => {
      if (u) URL.revokeObjectURL(u);
      return null;
    });
    setDuration(0);
    setElapsed(0);
    setStage("record");
    setRecState("idle");
    setError(null);
  }

  function addPhotos(list: FileList | null) {
    if (!list) return;
    const next = [...photos];
    for (const file of Array.from(list)) {
      if (!file.type.startsWith("image/")) continue;
      if (file.size > 15 * 1024 * 1024) {
        toast.error(`«${file.name}» es demasiado grande (máx. 15 MB).`);
        continue;
      }
      if (next.length >= 6) break;
      next.push({ file, url: URL.createObjectURL(file) });
    }
    setPhotos(next);
    if (photoInputRef.current) photoInputRef.current.value = "";
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!blob) {
      setError("No hay ninguna grabación. Vuelve atrás y graba algo.");
      return;
    }
    if (title.trim().length < 2) {
      setError("Ponle un título a tu historia.");
      return;
    }
    if (audience === "selected" && selectedIds.length === 0) {
      setError("Elige al menos a una persona para una grabación seleccionada.");
      return;
    }
    setSaving(true);
    try {
      const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
      const path = await uploadFamilyFile(supabase, familyId, "voice", blob, `historia.${ext}`);
      const { data: rec, error: insError } = await supabase
        .from("recordings")
        .insert({
          family_id: familyId,
          owner_user: currentUserId,
          owner_person: currentPersonId,
          title: title.trim(),
          description: description.trim() || null,
          chapter: chapter === "__none" ? null : chapter,
          storage_path: path,
          mime: (blob.type || "audio/webm").split(";")[0],
          size_bytes: blob.size,
          duration_seconds: Number(duration.toFixed(1)) || Math.max(1, Math.round(elapsed)),
          recorded_on: recordedOn,
          audience,
        })
        .select("id")
        .single();
      if (insError || !rec) throw new Error(insError?.message ?? "No se pudo guardar la grabación");

      for (let i = 0; i < photos.length; i++) {
        const p = await uploadFamilyFile(supabase, familyId, "voice-photos", photos[i].file, photos[i].file.name);
        await supabase.from("recording_photos").insert({ recording_id: rec.id, family_id: familyId, storage_path: p, sort: i });
      }
      if (audience === "selected") {
        await supabase.from("audience_members").insert(
          selectedIds.map((pid) => ({ family_id: familyId, resource_type: "recording", resource_id: rec.id, person_id: pid })),
        );
      }
      toast.success("Tu historia ya está guardada", { description: "Puedes escucharla y descargarla cuando quieras." });
      // Navegar primero a la ficha de la grabación y cerrar después el diálogo.
      // (Cerrar antes disparaba un refresh de la ruta actual que competía con el push).
      router.push(`/app/voz/${rec.id}`);
      router.refresh();
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la grabación.");
    } finally {
      setSaving(false);
    }
  }

  const chapterOptions = initialChapter && !(CHAPTERS as readonly string[]).includes(initialChapter) ? [...CHAPTERS, initialChapter] : CHAPTERS;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={stage === "details" ? "Guardar tu historia" : stage === "review" ? "Escucha antes de guardar" : "Grabar una historia"}
        description={
          stage === "record"
            ? "Pulsa el micrófono y habla con calma. Puedes pausar y continuar cuando quieras."
            : stage === "review"
              ? "Escucha tu grabación. Si no te convence, vuelve a grabarla sin problema."
              : "Ponle título, elige el capítulo y decide quién puede escucharla."
        }
        className="max-w-xl"
      >
        {!supported && stage === "record" && (
          <p className="rounded-2xl border border-[#e5c9c2] bg-[#fbf1ee] px-4 py-3 text-[13px] leading-relaxed text-[#8c463c]">
            Tu navegador no permite grabar audio directamente. Necesitas una versión actualizada de Chrome, Safari o Edge
            y acceder a la web mediante HTTPS (o desde localhost).
          </p>
        )}

        {stage === "record" && supported && (
          <div className="flex flex-col items-center py-6">
            <div className="relative grid h-44 w-44 place-items-center">
              {recState !== "idle" && (
                <>
                  <span className={cn("absolute inset-0 rounded-full bg-sage-light", recState === "recording" && "animate-breathe")} aria-hidden />
                  <span className={cn("absolute inset-4 rounded-full bg-sage-soft/70", recState === "recording" && "animate-breathe")} style={{ animationDelay: "0.5s" }} aria-hidden />
                </>
              )}
              <button
                type="button"
                onClick={recState === "idle" ? startRecording : recState === "recording" ? pauseRecording : resumeRecording}
                aria-label={recState === "idle" ? "Empezar a grabar" : recState === "recording" ? "Pausar grabación" : "Continuar grabación"}
                className={cn(
                  "relative z-10 grid h-28 w-28 place-items-center rounded-full text-cream shadow-lift transition-all active:scale-95",
                  recState === "paused" ? "bg-forest/80" : "bg-forest hover:bg-forest-deep",
                )}
              >
                {recState === "idle" && !requesting && <Mic className="h-10 w-10" strokeWidth={1.5} aria-hidden />}
                {recState === "idle" && requesting && <Mic className="h-10 w-10 animate-pulse" strokeWidth={1.5} aria-hidden />}
                {recState === "recording" && <Pause className="h-9 w-9" strokeWidth={1.5} aria-hidden />}
                {recState === "paused" && <Play className="ml-1 h-9 w-9" strokeWidth={1.5} aria-hidden />}
              </button>
            </div>

            <p className="mt-5 font-serif text-[2.1rem] leading-none tabular-nums text-ink">{formatDuration(elapsed)}</p>
            <p className={cn("mt-1.5 text-center text-[12.5px] font-medium uppercase tracking-[0.16em]", recState === "recording" ? "text-[#a2554a]" : "text-stone")}>
              {requesting
                ? "Pidiendo permiso para usar el micrófono…"
                : recState === "idle"
                  ? "Lista para grabar"
                  : recState === "recording"
                    ? "● Grabando"
                    : "En pausa"}
            </p>
            {requesting && (
              <p className="mt-2 max-w-xs text-center text-[12px] leading-relaxed text-stone">
                Si tu navegador muestra un aviso, pulsa «Permitir» para empezar a grabar.
              </p>
            )}

            {/* Barras animadas */}
            <div className="mt-4 flex h-9 items-center gap-[3px]" aria-hidden>
              {Array.from({ length: 28 }).map((_, i) => (
                <span
                  key={i}
                  className="w-[4px] rounded-full bg-sage"
                  style={{
                    height: `${10 + ((i * 5) % 8) * 3}px`,
                    animation: recState === "recording" ? `wave 1.1s ease-in-out ${i * 0.06}s infinite` : undefined,
                    opacity: recState === "paused" ? 0.45 : 0.9,
                  }}
                />
              ))}
            </div>

            {recState !== "idle" && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <Button type="button" variant="primary" onClick={stopRecording}>
                  <Square className="h-3.5 w-3.5" aria-hidden /> Finalizar grabación
                </Button>
                <p className="w-full text-center text-[12px] text-stone sm:w-auto">
                  {recState === "paused" ? "Pulsa el botón central para continuar." : "Pulsa el botón central para pausar."}
                </p>
              </div>
            )}

            {recState === "idle" && (
              <p className="mt-5 max-w-sm text-center text-[13px] leading-relaxed text-stone">
                No hay prisa. Si te trabas, pausa, respira y sigue. Tu voz, tal como suena, es lo más valioso.
              </p>
            )}

            {error && <p role="alert" className="mt-4 max-w-sm rounded-2xl bg-[#fbf1ee] px-4 py-3 text-center text-[13px] leading-relaxed text-[#8c463c]">{error}</p>}
          </div>
        )}

        {stage === "review" && blobUrl && (
          <div className="space-y-5 py-2">
            <div className="rounded-[1.5rem] border border-line bg-white p-5">
              <p className="kicker mb-3">Tu grabación</p>
              <AudioPlayer src={blobUrl} duration={duration} />
              <p className="mt-4 text-[12.5px] text-stone">
                Duración: {formatDuration(duration)} · Es solo una vista previa: todavía no se ha guardado nada.
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-between">
              <Button type="button" variant="secondary" onClick={reRecord}>
                <RotateCcw className="h-4 w-4" aria-hidden /> Volver a grabar
              </Button>
              <Button type="button" onClick={() => setStage("details")}>
                Me gusta, continuar
              </Button>
            </div>
          </div>
        )}

        {stage === "details" && (
          <form onSubmit={handleSave} className="space-y-5 pb-1">
            <Field label="Título *" htmlFor="rec-title" hint="Por ejemplo: «El día que conocí a tu abuelo».">
              <Input id="rec-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} required placeholder="Ponle un título a tu historia" autoFocus />
            </Field>

            <Field label="Descripción" htmlFor="rec-desc" hint="Dos líneas para ayudar a quien lo escuche a entender el momento.">
              <Textarea id="rec-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} rows={3} placeholder="¿Qué quieres contar? ¿Quién aparece? ¿Cuándo fue?" />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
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
              <Field label="Fecha del recuerdo" htmlFor="rec-date">
                <Input id="rec-date" type="date" value={recordedOn} onChange={(e) => setRecordedOn(e.target.value)} />
              </Field>
            </div>

            <Field label="¿Quién puede escucharla?">
              <AudiencePicker
                value={audience}
                onChange={setAudience}
                people={people}
                selectedIds={selectedIds}
                onSelectedChange={setSelectedIds}
              />
            </Field>

            <div>
              <p className="mb-2 text-[13px] font-medium text-ink/80">Añadir fotografías (opcional)</p>
              {photos.length > 0 && (
                <div className="mb-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {photos.map((p, i) => (
                    <div key={p.url} className="relative aspect-square overflow-hidden rounded-xl bg-sand">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPhotos(photos.filter((_, j) => j !== i))}
                        className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink/70 text-white"
                        aria-label="Quitar fotografía"
                      >
                        <X className="h-3 w-3" aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <input ref={photoInputRef} id="rec-photos" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addPhotos(e.target.files)} />
              <label htmlFor="rec-photos" className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 text-[13px] font-medium text-ink/75 hover:border-sage">
                <Upload className="h-3.5 w-3.5" aria-hidden /> Elegir fotografías
              </label>
            </div>

            {error && <p role="alert" className="text-[13px] text-[#8c463c]">{error}</p>}

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-between">
              <Button type="button" variant="secondary" onClick={() => setStage("review")}>
                Volver a escuchar
              </Button>
              <Button type="submit" loading={saving}>
                Guardar mi historia
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
