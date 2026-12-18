import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Cake,
  ExternalLink,
  MapPin,
  MessageCircleHeart,
  Mic,
  Phone,
  Users,
} from "lucide-react";
import { resolveMediaUrl } from "@/lib/illustrations";
import { getFamilyContext, signPaths } from "@/lib/data";
import { kinshipLabel, parentRoleTag } from "@/lib/genealogy";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/ui/misc";
import { PersonEditButton } from "@/components/tree/person-edit-button";
import { PersonRelationsButton } from "@/components/tree/person-relations-button";
import { formatDuration, formatLongDate, formatShortDate, lifespan, safeExternalUrl } from "@/lib/utils";
import type { AlbumItem, Recording } from "@/lib/types";

export const metadata: Metadata = { title: "Ficha familiar" };

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, supabase } = await getFamilyContext();
  const person = ctx.people.find((p) => p.id === id);
  if (!person) notFound();

  const isSelf = person.id === ctx.me?.id;
  const hidden = person.first_name === "Perfil reservado";

  const canEdit = isSelf || person.allow_profile_edits || (person.user_id === null && ctx.role === "admin");

  // Relaciones directas
  const byId = new Map(ctx.people.map((p) => [p.id, p]));
  const peopleFor = (ids: string[]) => ids.map((pid) => byId.get(pid)).filter((p): p is NonNullable<typeof p> => !!p);
  const parents = peopleFor(ctx.relationships.filter((r) => r.kind === "parent" && r.to_person === person.id).map((r) => r.from_person));
  const children = peopleFor(ctx.relationships.filter((r) => r.kind === "parent" && r.from_person === person.id).map((r) => r.to_person));
  const partners = peopleFor(
    ctx.relationships
      .filter((r) => r.kind === "partner" && (r.from_person === person.id || r.to_person === person.id))
      .map((r) => (r.from_person === person.id ? r.to_person : r.from_person)),
  );
  const parentIds = new Set(parents.map((p) => p.id));
  const siblings = ctx.people.filter(
    (p) =>
      p.id !== person.id &&
      ctx.relationships.some((r) => r.kind === "parent" && r.to_person === p.id && parentIds.has(r.from_person)),
  );

  const [{ data: recData }, { data: albumData }] = hidden
    ? [{ data: [] }, { data: [] }]
    : await Promise.all([
        supabase
          .from("recordings")
          .select("id, title, chapter, duration_seconds, recorded_on, audience, created_at")
          .eq("family_id", ctx.family.id)
          .eq("owner_person", person.id)
          .order("created_at", { ascending: false })
          .limit(6),
        supabase
          .from("album_items")
          .select("id, title, occurred_on, kind, storage_path, illustration_key, audience")
          .eq("family_id", ctx.family.id)
          .eq("owner_person", person.id)
          .order("created_at", { ascending: false })
          .limit(8),
      ]);

  const recordings = (recData ?? []) as Partial<Recording>[];
  const albumItems = (albumData ?? []) as Partial<AlbumItem>[];
  const signed = await signPaths(supabase, albumItems.map((a) => a.storage_path));

  if (hidden && !isSelf) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-sand text-stone">
          <Users className="h-7 w-7" aria-hidden />
        </div>
        <h1 className="mt-6 font-serif text-[2.2rem] leading-tight text-ink">Perfil reservado</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-stone">
          Esta persona ha decidido no participar por ahora. Sus datos personales no se muestran, pero su
          vínculo familiar sigue formando parte del árbol.
        </p>
        <Link href="/app/arbol" className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-forest hover:underline">
          Volver al árbol <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    );
  }

  // Rol explícito de cada progenitor (madre / padre / sin especificar): no depende del género
  const parentRoles: Record<string, (typeof ctx.relationships)[number]["role"]> = {};
  for (const r of ctx.relationships) {
    if (r.kind === "parent" && r.to_person === person.id) parentRoles[r.from_person] = r.role;
  }
  const relationGroups: { title: string; list: typeof ctx.people; roles?: Record<string, (typeof ctx.relationships)[number]["role"]> }[] = [
    { title: "Padres", list: parents, roles: parentRoles },
    { title: "Pareja", list: partners },
    { title: "Hermanos y hermanas", list: siblings },
    { title: "Hijos e hijas", list: children },
  ].filter((g) => g.list.length > 0);

  return (
    <div>
      <Link href="/app/arbol" className="mb-6 inline-flex items-center gap-1.5 text-[13px] text-stone hover:text-ink">
        ← Volver al árbol
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-8">
          {/* Cabecera de la ficha */}
          <section className="relative overflow-hidden rounded-[2rem] border border-line bg-white p-6 shadow-soft sm:p-8">
            <div className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-sage-light/70" aria-hidden />
            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start">
              <Avatar name={person.first_name} src={person.avatar_url} size="2xl" tone={isSelf ? "forest" : "sage"} className="ring-4 ring-cream" />
              <div className="min-w-0 flex-1">
                <p className="kicker">{isSelf ? "Tu ficha" : kinshipLabel(ctx.me?.id, person.id, ctx.people, ctx.relationships)}</p>
                <h1 className="mt-2 font-serif text-[2.2rem] leading-[1.05] text-ink sm:text-[2.5rem]">
                  {person.first_name} {person.last_name ?? ""}
                </h1>
                {person.nickname && (
                  <p className="mt-1 font-serif text-[1.1rem] italic text-forest">«{person.nickname}»</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {lifespan(person.birth_date, person.death_date) && (
                    <Badge variant="sand">{lifespan(person.birth_date, person.death_date)}</Badge>
                  )}
                  {person.death_date && <Badge variant="outline">En memoria</Badge>}
                  {person.city || person.country ? (
                    <span className="inline-flex items-center gap-1.5 text-[13px] text-stone">
                      <MapPin className="h-3.5 w-3.5" aria-hidden />
                      {[person.city, person.country].filter(Boolean).join(", ")}
                    </span>
                  ) : null}
                </div>

                {person.bio && (
                  <p className="mt-5 whitespace-pre-line text-[15px] leading-relaxed text-ink/85 text-pretty">{person.bio}</p>
                )}

                <div className="mt-6 flex flex-wrap gap-2">
                  {person.phone && (
                    <a href={`tel:${person.phone}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-forest px-4 text-[13px] font-medium text-cream">
                      <Phone className="h-4 w-4" aria-hidden /> Llamar
                    </a>
                  )}
                  {person.user_id && person.allow_messages && person.user_id !== ctx.user.id && (
                    <Link
                      href={`/app/mensajes?con=${person.user_id}`}
                      className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-[13px] font-medium text-ink hover:border-sage"
                    >
                      <MessageCircleHeart className="h-4 w-4 text-forest" aria-hidden /> Enviar mensaje
                    </Link>
                  )}
                  {person.social_links.map((l, i) => (
                    <a
                      key={i}
                      href={safeExternalUrl(l.url) ?? "#"}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[13px] font-medium text-ink hover:border-sage"
                    >
                      {l.label || "Enlace"} <ExternalLink className="h-3.5 w-3.5 text-stone" aria-hidden />
                    </a>
                  ))}
                  {canEdit && (
                    <PersonEditButton person={person} familyId={ctx.family.id} userId={ctx.user.id} />
                  )}
                  {(ctx.role === "admin" || isSelf || person.user_id === null) && (
                    <PersonRelationsButton
                      person={person}
                      people={ctx.people}
                      relationships={ctx.relationships}
                      userId={ctx.user.id}
                      canEdit={ctx.role === "admin" || isSelf || person.user_id === null}
                    />
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Datos */}
          {(person.birth_date || person.death_date) && (
            <section className="rounded-[2rem] border border-line bg-white p-6">
              <h2 className="font-serif text-[1.5rem] text-ink">Su historia</h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                {person.birth_date && (
                  <div className="flex items-start gap-3">
                    <Cake className="mt-0.5 h-4 w-4 text-forest" aria-hidden />
                    <div>
                      <dt className="text-[11.5px] uppercase tracking-[0.14em] text-stone">Nacimiento</dt>
                      <dd className="mt-0.5 text-[14.5px] text-ink">{formatLongDate(person.birth_date)}</dd>
                    </div>
                  </div>
                )}
                {person.death_date && (
                  <div className="flex items-start gap-3">
                    <Cake className="mt-0.5 h-4 w-4 text-forest" aria-hidden />
                    <div>
                      <dt className="text-[11.5px] uppercase tracking-[0.14em] text-stone">Fallecimiento</dt>
                      <dd className="mt-0.5 text-[14.5px] text-ink">{formatLongDate(person.death_date)}</dd>
                    </div>
                  </div>
                )}
              </dl>
            </section>
          )}

          {recordings.length > 0 && (
            <section>
              <h2 className="mb-4 font-serif text-[1.5rem] text-ink">Su voz</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {recordings.map((r) => (
                  <Link
                    key={r.id}
                    href={`/app/voz/${r.id}`}
                    className="flex items-center gap-3.5 rounded-[1.5rem] border border-line bg-white p-4 transition-colors hover:border-sage"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest text-cream">
                      <Mic className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium text-ink">{r.title}</span>
                      <span className="block truncate text-[12px] text-stone">
                        {r.chapter ?? "Sin capítulo"} · {formatDuration(r.duration_seconds)}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {albumItems.length > 0 && (
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-serif text-[1.5rem] text-ink">Sus fotografías</h2>
                <Link href="/app/album" className="text-[13px] font-medium text-forest hover:underline">Ver álbum</Link>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {albumItems.map((a) => {
                  const mediaUrl = resolveMediaUrl(a.illustration_key, a.storage_path ? signed[a.storage_path] : null);
                  return mediaUrl ? (
                    <Link key={a.id} href="/app/album" className="group relative aspect-square overflow-hidden rounded-2xl bg-sand">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={mediaUrl} alt={a.title ?? ""} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                    </Link>
                  ) : null;
                })}
              </div>
            </section>
          )}
        </div>

        {/* Lateral: familia */}
        <aside className="space-y-6">
          <section className="rounded-[2rem] border border-line bg-white p-6">
            <h2 className="font-serif text-[1.5rem] text-ink">Su familia</h2>
            {relationGroups.length === 0 && (
              <p className="mt-2 text-[13.5px] text-stone">
                Todavía no hay relaciones registradas. Puedes añadirlas desde el árbol.
              </p>
            )}
            <div className="mt-4 space-y-5">
              {relationGroups.map((group) => (
                <div key={group.title}>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-stone">{group.title}</p>
                  <ul className="mt-2 space-y-2">
                    {group.list.map((rel) => (
                      <li key={rel!.id}>
                        <Link
                          href={`/app/arbol/${rel!.id}`}
                          className="flex items-center gap-3 rounded-2xl px-2 py-1.5 transition-colors hover:bg-cream"
                        >
                          <Avatar name={rel!.first_name} src={rel!.avatar_url} size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2 truncate text-[13.5px] font-medium text-ink">
                              <span className="truncate">{rel!.first_name} {rel!.last_name ?? ""}</span>
                              {group.roles?.[rel!.id] && (
                                <span className="shrink-0 rounded-full bg-sand px-2 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink/70">
                                  {parentRoleTag(group.roles[rel!.id])}
                                </span>
                              )}
                            </span>
                            <span className="block truncate text-[11.5px] text-stone">
                              {kinshipLabel(ctx.me?.id, rel!.id, ctx.people, ctx.relationships)}
                            </span>
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-stone" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <Link
              href="/app/arbol"
              className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-forest hover:underline"
            >
              Ver en el árbol <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </section>

          <section className="rounded-[2rem] bg-sage-mist p-6">
            <p className="font-serif text-[1.15rem] italic leading-snug text-forest-ink">
              «Cada persona decide cuánto de su historia quiere compartir.»
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-forest/80">
              Esta ficha muestra únicamente lo que {isSelf ? "has decidido compartir" : "ha decidido compartir"}.
              {isSelf && (
                <>
                  {" "}Puedes cambiarlo en{" "}
                  <Link href="/app/privacidad" className="font-medium underline underline-offset-2">Privacidad</Link>.
                </>
              )}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
