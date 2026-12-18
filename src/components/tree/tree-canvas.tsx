"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Lock, Minus, Plus, Maximize2 } from "lucide-react";
import { Avatar } from "@/components/avatar";
import {
  CARD_H,
  CARD_W,
  GEN_GAP,
  PADDING,
  kinshipLabel,
  romanGeneration,
  type TreeLayout,
} from "@/lib/genealogy";
import type { Person, Relationship } from "@/lib/types";
import { cn, displayName, lifespan } from "@/lib/utils";

export function TreeCanvas({
  people,
  relationships,
  layout,
  meId,
  selectedId,
  highlightIds,
  focusId,
  onSelect,
}: {
  people: Person[];
  relationships: Relationship[];
  layout: TreeLayout;
  meId: string | null;
  selectedId: string | null;
  highlightIds: Set<string> | null;
  focusId: string | null;
  onSelect: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ startX: number; startY: number; viewX: number; viewY: number; moved: boolean; startDist?: number; startK?: number; midX?: number; midY?: number } | null>(null);
  const didDrag = useRef(false);

  const peopleById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);

  const clampK = (k: number) => Math.min(1.7, Math.max(0.32, k));

  const fit = useCallback(
    (maxScale = 1) => {
      const el = containerRef.current;
      if (!el) return;
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      const k = Math.min(maxScale, Math.max(0.32, Math.min(cw / layout.width, ch / layout.height)));
      setView({ k, x: (cw - layout.width * k) / 2, y: Math.max(14, (ch - layout.height * k) / 2) });
    },
    [layout.width, layout.height],
  );

  /** Vista inicial: centrada en la persona del usuario (o en todo el árbol si no tiene ficha). */
  const focusInitial = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const cw = el.clientWidth;
    const ch = el.clientHeight;
    const fitK = Math.min(cw / layout.width, ch / layout.height);
    const myNode = meId ? layout.nodes[meId] : null;
    if (myNode) {
      const k = clampK(Math.max(fitK, 0.82));
      setView({ k, x: cw / 2 - myNode.x * k, y: ch / 2 - (myNode.y + CARD_H / 2) * k });
    } else {
      fit();
    }
  }, [fit, layout.nodes, layout.width, layout.height, meId]);

  useEffect(() => {
    focusInitial();
    const onResize = () => focusInitial();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [focusInitial]);

  // Centrar en una persona (búsqueda o "centrar en mí")
  useEffect(() => {
    if (!focusId) return;
    const el = containerRef.current;
    const node = layout.nodes[focusId];
    if (!el || !node) return;
    setView((v) => {
      const k = Math.max(v.k, 0.85);
      return {
        k,
        x: el.clientWidth / 2 - node.x * k,
        y: el.clientHeight / 2 - (node.y + CARD_H / 2) * k,
      };
    });
  }, [focusId, layout.nodes]);

  // Zoom con rueda (listener nativo no pasivo)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 2) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const v = viewRef.current;
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0016));
      const nk = clampK(v.k * factor);
      setView({
        k: nk,
        x: mx - ((mx - v.x) * nk) / v.k,
        y: my - ((my - v.y) * nk) / v.k,
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  function zoomBy(factor: number) {
    const el = containerRef.current;
    if (!el) return;
    const v = viewRef.current;
    const cx = el.clientWidth / 2;
    const cy = el.clientHeight / 2;
    const nk = clampK(v.k * factor);
    setView({ k: nk, x: cx - ((cx - v.x) * nk) / v.k, y: cy - ((cy - v.y) * nk) / v.k });
  }

  function onPointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("[data-tree-card]")) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      gesture.current = { startX: e.clientX, startY: e.clientY, viewX: viewRef.current.x, viewY: viewRef.current.y, moved: false };
      didDrag.current = false;
    } else if (pointers.current.size === 2) {
      const pts = Array.from(pointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const rect = containerRef.current!.getBoundingClientRect();
      gesture.current = {
        startX: 0, startY: 0, viewX: viewRef.current.x, viewY: viewRef.current.y, moved: true,
        startDist: dist, startK: viewRef.current.k,
        midX: (pts[0].x + pts[1].x) / 2 - rect.left, midY: (pts[0].y + pts[1].y) / 2 - rect.top,
      };
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;

    if (pointers.current.size === 2 && g.startDist && g.startK !== undefined) {
      const pts = Array.from(pointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const nk = clampK(g.startK * (dist / g.startDist));
      const mx = g.midX ?? 0;
      const my = g.midY ?? 0;
      setView({ k: nk, x: mx - ((mx - g.viewX) * nk) / g.startK, y: my - ((my - g.viewY) * nk) / g.startK });
      return;
    }

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      g.moved = true;
      didDrag.current = true;
    }
    setView((v) => ({ ...v, x: g.viewX + dx, y: g.viewY + dy }));
  }

  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) {
      window.setTimeout(() => (didDrag.current = false), 50);
      gesture.current = null;
    }
  }

  const genLines = Array.from({ length: layout.generations }, (_, i) => {
    const y = PADDING + i * (CARD_H + GEN_GAP) + CARD_H / 2;
    return { i, y };
  });

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className="relative h-[62dvh] min-h-[420px] w-full touch-none overflow-hidden rounded-[1.75rem] border border-line bg-[#F6F3EC] sm:h-[66dvh] lg:h-[calc(100dvh-17.5rem)] lg:min-h-[520px]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(82,102,83,0.13) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="application"
        aria-label="Árbol genealógico interactivo. Arrastra para moverte y usa los botones para ampliar."
      >
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.k})`,
          }}
        >
          {/* Guías de generación y conectores */}
          <svg width={layout.width} height={layout.height} className="pointer-events-none absolute left-0 top-0 overflow-visible" aria-hidden>
            {genLines.map(({ i, y }) => (
              <g key={i}>
                <line x1={12} x2={layout.width - 12} y1={y + CARD_H / 2 + 18} y2={y + CARD_H / 2 + 18} stroke="#DCD5C8" strokeWidth={1} strokeDasharray="3 6" />
                <text x={12} y={y - CARD_H / 2 - 10} fill="#A7B5A0" fontSize={11} letterSpacing={1.8} fontFamily="var(--font-sans)">
                  {`GENERACIÓN ${romanGeneration(i)}`}
                </text>
              </g>
            ))}
            {layout.links.map((l, idx) => {
              if (l.kind === "partner") {
                return (
                  <line
                    key={idx}
                    x1={l.x1}
                    y1={l.y1}
                    x2={l.x2}
                    y2={l.y2}
                    stroke="#A7B5A0"
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                );
              }
              const pts = l.points ?? [];
              const d = pts.length
                ? `M ${pts[0].x} ${pts[0].y} ` +
                  pts.slice(1).map((p, i) => {
                    if (i === 0) return `L ${p.x} ${p.y}`;
                    return `L ${p.x} ${p.y}`;
                  }).join(" ")
                : `M ${l.x1} ${l.y1} L ${l.x2} ${l.y2}`;
              return (
                <path
                  key={idx}
                  d={d}
                  fill="none"
                  stroke="#B4BEAC"
                  strokeWidth={1.75}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>

          {/* Tarjetas */}
          {people.map((p) => {
            const node = layout.nodes[p.id];
            if (!node) return null;
            const isSelf = p.id === meId;
            const isSelected = p.id === selectedId;
            const dimmed = highlightIds !== null && !highlightIds.has(p.id) && !isSelf;
            const hidden = p.participation === "none" || p.first_name === "Perfil reservado";
            const years = lifespan(p.birth_date, p.death_date);
            const kin = kinshipLabel(meId, p.id, people, relationships).replace(/^Tu /, "");
            const sublabel = hidden
              ? "No participa"
              : p.last_name
                ? `${p.last_name}${years ? ` · ${years}` : ""}`
                : years || kin || "Familiar";
            return (
              <button
                key={p.id}
                type="button"
                data-tree-card
                onClick={() => {
                  if (didDrag.current) return;
                  onSelect(p.id);
                }}
                style={{ left: node.x - CARD_W / 2, top: node.y, width: CARD_W, height: CARD_H }}
                className={cn(
                  "absolute flex items-center gap-2.5 rounded-[1.15rem] border bg-white px-3 text-left shadow-[0_1px_2px_rgba(43,42,38,0.05),0_10px_22px_-18px_rgba(43,42,38,0.4)] transition-all duration-200",
                  isSelected ? "z-20 border-forest ring-2 ring-forest/25" : "border-line hover:border-sage hover:shadow-lift",
                  isSelf && !isSelected && "border-sage ring-2 ring-sage/35",
                  dimmed && "opacity-25",
                  highlightIds?.has(p.id) && "border-forest",
                )}
              >
                {hidden ? (
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sand text-stone">
                    <Lock className="h-4 w-4" aria-hidden />
                  </span>
                ) : (
                  <Avatar name={displayName(p)} src={p.avatar_url} size="sm" tone={isSelf ? "forest" : "sage"} />
                )}
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate font-serif text-[15px] leading-tight", hidden ? "text-stone" : "text-ink")}>
                    {hidden ? "Perfil reservado" : p.first_name}
                  </span>
                  <span className="block truncate text-[11.5px] leading-tight text-stone">
                    {sublabel}
                  </span>
                  {isSelf && (
                    <span className="absolute -right-2 -top-2 rounded-full bg-forest px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-wider text-cream">
                      Tú
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Controles */}
        <div className="absolute bottom-4 right-4 flex items-center gap-1 rounded-full border border-line bg-white/95 p-1 shadow-soft backdrop-blur">
          <button type="button" onClick={() => zoomBy(1 / 1.2)} className="grid h-8 w-8 place-items-center rounded-full text-ink/70 hover:bg-sand" aria-label="Alejar">
            <Minus className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" onClick={() => zoomBy(1.2)} className="grid h-8 w-8 place-items-center rounded-full text-ink/70 hover:bg-sand" aria-label="Acercar">
            <Plus className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" onClick={() => fit()} className="grid h-8 w-8 place-items-center rounded-full text-ink/70 hover:bg-sand" aria-label="Ver el árbol completo">
            <Maximize2 className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>

        <p className="pointer-events-none absolute left-4 top-4 hidden rounded-full border border-line bg-white/85 px-3 py-1.5 text-[11px] text-stone backdrop-blur sm:block">
          Arrastra para moverte · Pellizca o usa la rueda para ampliar
        </p>
      </div>
    </div>
  );
}
