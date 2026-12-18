"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookUser,
  Crosshair,
  ExternalLink,
  MessageCircleHeart,
  Pencil,
  Phone,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { PersonDialog, type PersonAnchor } from "./person-dialog";
import { RelationsDialog } from "./relations-dialog";
import { TreeCanvas } from "./tree-canvas";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { kinshipLabel, type TreeLayout } from "@/lib/genealogy";
import type { Person, Relationship } from "@/lib/types";
import { cn, displayName, formatLongDate, lifespan, safeExternalUrl } from "@/lib/utils";

type RelationChoice = "mother" | "father" | "child" | "partner";
type DialogState =
  | { open: false }
  | { open: true; person: Person | null; anchor: PersonAnchor | null; relation: RelationChoice };

function normalize(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function TreeExperience({
  people,
  relationships,
  layout,
  userId,
  role,
  meId,
  familyName,
  familyId,
}: {
  people: Person[];
  relationships: Relationship[];
  layout: TreeLayout;
  userId: string;
  role: "admin" | "member";
  meId: string | null;
  familyName: string;
  familyId: string;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dialog, setDialog] = useState<DialogState>({ open: false });
  const [relationsOpen, setRelationsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [focusReq, setFocusReq] = useState<{ id: string; nonce: number } | null>(null);

  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const selected = selectedId ? byId.get(selectedId) ?? null : null;

  const normalizedQuery = normalize(search.trim());
  const matches = useMemo(() => {
    if (!normalizedQuery) return [];
    return people
      .filter((p) =>
        normalize(`${p.first_name} ${p.last_name ?? ""} ${p.nickname ?? ""}`).includes(normalizedQuery),
      )
      .slice(0, 6);
  }, [people, normalizedQuery]);

  const highlightIds = useMemo(() => {
    if (!normalizedQuery) return null;
    return new Set(
      people
        .filter((p) => normalize(`${p.first_name} ${p.last_name ?? ""} ${p.nickname ?? ""}`).includes(normalizedQuery))
        .map((p) => p.id),
    );
  }, [people, normalizedQuery]);

  function selectPerson(id: string) {
    setSelectedId(id);
    setSheetOpen(true);
  }

  function focusPerson(id: string) {
    setFocusReq({ id, nonce: Date.now() });
    setSearchFocused(false);
    if (window.innerWidth < 1024) setSheetOpen(false);
  }

  function openAdd(person: Person | null, relation: RelationChoice = "child") {
    setSheetOpen(false);
    // Si la persona ya tiene un rol como madre/padre, se reutiliza al añadirle un hijo/a
    const knownRole = person
      ? relationships.find((r) => r.kind === "parent" && r.from_person === person.id && (r.role === "mother" || r.role === "father"))?.role
      : undefined;
    const anchor: PersonAnchor | null = person ? { id: person.id, name: person.first_name, parentRole: knownRole } : null;
    setDialog({ open: true, person: null, anchor, relation });
  }

  function openEdit(person: Person) {
    setSheetOpen(false);
    setDialog({ open: true, person, anchor: null, relation: "child" });
  }

  const canEdit = (p: Person) =>
    p.user_id === userId || p.allow_profile_edits || (p.user_id === null && role === "admin");

  const myPerson = meId ? byId.get(meId) : null;
  const defaultAnchor = selected ?? myPerson ?? people[0] ?? null;

  return (
    <div>
      {/* Cabecera */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pr-12 lg:pr-14">
        <div className="max-w-2xl">
          <p className="kicker mb-2.5">Árbol genealógico</p>
          <h1 className="font-serif text-[2.15rem] leading-[1.06] text-ink sm:text-[2.6rem]">
            {familyName}
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-stone">
            {people.length} {people.length === 1 ? "persona" : "personas"} · {layout.generations}{" "}
            {layout.generations === 1 ? "generación" : "generaciones"}. Toca a alguien para ver su ficha o
            añadir familiares.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {meId && (
            <Button variant="secondary" size="sm" onClick={() => focusPerson(meId)}>
              <Crosshair className="h-4 w-4" aria-hidden /> Centrar en mí
            </Button>
          )}
          <Button size="sm" onClick={() => openAdd(defaultAnchor, "child")}>
            <UserPlus className="h-4 w-4" aria-hidden /> Añadir familiar
          </Button>
        </div>
      </header>

      {/* Buscador */}
      <div className="relative z-30 mb-4 max-w-md">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone" aria-hidden />
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setSearchFocused(true);
          }}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => window.setTimeout(() => setSearchFocused(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches[0]) focusPerson(matches[0].id);
          }}
          placeholder="Buscar a alguien en el árbol…"
          aria-label="Buscar personas en el árbol"
          className="h-11 w-full rounded-full border border-line bg-white pl-11 pr-10 text-[14.5px] text-ink placeholder:text-stone/60 focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage/20"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-stone hover:bg-sand"
            aria-label="Limpiar búsqueda"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        )}
        {searchFocused && normalizedQuery && (
          <ul className="absolute left-0 right-0 top-12 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-lift">
            {matches.length === 0 && (
              <li className="px-3 py-3 text-[13px] text-stone">No hay nadie con ese nombre en tu familia.</li>
            )}
            {matches.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => focusPerson(m.id)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-sand/50"
                >
                  <Avatar name={displayName(m)} src={m.avatar_url} size="xs" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium text-ink">{displayName(m)}</span>
                    <span className="block truncate text-[11.5px] text-stone">
                      {kinshipLabel(meId, m.id, people, relationships)}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-stone" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Lienzo del árbol */}
      <TreeCanvas
        people={people}
        relationships={relationships}
        layout={layout}
        meId={meId}
        selectedId={selectedId}
        highlightIds={highlightIds}
        focusId={focusReq?.id ?? null}
        onSelect={selectPerson}
      />
      {focusReq && <span className="sr-only" data-focus-nonce={focusReq.nonce} />}

      {people.length === 0 && (
        <div className="mt-4 rounded-2xl border border-dashed border-sand-deep bg-white/70 p-6 text-center">
          <p className="font-serif text-[1.3rem] text-ink">Tu árbol está vacío</p>
          <p className="mt-1 text-[13.5px] text-stone">Añade a la primera persona para empezar.</p>
          <Button className="mt-4" size="sm" onClick={() => openAdd(null)}>
            <Plus className="h-4 w-4" aria-hidden /> Añadir la primera persona
          </Button>
        </div>
      )}

      {/* Panel de persona */}
      <Sheet
        open={sheetOpen && !!selected}
        onOpenChange={(v) => {
          setSheetOpen(v);
          if (!v) setTimeout(() => setSelectedId(null), 250);
        }}
        title={selected ? selected.first_name : ""}
        description={selected ? kinshipLabel(meId, selected.id, people, relationships) : undefined}
      >
        {selected && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar name={displayName(selected)} src={selected.avatar_url} size="xl" tone={selected.id === meId ? "forest" : "sage"} />
              <div className="min-w-0">
                <p className="font-serif text-[1.6rem] leading-tight text-ink">{displayName(selected)}</p>
                {selected.nickname && <p className="mt-0.5 font-serif text-[14px] italic text-stone">«{selected.nickname}»</p>}
                {lifespan(selected.birth_date, selected.death_date) && (
                  <p className="mt-1 text-[13px] text-stone">{lifespan(selected.birth_date, selected.death_date)}</p>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge variant="sage">{kinshipLabel(meId, selected.id, people, relationships)}</Badge>
                  {selected.user_id ? <Badge variant="outline">Tiene cuenta</Badge> : <Badge variant="outline">Solo en el árbol</Badge>}
                </div>
              </div>
            </div>

            {(selected.city || selected.country) && (
              <p className="text-[14px] text-stone">
                {[selected.city, selected.country].filter(Boolean).join(", ")}
              </p>
            )}
            {selected.bio && <p className="whitespace-pre-line text-[14.5px] leading-relaxed text-ink/85">{selected.bio}</p>}
            {selected.birth_date && (
              <p className="text-[13px] text-stone">Nacimiento: {formatLongDate(selected.birth_date)}</p>
            )}
            {selected.death_date && (
              <p className="text-[13px] text-stone">Fallecimiento: {formatLongDate(selected.death_date)}</p>
            )}

            {/* Acciones de contacto (solo si la persona lo autorizó: los campos llegan enmascarados si no) */}
            {(selected.phone || (selected.user_id && selected.allow_messages)) && (
              <div className="flex flex-wrap gap-2">
                {selected.phone && (
                  <a href={`tel:${selected.phone}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-forest px-4 text-[13px] font-medium text-cream">
                    <Phone className="h-4 w-4" aria-hidden /> Llamar
                  </a>
                )}
                {selected.user_id && selected.allow_messages && selected.user_id !== userId && (
                  <Link
                    href={`/app/mensajes?con=${selected.user_id}`}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-[13px] font-medium text-ink hover:border-sage"
                  >
                    <MessageCircleHeart className="h-4 w-4 text-forest" aria-hidden /> Enviar mensaje
                  </Link>
                )}
              </div>
            )}

            {selected.social_links && selected.social_links.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selected.social_links.map((link, i) => (
                  <a
                    key={i}
                    href={safeExternalUrl(link.url) ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[12.5px] font-medium text-ink hover:border-sage"
                  >
                    {link.label || "Enlace"} <ExternalLink className="h-3 w-3 text-stone" aria-hidden />
                  </a>
                ))}
              </div>
            )}

            <div className="grid gap-2.5 border-t border-line pt-5">
              <Link
                href={`/app/arbol/${selected.id}`}
                className="flex items-center justify-between rounded-2xl bg-forest px-4 py-3 text-[14px] font-medium text-cream transition-colors hover:bg-forest-deep"
              >
                <span className="inline-flex items-center gap-2.5">
                  <BookUser className="h-4 w-4" aria-hidden /> Ver ficha completa
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <button
                type="button"
                onClick={() => openAdd(selected, "child")}
                className="flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-3 text-left text-[14px] font-medium text-ink transition-colors hover:border-sage"
              >
                <span className="inline-flex items-center gap-2.5">
                  <UserPlus className="h-4 w-4 text-forest" aria-hidden /> Añadir un familiar
                </span>
                <ArrowRight className="h-4 w-4 text-stone" aria-hidden />
              </button>
              {canEdit(selected) && (
                <button
                  type="button"
                  onClick={() => openEdit(selected)}
                  className="flex items-center gap-2.5 rounded-2xl border border-line bg-white px-4 py-3 text-left text-[14px] font-medium text-ink transition-colors hover:border-sage"
                >
                  <Pencil className="h-4 w-4 text-forest" aria-hidden /> Editar ficha
                </button>
              )}
              <button
                type="button"
                onClick={() => setRelationsOpen(true)}
                className="flex items-center gap-2.5 rounded-2xl border border-line bg-white px-4 py-3 text-left text-[14px] font-medium text-ink transition-colors hover:border-sage"
              >
                <Users className="h-4 w-4 text-forest" aria-hidden /> Editar relaciones
              </button>
            </div>

            {selected.id === meId && (
              <p className="text-[12.5px] leading-relaxed text-stone">
                Esta es tu ficha. Tu fotografía y tus datos de contacto se cambian desde{" "}
                <Link href="/app/perfil" className="font-medium text-forest underline underline-offset-2">Mi perfil</Link>.
              </p>
            )}
          </div>
        )}
      </Sheet>

      {/* Alta / edición de persona */}
      <PersonDialog
        open={dialog.open}
        onOpenChange={(v) => {
          setDialog((d) => (v ? d : { open: false }));
          if (!v) router.refresh();
        }}
        familyId={familyId}
        person={dialog.open ? dialog.person : null}
        anchor={dialog.open ? dialog.anchor : null}
        defaultRelation={dialog.open ? dialog.relation : "child"}
        userId={userId}
        onSaved={() => setSearch("")}
      />

      {/* Gestión de relaciones */}
      {selected && (
        <RelationsDialog
          open={relationsOpen}
          onOpenChange={setRelationsOpen}
          person={selected}
          people={people}
          relationships={relationships}
          familyId={selected.family_id}
          userId={userId}
          canEdit={role === "admin" || selected.user_id === userId || selected.user_id === null}
        />
      )}
    </div>
  );
}
