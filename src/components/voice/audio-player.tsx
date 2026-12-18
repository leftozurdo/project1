"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Pause, Play } from "lucide-react";
import { cn, formatDuration } from "@/lib/utils";

export function AudioPlayer({
  src,
  duration,
  variant = "light",
  downloadName,
  className,
}: {
  src: string;
  duration?: number | null;
  variant?: "light" | "dark" | "cream";
  downloadName?: string;
  className?: string;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(duration ?? 0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => setCurrent(a.currentTime);
    const onMeta = () => {
      if (Number.isFinite(a.duration) && a.duration > 0) setTotal(a.duration);
    };
    const onEnd = () => {
      setPlaying(false);
      setCurrent(0);
    };
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("ended", onEnd);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("ended", onEnd);
    };
  }, [src]);

  async function toggle() {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
      return;
    }
    try {
      setLoading(true);
      // Pausar otros reproductores de la página
      document.querySelectorAll("audio").forEach((el) => {
        if (el !== a && !el.paused) el.pause();
      });
      await a.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    } finally {
      setLoading(false);
    }
  }

  function seek(value: number) {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = value;
    setCurrent(value);
  }

  const pct = total > 0 ? Math.min(100, (current / total) * 100) : 0;
  const dark = variant === "dark";

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <audio ref={audioRef} src={src} preload="metadata" />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pausar grabación" : "Reproducir grabación"}
        className={cn(
          "grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform active:scale-95",
          dark ? "bg-cream text-forest hover:bg-white" : "bg-forest text-cream hover:bg-forest-deep",
          loading && "opacity-80",
        )}
      >
        {playing ? <Pause className="h-4.5 w-4.5" aria-hidden /> : <Play className="ml-0.5 h-4.5 w-4.5" aria-hidden />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="relative h-6">
          {/* Barra de progreso */}
          <div className={cn("absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full", dark ? "bg-cream/20" : "bg-sand")} aria-hidden>
            <div className={cn("h-full rounded-full", dark ? "bg-sage" : "bg-forest")} style={{ width: `${pct}%` }} />
          </div>
          <input
            type="range"
            min={0}
            max={total > 0 ? total : 1}
            step={0.1}
            value={Math.min(current, total || 0)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Posición de la grabación"
            className="absolute inset-0 h-6 w-full cursor-pointer appearance-none bg-transparent opacity-0"
          />
        </div>
        <div className={cn("mt-0.5 flex items-center justify-between text-[11.5px] tabular-nums", dark ? "text-cream/70" : "text-stone")}>
          <span>{formatDuration(current)}</span>
          <span>{formatDuration(total)}</span>
        </div>
      </div>

      {downloadName && src && (
        <a
          href={src}
          download={downloadName}
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors",
            dark ? "text-cream/75 hover:bg-cream/15 hover:text-cream" : "text-stone hover:bg-sand hover:text-ink",
          )}
          aria-label="Descargar grabación original"
          title="Descargar grabación original"
        >
          <Download className="h-4 w-4" aria-hidden />
        </a>
      )}
    </div>
  );
}
