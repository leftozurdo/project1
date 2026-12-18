import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  Cake,
  CalendarHeart,
  HeartHandshake,
  Mic,
  Plus,
  Sparkles,
  TreePine,
  UserPlus,
  Users,
} from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { getFamilyContext } from "@/lib/data";
import { resolveMediaUrl } from "@/lib/illustrations";
import { loadPosts } from "@/lib/social";
import { layoutTree } from "@/lib/genealogy";
import { upcomingBirthdays, birthdayLabel, calcAge, cn, displayName, formatDayMonth, relativeTime } from "@/lib/utils";
import { Avatar } from "@/components/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import type { Person, Recording } from "@/lib/types";

export const metadata = { title: "Inicio" };

export default async function HomePage() {
  const { ctx, supabase } = await getFamilyContext();
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 6 ? "Buenas noches" : hour < 13 ? "Buenos días" : hour < 20 ? "Buenas tardes" : "Buenas noches";
  const firstName = ctx.me?.first_name && ctx.me.participation !== "none" ? ctx.me.first_name : ctx.members.find((m) => m.user_id === ctx.user.id)?.profile?.display_name?.split(" ")[0] ?? "";

  const [posts, recordingsRes, recordingsCountRes, albumCountRes, albumRes] = await Promise.all([
    loadPosts(supabase, ctx, { limit: 3 }),
    supabase
      .from("recordings")
      .select("id, title, chapter, duration_seconds, owner_person, created_at")
      .eq("family_id", ctx.family.id)
      .order("created_at", { ascending: false })
      .limit(3),
    supabase.from("recordings").select("id", { count: "exact", head: true }).eq("family_id", ctx.family.id),
    supabase.from("album_items").select("id", { count: "exact", head: true }).eq("family_id", ctx.family.id),
    supabase
      .from("album_items")
      .select("id, title, kind, occurred_on, storage_path, illustration_key")
      .eq("family_id", ctx.family.id)
      .eq("kind", "image")
      .order("created_at", { ascending: false })
      .limit(4),
  ]);

  const recordings = (recordingsRes.data ?? []) as Pick<Recording, "id" | "title" | "chapter" | "duration_seconds" | "owner_person" | "created_at">[];
  const recordingCount = recordingsCountRes.count ?? 0;
  const albumCount = albumCountRes.count ?? 0;

  const layout = layoutTree(ctx.people, ctx.relationships);
  const birthdays = upcomingBirthdays(ctx.people, 60);
  const nextBirthday = birthdays[0];
  const peopleById = new Map(ctx.people.map((p) => [p.id, p]));
  const { data: albumPaths } = await supabase.storage
    .from("raices")
    .createSignedUrls(
      ((albumRes.data ?? []) as { storage_path: string | null }[]).map((a) => a.storage_path).filter((p): p is string => !!p),
      3600,
    );
  const albumThumbs = ((albumRes.data ?? []) as { id: string; title: string; storage_path: string | null; illustration_key?: string | null }[])
    .map((a) => ({
      ...a,
      url: resolveMediaUrl(a.illustration_key, albumPaths?.find((s) => s.path === a.storage_path)?.signedUrl ?? null),
    }))
    .filter((a) => a.url);

  const isNewFamily = ctx.people.length <= 2 && posts.length === 0 && recordingCount === 0 && albumCount === 0;

  const upcoming = birthdays.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Saludo */}
      <header className="flex flex-wrap items-end justify-between gap-4 pr-12 lg:pr-14">
        <div>
          <p className="kicker">{format(now, "EEEE, d 'de' MMMM", { locale: es })}</p>
          <h1 className="mt-2 font-serif text-[2.2rem] leading-[1.05] text-ink sm:text-[2.7rem]">
            {greeting}{firstName ? `, ${firstName}` : ""}.
          </h1>
          <p className="mt-2 text-[15px] text-stone">Esto es lo que está pasando en tu familia.</p>
        </div>
        <Link href="/app/muro" className={buttonVariants({ size: "sm" })}>
          <Plus className="h-4 w-4" aria-hidden /> Compartir algo
        </Link>
      </header>

      {/* Aviso si no hay ficha propia */}
      {!ctx.me && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] border border-sage bg-sage-mist/70 px-5 py-4 sm:px-6">
          <p className="max-w-xl text-[14px] leading-relaxed text-forest-ink">
            <strong className="font-medium">Aún no tienes ficha en el árbol.</strong> Créala o reclama la que
            alguien de tu familia ya haya podido añadir con tu nombre.
          </p>
          <Link href="/app/perfil" className={buttonVariants({ variant: "secondary", size: "sm" })}>
            Crear mi ficha <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      )}

      {/* Panel principal */}
      <section className="relative overflow-hidden rounded-[2rem] border border-line bg-white p-6 shadow-soft sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-sage-light/70" aria-hidden />
        <div className="relative grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div>
            <p className="kicker">Vuestra familia</p>
            <h2 className="mt-2 max-w-lg font-serif text-[2rem] leading-[1.08] text-ink sm:text-[2.3rem]">
              {ctx.family.name}
            </h2>
            <p className="mt-3 max-w-md font-serif text-[1.1rem] italic text-forest">
              «Cada familia tiene una historia. Esta es la vuestra.»
            </p>

            <dl className="mt-7 flex flex-wrap gap-x-8 gap-y-4">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.16em] text-stone">Personas</dt>
                <dd className="mt-1 font-serif text-[1.7rem] leading-none text-ink">{ctx.people.length}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.16em] text-stone">Generaciones</dt>
                <dd className="mt-1 font-serif text-[1.7rem] leading-none text-ink">{layout.generations}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.16em] text-stone">Voces</dt>
                <dd className="mt-1 font-serif text-[1.7rem] leading-none text-ink">{recordingCount}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.16em] text-stone">Recuerdos</dt>
                <dd className="mt-1 font-serif text-[1.7rem] leading-none text-ink">{albumCount}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-[1.5rem] bg-cream p-5">
            {nextBirthday ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-forest">
                    <Cake className="h-4 w-4" aria-hidden /> Próximo cumpleaños
                  </p>
                  <Badge variant="sage">{birthdayLabel(nextBirthday.daysUntil)}</Badge>
                </div>
                <div className="mt-4 flex items-center gap-4">
                  <Avatar
                    name={displayName(nextBirthday.person as Person)}
                    src={(nextBirthday.person as Person).avatar_url}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-serif text-[1.35rem] leading-tight text-ink">
                      {displayName(nextBirthday.person as Person)}
                    </p>
                    <p className="mt-0.5 text-[13px] text-stone">
                      {formatDayMonth(nextBirthday.date)}
                      {nextBirthday.turning && nextBirthday.turning > 0 ? ` · cumple ${nextBirthday.turning}` : ""}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/app/muro?felicitar=${(nextBirthday.person as Person).id}`}
                  className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "mt-4 w-full")}
                >
                  <CalendarHeart className="h-4 w-4" aria-hidden /> Felicitar
                </Link>
              </>
            ) : (
              <>
                <p className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-forest">
                  <Sparkles className="h-4 w-4" aria-hidden /> Un detalle bonito
                </p>
                <p className="mt-3 font-serif text-[1.2rem] leading-snug text-ink">
                  Añade las fechas de nacimiento de tu familia para no olvidar ningún cumpleaños.
                </p>
                <Link href="/app/arbol" className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "mt-4 w-full")}>
                  Ir al árbol <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {isNewFamily ? (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-[2rem] border border-line bg-white p-6 sm:p-8">
            <p className="kicker">Primeros pasos</p>
            <h2 className="mt-2 font-serif text-[1.8rem] leading-tight text-ink">
              Vuestro espacio está listo. Ahora, lo bonito.
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-stone">
              No hace falta hacerlo todo hoy. Estos son algunos caminos para empezar, elige el que te
              apetezca.
            </p>
            <ol className="mt-6 space-y-3">
              {[
                { href: "/app/familia", icon: UserPlus, title: "Invita a tu familia", text: "Comparte el código de invitación por WhatsApp o correo." },
                { href: "/app/arbol", icon: TreePine, title: "Empieza tu árbol", text: "Añade a tus padres, abuelos o hijos. Con o sin cuenta." },
                { href: "/app/muro", icon: HeartHandshake, title: "Comparte un primer recuerdo", text: "Una foto antigua o unas líneas en el muro." },
                { href: "/app/voz", icon: Mic, title: "Graba tu voz", text: "Cuenta cómo eras de niño/a. Tus nietos te lo agradecerán." },
              ].map((step, i) => (
                <li key={step.href}>
                  <Link
                    href={step.href}
                    className="group flex items-center gap-4 rounded-2xl border border-line px-4 py-3.5 transition-colors hover:border-sage hover:bg-cream"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage-mist text-forest">
                      <step.icon className="h-4.5 w-4.5" strokeWidth={1.6} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] font-medium text-ink">{i + 1}. {step.title}</span>
                      <span className="block text-[13px] text-stone">{step.text}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-stone transition-transform group-hover:translate-x-0.5 group-hover:text-forest" aria-hidden />
                  </Link>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col justify-between rounded-[2rem] bg-sage-mist p-6 sm:p-8">
            <div>
              <p className="kicker">Recordatorio</p>
              <p className="mt-3 font-serif text-[1.5rem] italic leading-snug text-forest-ink">
                «Nadie está obligado a nada. Cada persona elige cómo quiere formar parte.»
              </p>
            </div>
            <p className="mt-6 text-[13.5px] leading-relaxed text-forest/80">
              Quien no quiera tener cuenta puede aparecer en el árbol solo con su nombre y parentesco.
              Y si algún día cambia de opinión, podrá reclamar su ficha.
            </p>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.45fr_1fr]">
          <div className="min-w-0 space-y-8">
            {upcoming.length > 0 && (
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-serif text-[1.5rem] text-ink">Cumpleaños cerca</h2>
                  <span className="text-[12.5px] text-stone">Próximos 60 días</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {upcoming.map((b) => {
                    const p = b.person as Person;
                    return (
                      <Link
                        key={p.id}
                        href={`/app/muro?felicitar=${p.id}`}
                        className="group rounded-[1.5rem] border border-line bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-sage"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar name={displayName(p)} src={p.avatar_url} size="md" />
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-medium text-ink">{displayName(p)}</p>
                            <p className="text-[12px] text-stone">
                              {formatDayMonth(b.date)}{b.turning && b.turning > 0 ? ` · ${b.turning} años` : ""}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <Badge variant={b.daysUntil === 0 ? "forest" : "sage"}>{birthdayLabel(b.daysUntil)}</Badge>
                          <span className="text-[12px] font-medium text-forest opacity-0 transition-opacity group-hover:opacity-100">
                            Felicitar
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-serif text-[1.5rem] text-ink">Lo último en el muro</h2>
                <Link href="/app/muro" className="inline-flex items-center gap-1 text-[13px] font-medium text-forest hover:underline">
                  Ver todo <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>

              {posts.length === 0 ? (
                <div className="flex flex-col items-center rounded-[1.75rem] border border-dashed border-sand-deep bg-white/70 px-6 py-10 text-center">
                  <HeartHandshake className="h-7 w-7 text-sage" aria-hidden />
                  <p className="mt-3 font-serif text-[1.3rem] text-ink">Todavía no hay publicaciones</p>
                  <p className="mt-1 max-w-sm text-[13.5px] text-stone">
                    Comparte una foto, un recuerdo o unas palabras. Alguien de tu familia estará encantado de leerlo.
                  </p>
                  <Link href="/app/muro" className={cn(buttonVariants({ size: "sm" }), "mt-4")}>
                    Escribir la primera
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3">
                  {posts.map((post) => (
                    <li key={post.id}>
                      <Link
                        href={`/app/muro#post-${post.id}`}
                        className="block rounded-[1.5rem] border border-line bg-white p-4 transition-colors hover:border-sage sm:p-5"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar name={post.author_name ?? "Familiar"} src={post.author_avatar_url} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-medium text-ink">{post.author_name}</p>
                            <p className="text-[11.5px] text-stone">{relativeTime(post.created_at)}</p>
                          </div>
                          {post.audience !== "family" && (
                            <Badge variant="outline">{post.audience === "only_me" ? "Solo tú" : "Seleccionada"}</Badge>
                          )}
                        </div>
                        {post.body && (
                          <p className="mt-3 line-clamp-3 text-[14.5px] leading-relaxed text-ink/85">{post.body}</p>
                        )}
                        {post.media && post.media.length > 0 && post.media[0].url && (
                          <div className="mt-3 flex items-center gap-3">
                            <div className="relative h-16 w-20 overflow-hidden rounded-xl bg-sand">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={post.media[0].url} alt="" className="h-full w-full object-cover" loading="lazy" />
                            </div>
                            <span className="text-[12.5px] text-stone">
                              {post.media.length === 1 ? "1 fotografía" : `${post.media.length} archivos`}
                              {post.reactions && post.reactions.length > 0 ? ` · ${post.reactions.length} reacciones` : ""}
                            </span>
                          </div>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="min-w-0 space-y-8">
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-serif text-[1.5rem] text-ink">Voces recientes</h2>
                <Link href="/app/voz" className="inline-flex items-center gap-1 text-[13px] font-medium text-forest hover:underline">
                  Ir a voces <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
              {recordings.length === 0 ? (
                <div className="rounded-[1.5rem] border border-dashed border-sand-deep bg-white/70 p-5">
                  <Mic className="h-5 w-5 text-sage" aria-hidden />
                  <p className="mt-2 text-[14px] leading-relaxed text-stone">
                    Aún no hay historias grabadas. Tu voz es el recuerdo más difícil de recuperar.
                  </p>
                  <Link href="/app/voz" className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-forest hover:underline">
                    Grabar la primera <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {recordings.map((r) => {
                    const owner = r.owner_person ? peopleById.get(r.owner_person) : undefined;
                    return (
                      <li key={r.id}>
                        <Link
                          href={`/app/voz/${r.id}`}
                          className="flex items-center gap-3.5 rounded-[1.4rem] border border-line bg-white p-3.5 transition-colors hover:border-sage"
                        >
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest text-cream">
                            <Mic className="h-4 w-4" aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px] font-medium text-ink">{r.title}</span>
                            <span className="block truncate text-[12px] text-stone">
                              {owner ? displayName(owner) : "Familiar"} · {r.chapter ?? "Sin capítulo"}
                            </span>
                          </span>
                          <ArrowRight className="h-4 w-4 shrink-0 text-stone" aria-hidden />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {albumThumbs.length > 0 && (
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-serif text-[1.5rem] text-ink">Del álbum</h2>
                  <Link href="/app/album" className="inline-flex items-center gap-1 text-[13px] font-medium text-forest hover:underline">
                    Ver álbum <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {albumThumbs.slice(0, 4).map((a) => (
                    <Link key={a.id} href="/app/album" className="group relative aspect-square overflow-hidden rounded-2xl bg-sand">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={a.url!} alt={a.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h2 className="mb-4 font-serif text-[1.5rem] text-ink">Atajos</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <Link href="/app/arbol" className="flex items-center gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3 text-[13px] font-medium text-ink transition-colors hover:border-sage">
                  <TreePine className="h-4 w-4 text-forest" aria-hidden /> Árbol
                </Link>
                <Link href="/app/voz" className="flex items-center gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3 text-[13px] font-medium text-ink transition-colors hover:border-sage">
                  <Mic className="h-4 w-4 text-forest" aria-hidden /> Grabar
                </Link>
                <Link href="/app/album" className="flex items-center gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3 text-[13px] font-medium text-ink transition-colors hover:border-sage">
                  <BookOpenText className="h-4 w-4 text-forest" aria-hidden /> Álbum
                </Link>
                <Link href="/app/familia" className="flex items-center gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3 text-[13px] font-medium text-ink transition-colors hover:border-sage">
                  <Users className="h-4 w-4 text-forest" aria-hidden /> Familia
                </Link>
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
