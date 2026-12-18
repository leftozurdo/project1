"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Mic, Shuffle, Sparkles, Volume2 } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/primitives";
import { AudioPlayer } from "./audio-player";
import { VoiceRecorderDialog } from "./voice-recorder";
import { CHAPTERS, VOICE_PROMPTS } from "@/lib/constants";
import type { Person, Recording } from "@/lib/types";
import { cn, formatDuration, formatShortDate } from "@/lib/utils";

export function VoiceStudio({
  familyId,
  currentUserId,
  currentPersonId,
  people,
  recordings,
  defaultAudience = "family",
}: {
  familyId: string;
  currentUserId: string;
  currentPersonId: string | null;
  people: Person[];
  recordings: Recording[];
  defaultAudience?: "family" | "selected" | "only_me";
}) {
  const router = useRouter();
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [recChapter, setRecChapter] = useState<string | null>(null);
  const [recPrompt, setRecPrompt] = useState<string | null>(null);
  const [promptChapter, setPromptChapter] = useState<string>(CHAPTERS[0]);
  const [promptIdx, setPromptIdx] = useState(0);
  const [tab, setTab] = useState<"all" | "mine">("all");
  const [chapterFilter, setChapterFilter] = useState<string>("__all");

  const promptList = VOICE_PROMPTS[promptChapter] ?? [];
  const prompt = promptList[promptIdx % Math.max(promptList.length, 1)];

  function nextPrompt() {
    setPromptIdx((i) => i + 1);
  }

  function openRecorder(opts?: { chapter?: string | null; prompt?: string | null }) {
    setRecChapter(opts?.chapter ?? null);
    setRecPrompt(opts?.prompt ?? null);
    setRecorderOpen(true);
  }

  const usedChapters = useMemo(() => {
    const set = new Set<string>();
    recordings.forEach((r) => r.chapter && set.add(r.chapter));
    return Array.from(set);
  }, [recordings]);

  const filtered = recordings.filter((r) => {
    if (tab === "mine" && !r.is_mine) return false;
    if (chapterFilter !== "__all" && r.chapter !== chapterFilter) return false;
    return true;
  });

  const mineCount = recordings.filter((r) => r.is_mine).length;

  return (
    <div className="space-y-10">
      {/* Llamada a grabar */}
      <section className="relative overflow-hidden rounded-[2rem] border border-line bg-white p-6 shadow-soft sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-sage-light/70" aria-hidden />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="kicker">Un diario de vida en audio</p>
            <h2 className="mt-3 font-serif text-[2rem] leading-[1.08] text-ink sm:text-[2.4rem]">
              Tu voz es el recuerdo que ningún papel puede guardar.
            </h2>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-stone">
              Graba por capítulos: tu infancia, tus viajes, las personas que marcaron tu vida. Escúchalo antes de
              guardar, vuelve a grabarlo si quieres, y decide quién puede oírlo. El audio original siempre se conserva
              y puedes descargarlo.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-stretch gap-2.5 sm:flex-row lg:flex-col">
            <Button size="lg" onClick={() => openRecorder()} className="shadow-lift">
              <Mic className="h-4.5 w-4.5" aria-hidden /> Grabar una historia
            </Button>
            <p className="text-center text-[12px] text-stone">Necesitarás dar permiso al micrófono.</p>
          </div>
        </div>
      </section>

      {/* Preguntas para recordar */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="relative overflow-hidden rounded-[2rem] bg-forest p-6 text-cream sm:p-8">
          <div className="grain pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative">
            <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-sage">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> Preguntas para recordar
            </p>
            <div className="mt-4">
              <span className="sr-only">Elige un tema</span>
              <Select value={promptChapter} onValueChange={(v) => { setPromptChapter(v); setPromptIdx(0); }}>
                <SelectTrigger className="h-10 w-full max-w-xs rounded-full border-cream/25 bg-cream/10 text-[13px] text-cream focus:border-sage">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHAPTERS.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="mt-5 min-h-[5.5rem] font-serif text-[1.45rem] italic leading-snug text-cream sm:text-[1.65rem]">
              «{prompt}»
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={nextPrompt}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-cream/25 px-4 text-[13px] font-medium text-cream transition-colors hover:bg-cream/10"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden /> Otra pregunta
              </button>
              <button
                type="button"
                onClick={() => openRecorder({ chapter: promptChapter, prompt })}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-cream px-4 text-[13px] font-medium text-forest transition-colors hover:bg-white"
              >
                <Mic className="h-3.5 w-3.5" aria-hidden /> Grabar sobre esta pregunta
              </button>
            </div>
            <p className="mt-4 text-[12px] leading-relaxed text-cream/60">
              No hace falta responder a todo. Estas preguntas son solo una excusa para empezar a hablar.
            </p>
          </div>
        </div>

        <div className="rounded-[2rem] border border-line bg-white p-6 sm:p-7">
          <p className="kicker">Capítulos sugeridos</p>
          <h3 className="mt-2 font-serif text-[1.5rem] leading-snug text-ink">Tu historia, ordenada como quieras</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {CHAPTERS.map((c) => {
              const count = recordings.filter((r) => r.chapter === c).length;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => openRecorder({ chapter: c })}
                  className="group inline-flex items-center gap-2 rounded-full border border-line bg-cream/60 py-1.5 pl-3.5 pr-3 text-[12.5px] font-medium text-ink/80 transition-colors hover:border-sage hover:bg-sage-mist"
                >
                  {c}
                  {count > 0 && <span className="rounded-full bg-white px-1.5 text-[10.5px] text-forest">{count}</span>}
                  <Mic className="h-3 w-3 text-forest opacity-50 transition-opacity group-hover:opacity-100" aria-hidden />
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-[12.5px] leading-relaxed text-stone">
            Elige un capítulo para grabar directamente sobre él, o graba libremente y asígnalo después.
          </p>
        </div>
      </section>

      {/* Voces guardadas */}
      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="kicker">Voces guardadas</p>
            <h2 className="mt-1.5 font-serif text-[1.6rem] text-ink">
              {recordings.length} {recordings.length === 1 ? "historia" : "historias"} para escuchar con calma
            </h2>
          </div>
          <div className="flex rounded-full border border-line bg-white p-1">
            <button
              type="button"
              onClick={() => setTab("all")}
              className={cn("h-8 rounded-full px-4 text-[12.5px] font-medium transition-colors", tab === "all" ? "bg-forest text-cream" : "text-stone hover:text-ink")}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setTab("mine")}
              className={cn("h-8 rounded-full px-4 text-[12.5px] font-medium transition-colors", tab === "mine" ? "bg-forest text-cream" : "text-stone hover:text-ink")}
            >
              Mías ({mineCount})
            </button>
          </div>
        </div>

        {usedChapters.length > 0 && (
          <div className="mb-5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setChapterFilter("__all")}
              className={cn(
                "h-8 rounded-full border px-3.5 text-[12px] font-medium transition-colors",
                chapterFilter === "__all" ? "border-forest bg-forest text-cream" : "border-line bg-white text-ink/70 hover:border-sage",
              )}
            >
              Todos los capítulos
            </button>
            {usedChapters.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setChapterFilter(c)}
                className={cn(
                  "h-8 rounded-full border px-3.5 text-[12px] font-medium transition-colors",
                  chapterFilter === c ? "border-forest bg-forest text-cream" : "border-line bg-white text-ink/70 hover:border-sage",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center rounded-[1.75rem] border border-dashed border-sand-deep bg-white/60 px-6 py-12 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-sage-mist text-forest">
              <Volume2 className="h-6 w-6" aria-hidden />
            </span>
            <h3 className="mt-4 font-serif text-[1.45rem] text-ink">
              {recordings.length === 0 ? "Aún no hay voces grabadas" : "No hay grabaciones con ese filtro"}
            </h3>
            <p className="mt-1.5 max-w-md text-[14px] leading-relaxed text-stone">
              {tab === "mine"
                ? "Todavía no has grabado ninguna historia. Empieza por una pregunta sencilla: ¿cómo era la casa donde creciste?"
                : "Sé la primera persona en dejar su voz. Un minuto basta para empezar."}
            </p>
            <Button className="mt-5" size="md" onClick={() => openRecorder()}>
              <Mic className="h-4 w-4" aria-hidden /> Grabar mi primera historia
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((r) => (
              <article key={r.id} className="flex flex-col rounded-[1.75rem] border border-line bg-white p-5 shadow-soft sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-forest">
                      {r.chapter ?? "Sin capítulo"}
                    </p>
                    <h3 className="mt-1.5 font-serif text-[1.4rem] leading-tight text-ink">
                      <Link href={`/app/voz/${r.id}`} className="hover:underline hover:decoration-sage hover:underline-offset-4">
                        {r.title}
                      </Link>
                    </h3>
                  </div>
                  {r.audience !== "family" && (
                    <Badge variant="sand">{r.audience === "only_me" ? "Solo yo" : "Seleccionada"}</Badge>
                  )}
                </div>

                {r.description && (
                  <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-stone">{r.description}</p>
                )}

                <div className="mt-4 rounded-2xl bg-cream/70 px-3.5 py-3">
                  {r.audio_url ? (
                    <AudioPlayer src={r.audio_url} duration={r.duration_seconds} downloadName={`${r.title}.${(r.mime ?? "").includes("mp4") ? "m4a" : "webm"}`} />
                  ) : (
                    <p className="text-[12.5px] text-stone">Grabación no disponible.</p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Avatar name={r.owner_name ?? "Familiar"} src={r.owner_avatar_url} size="xs" />
                    <span className="min-w-0">
                      <span className="block truncate text-[12.5px] font-medium text-ink">{r.is_mine ? "Tú" : r.owner_name}</span>
                      <span className="block text-[11px] text-stone">{formatShortDate(r.recorded_on)} · {formatDuration(r.duration_seconds)}</span>
                    </span>
                  </span>
                  <Link
                    href={`/app/voz/${r.id}`}
                    className="inline-flex items-center gap-1 text-[12.5px] font-medium text-forest hover:underline"
                  >
                    Ver ficha <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <VoiceRecorderDialog
        open={recorderOpen}
        onOpenChange={(v) => {
          setRecorderOpen(v);
        }}
        familyId={familyId}
        currentUserId={currentUserId}
        currentPersonId={currentPersonId}
        people={people.filter((p) => p.participation !== "none" && p.first_name !== "Perfil reservado")}
        initialChapter={recChapter}
        initialPrompt={recPrompt}
        defaultAudience={defaultAudience}
      />
    </div>
  );
}
