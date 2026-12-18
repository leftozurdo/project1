import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Family, FamilyContext, FamilyMember, Person, Profile, Relationship } from "@/lib/types";
import { resolveAvatarUrl } from "@/lib/avatars";

export type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  return { supabase, user };
}

/** Firma en lote rutas privadas de Storage (1 hora de validez). */
export async function signPaths(
  supabase: SupabaseServer,
  paths: (string | null | undefined)[],
  expiresIn = 3600,
): Promise<Record<string, string>> {
  const unique = Array.from(new Set(paths.filter((p): p is string => !!p)));
  if (unique.length === 0) return {};
  const { data } = await supabase.storage.from("raices").createSignedUrls(unique, expiresIn);
  const map: Record<string, string> = {};
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
  }
  return map;
}

/** Contexto de la familia activa (la primera a la que pertenece el usuario). */
export async function getFamilyContext(): Promise<{ ctx: FamilyContext; supabase: SupabaseServer }> {
  const { supabase, user } = await requireUser();

  const { data: memberships } = await supabase
    .from("family_members")
    .select("family_id, role, joined_at, families(*)")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true })
    .limit(1);

  if (!memberships || memberships.length === 0) redirect("/bienvenida");

  const membership = memberships[0] as unknown as FamilyMember & { families: Family };
  const family = membership.families;
  if (!family) redirect("/bienvenida");

  const [{ data: peopleData }, { data: relData }, { data: memberData }, { data: profilesData }] =
    await Promise.all([
      supabase.from("people_visible").select("*").eq("family_id", family.id),
      supabase.from("relationships").select("*").eq("family_id", family.id),
      supabase.from("family_members").select("*").eq("family_id", family.id),
      supabase.from("profiles").select("*"),
    ]);

  const peopleRaw = (peopleData ?? []) as Person[];
  const signed = await signPaths(
    supabase,
    peopleRaw.map((p) => p.avatar_path),
  );
  const people: Person[] = peopleRaw
    .map((p) => {
      const photoUrl = p.avatar_path ? signed[p.avatar_path] ?? null : null;
      const hidden = p.first_name === "Perfil reservado";
      const avatar_url = resolveAvatarUrl({
        id: p.id,
        avatarIllustration: p.avatar_illustration ?? null,
        avatarPhotoUrl: photoUrl,
        hidden,
      });
      return { ...p, social_links: p.social_links ?? [], avatar_url };
    })
    .sort((a, b) => a.first_name.localeCompare(b.first_name, "es"));

  const profileById = new Map<string, Profile>(((profilesData ?? []) as Profile[]).map((p) => [p.id, p]));
  const members = ((memberData ?? []) as FamilyMember[]).map((m) => ({
    ...m,
    profile: profileById.get(m.user_id),
  }));

  const me = people.find((p) => p.user_id === user.id) ?? null;

  return {
    supabase,
    ctx: {
      user: { id: user.id, email: user.email ?? null },
      family,
      role: membership.role as FamilyContext["role"],
      me,
      people,
      relationships: (relData ?? []) as Relationship[],
      members,
    },
  };
}

/** Datos mínimos para la sección de mensajes: miembros con cuenta y su ficha. */
export async function getMessagingContext() {
  const { supabase, ctx } = await getFamilyContext();
  const accountPeople = ctx.people.filter((p) => p.user_id);
  return { supabase, ctx, accountPeople };
}

/** Datos ligeros para el shell de la aplicación (navegación, campana, familia activa). */
export async function getShellData() {
  const { supabase, user } = await requireUser();

  const { data: membership } = await supabase
    .from("family_members")
    .select("family_id, role, families(id, name, invite_code)")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership) redirect("/bienvenida");

  const family = (membership as unknown as { families: { id: string; name: string; invite_code: string } }).families;
  const { data: meData } = await supabase
    .from("people_visible")
    .select("id, first_name, last_name, avatar_path, avatar_illustration, participation")
    .eq("family_id", family.id)
    .eq("user_id", user.id)
    .maybeSingle();

  const meRaw = meData as {
    id: string;
    first_name: string;
    last_name: string | null;
    avatar_path?: string | null;
    avatar_illustration?: string | null;
  } | null;
  const signed = await signPaths(supabase, [meRaw?.avatar_path]);
  const me = meRaw
    ? {
        id: meRaw.id,
        first_name: meRaw.first_name,
        last_name: meRaw.last_name,
        avatar_url: resolveAvatarUrl({
          id: meRaw.id,
          avatarIllustration: meRaw.avatar_illustration ?? null,
          avatarPhotoUrl: meRaw.avatar_path ? signed[meRaw.avatar_path] ?? null : null,
        }),
      }
    : null;

  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);

  return {
    supabase,
    userId: user.id,
    email: user.email ?? null,
    family,
    role: membership.role as "admin" | "member",
    me,
    unreadNotifications: count ?? 0,
  };
}
