"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  Download,
  FileText,
  ImagePlus,
  Lock,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, ConfirmDialog } from "@/components/ui/primitives";
import { Field, Input, Textarea } from "@/components/ui/input";
import { AudiencePicker, PersonPickerInline } from "@/components/pickers";
import { MediaLightbox } from "@/components/media-lightbox";
import { uploadFamilyFile } from "@/lib/storage";
import type { AlbumItem, Person } from "@/lib/types";
import { cn, formatLongDate, formatShortDate, relativeTime } from "@/lib/utils";

type AlbumEntry = AlbumItem & { people_ids: string[]; people_names?: string[] };

const KIND_LABEL: Record<string, string> = {
  all: "Todo",
  image: "Fotografías",
  video: "Vídeos",
  document: "Documentos",
  note: "Recuerdos escritos",
};

export function AlbumGallery({
  familyId,
  currentUserId,
  people,
  items,
  defaultAudience = "family",
}: {
  familyId: string;
  currentUserId: string;
  people: Person[];
  items: AlbumEntry[];
  defaultAudience?: "family" | "selected" | "only_me";
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<string>("all");
  const [personFilter, setPersonFilter] = useState<string>("__all");
  const [addOpen, setAddOpen] = useState(false);
  const [active, setActive] = useState<AlbumEntry | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; kind: "image" | "video" } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AlbumEntry | null>(null);
  const [busy, setBusy] = useState(false);

  const peopleById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);

  const filtered = items.filter((it) => {
    if (kindFilter !== "all" && it.kind !== kindFilter) return false;
    if (personFilter !== "__all" && !it.people_ids.includes(personFilter)) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const hay = `${it.title} ${it.description ?? ""} ${(it.people_ids ?? []).map((id) => peopleById.get(id)?.first_name ?? "").join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const kindsPresent = ["all", ...Array.from(new Set(items.map((i) => i.kind)))];
  const peopleWithItems = people.filter((p) => items.some((i) => i.people_ids.includes(p.id)));

  async function deleteItem(item: AlbumEntry) {
    setBusy(true);
    const { error } = await supabase.from("album_items").delete().eq("id", item.id);
    setBusy(false);
    setConfirmDelete(null);
    setActive(null);
    if (error) {
      toast.error("No se pudo eliminar el recuerdo");
      return;
    }
    if (item.storage_path) await supabase.storage.from("raices").remove([item.storage_path]);
    toast.success("Recuerdo eliminado");
    router.refresh();
  }

  return (
    <div>
      {/* Barra de herramientas */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por título, persona…"
            aria-label="Buscar en el álbum"
            className="h-11 w-full rounded-full border border-line bg-white pl-10 pr-4 text-[13.5px] text-ink placeholder:text-stone/60 focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage/15"
          />
        </div>
        {peopleWithItems.length > 0 && (
          <select
            value={personFilter}
            onChange={(e) => setPersonFilter(e.target.value)}
            aria-label="Filtrar por persona"
            className="h-11 rounded-full border border-line bg-white px-4 text-[13px] text-ink focus:border-sage focus:outline-none"
          >
            <option value="__all">Todas las personas</option>
            {peopleWithItems.map((p) => (
              <option key={p.id} value={p.id}>{p.first_name} {p.last_name ?? ""}</option>
            ))}
          </select>
        )}
        <Button size="md" onClick={() => setAddOpen(true)} className="ml-auto">
          <Plus className="h-4 w-4" aria-hidden /> Añadir recuerdo
        </Button>
      </div>

      {kindsPresent.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-1.5">
          {kindsPresent.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={cn(
                "h-9 rounded-full border px-4 text-[12.5px] font-medium transition-colors",
                kindFilter === k ? "border-forest bg-forest text-cream" : "border-line bg-white text-ink/70 hover:border-sage",
              )}
            >
              {KIND_LABEL[k] ?? k}
            </button>
          ))}
        </div>
      )}

      {/* Galería */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center rounded-[1.75rem] border border-dashed border-sand-deep bg-white/60 px-6 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-sage-mist text-forest">
            <ImagePlus className="h-6 w-6" aria-hidden />
          </span>
          <h2 className="mt-4 font-serif text-[1.6rem] text-ink">El álbum aún está vacío</h2>
          <p className="mt-2 max-w-md text-[14px] leading-relaxed text-stone">
            Empieza por esa foto antigua que todos guardáis en un cajón. Añade una fecha, unas líneas y quién aparece.
          </p>
          <Button className="mt-5" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden /> Añadir el primer recuerdo
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-sand-deep px-4 py-10 text-center text-[13.5px] text-stone">
          No hay recuerdos que coincidan con esos filtros.
        </p>
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 xl:columns-3 [&>*]:mb-4">
          {filtered.map((item) => (
            <AlbumCard
              key={item.id}
              item={item}
              peopleById={peopleById}
              onOpen={() => setActive(item)}
            />
          ))}
        </div>
      )}

      {/* Añadir recuerdo */}
      <AlbumUploadDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        familyId={familyId}
        currentUserId={currentUserId}
        people={people}
        defaultAudience={defaultAudience}
        onSaved={() => {
          setAddOpen(false);
          router.refresh();
        }}
      />

      {/* Visor del recuerdo */}
      <AlbumItemDialog
        item={active}
        onClose={() => setActive(null)}
        peopleById={peopleById}
        currentUserId={currentUserId}
        onPlay={(url, kind) => setLightbox({ url, kind })}
        onDelete={(item) => setConfirmDelete(item)}
      />

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(v) => !v && setConfirmDelete(null)}
        title="¿Eliminar este recuerdo del álbum?"
        description="Se borrará la imagen y sus datos para toda la familia. Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        destructive
        loading={busy}
        onConfirm={() => confirmDelete && deleteItem(confirmDelete)}
      />

      <MediaLightbox
        open={!!lightbox}
        onOpenChange={(v) => !v && setLightbox(null)}
        url={lightbox?.url ?? null}
        kind={lightbox?.kind ?? "image"}
      />
    </div>
  );
}

function AlbumCard({
  item,
  peopleById,
  onOpen,
}: {
  item: AlbumEntry;
  peopleById: Map<string, Person>;
  onOpen: () => void;
}) {
  if (item.kind === "note") {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="block w-full break-inside-avoid rounded-[1.6rem] border border-line bg-sage-mist/80 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-sage"
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-forest">
          <FileText className="h-3.5 w-3.5" aria-hidden /> Recuerdo escrito
        </span>
        <span className="mt-2 block font-serif text-[1.3rem] leading-snug text-ink">{item.title}</span>
        {item.description && <span className="mt-2 line-clamp-4 block text-[13.5px] leading-relaxed text-ink/70">{item.description}</span>}
        <span className="mt-3 block text-[12px] text-stone">{item.occurred_on ? formatShortDate(item.occurred_on) : ""}</span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative block w-full break-inside-avoid overflow-hidden rounded-[1.6rem] border border-line bg-sand text-left"
    >
      {item.url ? (
        item.kind === "video" ? (
          <>
            <video src={item.url} muted playsInline preload="metadata" className="max-h-[460px] w-full object-cover" />
            <span className="absolute inset-0 grid place-items-center bg-ink/15">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-white/90 text-[15px] text-forest">▶</span>
            </span>
          </>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.url}
            alt={item.title}
            loading="lazy"
            className="max-h-[460px] min-h-[160px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        )
      ) : item.kind === "document" ? (
        <span className="grid aspect-[4/3] w-full place-items-center bg-white text-stone">
          <FileText className="h-10 w-10" aria-hidden />
        </span>
      ) : null}

      <span className="pointer-events-none absolute inset-x-0 bottom-0 block bg-gradient-to-t from-ink/85 via-ink/35 to-transparent p-4 pt-12">
        <span className="block font-serif text-[1.15rem] leading-snug text-cream">{item.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-cream/80">
          {item.occurred_on && <span>{formatShortDate(item.occurred_on)}</span>}
          {(item.people_names ?? []).slice(0, 3).map((n, i) => (
            <span key={i}>· {n}</span>
          ))}
        </span>
      </span>
      {item.audience !== "family" && (
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[10.5px] font-medium text-ink/70 backdrop-blur">
          {item.audience === "only_me" ? <Lock className="h-3 w-3" aria-hidden /> : <UserCheck className="h-3 w-3" aria-hidden />}
          {item.audience === "only_me" ? "Solo tú" : "Privado"}
        </span>
      )}
    </button>
  );
}

function AlbumItemDialog({
  item,
  onClose,
  peopleById,
  currentUserId,
  onPlay,
  onDelete,
}: {
  item: AlbumEntry | null;
  onClose: () => void;
  peopleById: Map<string, Person>;
  currentUserId: string;
  onPlay: (url: string, kind: "image" | "video") => void;
  onDelete: (item: AlbumEntry) => void;
}) {
  if (!item) return null;
  const mine = item.owner_user === currentUserId;
  return (
    <Dialog open={!!item} onOpenChange={(v) => !v && onClose()}>
      <DialogContent title={item.title} description={[item.occurred_on ? formatLongDate(item.occurred_on) : null, item.owner_name ? `Añadido por ${mine ? "ti" : item.owner_name}` : null, relativeTime(item.created_at)].filter(Boolean).join(" · ")} className="max-w-3xl">
        <div className="space-y-5">
          {item.url && item.kind !== "note" && (
            item.kind === "video" ? (
              <video src={item.url} controls className="max-h-[60dvh] w-full rounded-2xl bg-black" />
            ) : (
              <button type="button" onClick={() => onPlay(item.url!, "image")} className="block w-full overflow-hidden rounded-2xl bg-sand" aria-label="Ampliar imagen">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={item.title} className="max-h-[60dvh] w-full object-contain" />
              </button>
            )
          )}
          {item.kind === "document" && item.url && (
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-[13px] font-medium text-cream">
              <FileText className="h-4 w-4" aria-hidden /> Abrir documento
            </a>
          )}
          {item.description && (
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink/85 text-pretty">{item.description}</p>
          )}

          {(item.people_ids ?? []).length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-stone">Personas en este recuerdo</p>
              <div className="flex flex-wrap gap-2">
                {item.people_ids.map((pid) => {
                  const p = peopleById.get(pid);
                  if (!p) return null;
                  return (
                    <Link
                      key={pid}
                      href={`/app/arbol/${pid}`}
                      className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3.5 text-[12.5px] font-medium text-ink transition-colors hover:border-sage"
                    >
                      <Avatar name={p.first_name} src={p.avatar_url} size="xs" className="h-6 w-6 text-[9px]" />
                      {p.first_name} {p.last_name ?? ""}
                      <ArrowUpRight className="h-3 w-3 text-stone" aria-hidden />
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="sand">
                <CalendarDays className="h-3 w-3" aria-hidden /> {item.occurred_on ? formatLongDate(item.occurred_on) : "Sin fecha"}
              </Badge>
              {item.audience !== "family" && (
                <Badge variant="outline">{item.audience === "only_me" ? "Solo tú" : "Personas concretas"}</Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              {item.url && item.kind !== "note" && (
                <a href={item.url} download target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[12.5px] font-medium text-ink hover:border-sage">
                  <Download className="h-3.5 w-3.5" aria-hidden /> Descargar
                </a>
              )}
              {mine && (
                <button type="button" onClick={() => onDelete(item)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium text-[#8c463c] hover:bg-[#fbf1ee]">
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Eliminar
                </button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AlbumUploadDialog({
  open,
  onOpenChange,
  familyId,
  currentUserId,
  people,
  onSaved,
  defaultAudience = "family",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  familyId: string;
  currentUserId: string;
  people: Person[];
  onSaved: () => void;
  defaultAudience?: "family" | "selected" | "only_me";
}) {
  const supabase = useMemo(() => createClient(), []);
  const [files, setFiles] = useState<{ file: File; url: string; kind: "image" | "video" | "document" }[]>([]);
  const [asNote, setAsNote] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [selectedPeople, setSelectedPeople] = useState<string[]>([]);
  const [audience, setAudience] = useState<"family" | "selected" | "only_me">(defaultAudience);
  const [audienceSelected, setAudienceSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function reset() {
    files.forEach((f) => URL.revokeObjectURL(f.url));
    setFiles([]);
    setAsNote(false);
    setTitle("");
    setDescription("");
    setDate("");
    setSelectedPeople([]);
    setAudience(defaultAudience);
    setAudienceSelected([]);
    setError(null);
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    setError(null);
    const next = [...files];
    for (const file of Array.from(list)) {
      const kind = file.type.startsWith("image/") ? "image" : file.type.startsWith("video/") ? "video" : "document";
      if (kind === "document" && !file.type.includes("pdf")) {
        setError("De momento solo podemos guardar documentos en PDF.");
        continue;
      }
      if (file.size > 100 * 1024 * 1024) {
        setError(`«${file.name}» supera los 100 MB.`);
        continue;
      }
      if (next.length >= 8) break;
      next.push({ file, url: kind === "document" ? "" : URL.createObjectURL(file), kind });
    }
    setFiles(next);
    if (inputRef.current) inputRef.current.value = "";
  }

  function inferTitle(name: string) {
    return name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (asNote) {
      if (title.trim().length < 2) return setError("Escribe un título para el recuerdo.");
      if (description.trim().length < 2) return setError("Escribe el recuerdo.");
    } else {
      if (files.length === 0) return setError("Elige al menos una fotografía, vídeo o documento.");
      if (files.length > 1 && title.trim().length === 0) setError("Con varios archivos usaremos el nombre de cada uno como título.");
    }
    if (audience === "selected" && audienceSelected.length === 0) {
      return setError("Elige al menos a una persona para la audiencia seleccionada.");
    }

    setBusy(true);
    try {
      if (asNote) {
        const { data: note, error: noteErr } = await supabase
          .from("album_items")
          .insert({
            family_id: familyId,
            owner_user: currentUserId,
            title: title.trim(),
            description: description.trim(),
            occurred_on: date || null,
            kind: "note",
            audience,
          })
          .select("id")
          .single();
        if (noteErr || !note) throw new Error(noteErr?.message ?? "No se pudo guardar el recuerdo");
        if (selectedPeople.length > 0) {
          await supabase.from("album_people").insert(selectedPeople.map((pid) => ({ album_item_id: note.id, person_id: pid, family_id: familyId })));
        }
        if (audience === "selected") {
          await supabase.from("audience_members").insert(audienceSelected.map((pid) => ({ family_id: familyId, resource_type: "album_item", resource_id: note.id, person_id: pid })));
        }
      } else {
        for (const f of files) {
          const path = await uploadFamilyFile(supabase, familyId, "album", f.file, f.file.name);
          const { data: item, error: insErr } = await supabase
            .from("album_items")
            .insert({
              family_id: familyId,
              owner_user: currentUserId,
              title: (files.length === 1 && title.trim()) || inferTitle(f.file.name) || "Recuerdo",
              description: description.trim() || null,
              occurred_on: date || null,
              kind: f.kind,
              storage_path: path,
              mime: f.file.type,
              size_bytes: f.file.size,
              audience,
            })
            .select("id")
            .single();
          if (insErr || !item) throw new Error(insErr?.message ?? "No se pudo guardar el recuerdo");
          if (selectedPeople.length > 0) {
            await supabase.from("album_people").insert(selectedPeople.map((pid) => ({ album_item_id: item.id, person_id: pid, family_id: familyId })));
          }
          if (audience === "selected") {
            await supabase.from("audience_members").insert(audienceSelected.map((pid) => ({ family_id: familyId, resource_type: "album_item", resource_id: item.id, person_id: pid })));
          }
        }
      }
      toast.success(asNote ? "Recuerdo guardado en el álbum" : files.length > 1 ? `${files.length} recuerdos añadidos al álbum` : "Recuerdo añadido al álbum");
      reset();
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent
        title="Añadir al álbum"
        description="Fotografías antiguas, vídeos, documentos o un recuerdo escrito. Puedes añadir varios archivos a la vez."
        className="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5 pb-1">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setAsNote(false)}
              className={cn("h-9 rounded-full border px-4 text-[12.5px] font-medium transition-colors", !asNote ? "border-forest bg-forest text-cream" : "border-line bg-white text-ink/70 hover:border-sage")}
            >
              Foto, vídeo o documento
            </button>
            <button
              type="button"
              onClick={() => setAsNote(true)}
              className={cn("h-9 rounded-full border px-4 text-[12.5px] font-medium transition-colors", asNote ? "border-forest bg-forest text-cream" : "border-line bg-white text-ink/70 hover:border-sage")}
            >
              Solo texto
            </button>
          </div>

          {!asNote && (
            <div>
              <input ref={inputRef} id="album-files" type="file" accept="image/*,video/*,application/pdf" multiple className="sr-only" onChange={(e) => addFiles(e.target.files)} />
              {files.length === 0 ? (
                <label htmlFor="album-files" className="flex cursor-pointer flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-sage bg-sage-mist/40 px-6 py-9 text-center transition-colors hover:bg-sage-mist">
                  <ImagePlus className="h-7 w-7 text-forest" aria-hidden />
                  <span className="mt-3 text-[14px] font-medium text-ink">Elegir archivos</span>
                  <span className="mt-1 text-[12.5px] text-stone">Fotos, vídeos o PDF · hasta 8 archivos · máx. 100 MB cada uno</span>
                </label>
              ) : (
                <div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {files.map((f, i) => (
                      <div key={f.url || `${f.file.name}-${i}`} className="relative aspect-square overflow-hidden rounded-2xl bg-sand">
                        {f.kind === "image" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={f.url} alt="" className="h-full w-full object-cover" />
                        ) : f.kind === "video" ? (
                          <video src={f.url} muted playsInline className="h-full w-full object-cover" />
                        ) : (
                          <span className="grid h-full place-items-center text-stone"><FileText className="h-8 w-8" aria-hidden /></span>
                        )}
                        <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-ink/70 text-white" aria-label="Quitar archivo">
                          <X className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      </div>
                    ))}
                  </div>
                  <label htmlFor="album-files" className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-forest hover:underline">
                    <Plus className="h-3.5 w-3.5" aria-hidden /> Añadir más archivos
                  </label>
                </div>
              )}
            </div>
          )}

          <Field label={asNote ? "Título del recuerdo *" : files.length > 1 ? "Título (opcional si subes varios)" : "Título"} htmlFor="album-title">
            <Input id="album-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder={asNote ? "La radio del abuelo Antonio" : "La familia al completo, 1952"} />
          </Field>

          <Field label={asNote ? "Cuéntalo con tus palabras *" : "Descripción"} htmlFor="album-desc" hint="¿Quién aparece? ¿Dónde y cuándo fue? ¿Qué historia hay detrás?">
            <Textarea id="album-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} rows={asNote ? 5 : 3} placeholder="Lo que recordamos de este momento…" />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Fecha del recuerdo" htmlFor="album-date" hint="Aunque sea aproximada.">
              <Input id="album-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Personas que aparecen">
              <PersonPickerInline people={people} selected={selectedPeople} onChange={setSelectedPeople} />
            </Field>
          </div>

          <Field label="¿Quién puede verlo?">
            <AudiencePicker value={audience} onChange={setAudience} people={people} selectedIds={audienceSelected} onSelectedChange={setAudienceSelected} />
          </Field>

          {error && <p role="alert" className="text-[13px] text-[#8c463c]">{error}</p>}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" loading={busy}>Guardar en el álbum</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
