import type { SupabaseServer } from "./data";
import { signPaths } from "./data";
import type { CommentItem, FamilyContext, Post, PostMedia, Reaction } from "./types";
import { resolveMediaUrl } from "./illustrations";

/** Carga publicaciones visibles con sus fotos/vídeos firmados, comentarios y reacciones. */
export async function loadPosts(
  supabase: SupabaseServer,
  ctx: FamilyContext,
  options: { limit?: number } = {},
): Promise<Post[]> {
  const limit = options.limit ?? 30;
  const { data: postsData } = await supabase
    .from("posts")
    .select("*")
    .eq("family_id", ctx.family.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  const posts = (postsData ?? []) as Post[];
  if (posts.length === 0) return [];

  const ids = posts.map((p) => p.id);
  const [{ data: mediaData }, { data: commentsData }, { data: reactionsData }, { data: audienceData }] =
    await Promise.all([
      supabase.from("post_media").select("*").in("post_id", ids).order("sort", { ascending: true }),
      supabase.from("comments").select("*").in("post_id", ids).order("created_at", { ascending: true }),
      supabase.from("reactions").select("*").in("post_id", ids),
      supabase.from("audience_members").select("*").eq("resource_type", "post").in("resource_id", ids),
    ]);

  const media = (mediaData ?? []) as PostMedia[];
  const signed = await signPaths(
    supabase,
    media.map((m) => m.storage_path),
    3600,
  );

  const peopleById = new Map(ctx.people.map((p) => [p.id, p]));
  const profileById = new Map(ctx.members.map((m) => [m.user_id, m.profile]));

  const authorInfo = (personId: string | null, userId: string | null) => {
    const person = personId ? peopleById.get(personId) : undefined;
    if (person && person.first_name && person.participation !== "none") {
      return { name: [person.first_name, person.last_name].filter(Boolean).join(" ") || "Familiar", avatar: person.avatar_url ?? null };
    }
    if (person && person.participation === "none") {
      return { name: "Perfil reservado", avatar: null };
    }
    const profile = userId ? profileById.get(userId) : undefined;
    return { name: profile?.display_name?.trim() || "Familiar", avatar: null };
  };

  const mediaByPost = new Map<string, PostMedia[]>();
  for (const m of media) {
    const item: PostMedia = {
      ...m,
      url: resolveMediaUrl(m.illustration_key, signed[m.storage_path] ?? null),
    };
    if (!mediaByPost.has(m.post_id)) mediaByPost.set(m.post_id, []);
    mediaByPost.get(m.post_id)!.push(item);
  }

  const commentsByPost = new Map<string, CommentItem[]>();
  for (const c of (commentsData ?? []) as CommentItem[]) {
    const info = authorInfo(c.author_person, c.author_user);
    const item: CommentItem = { ...c, author_name: info.name, author_avatar_url: info.avatar };
    if (!commentsByPost.has(c.post_id)) commentsByPost.set(c.post_id, []);
    commentsByPost.get(c.post_id)!.push(item);
  }

  const reactionsByPost = new Map<string, Reaction[]>();
  for (const r of (reactionsData ?? []) as Reaction[]) {
    if (!reactionsByPost.has(r.post_id)) reactionsByPost.set(r.post_id, []);
    reactionsByPost.get(r.post_id)!.push(r);
  }

  const audienceByPost = new Map<string, string[]>();
  for (const a of (audienceData ?? []) as { resource_id: string; person_id: string }[]) {
    if (!audienceByPost.has(a.resource_id)) audienceByPost.set(a.resource_id, []);
    audienceByPost.get(a.resource_id)!.push(a.person_id);
  }

  return posts.map((p) => {
    const info = authorInfo(p.author_person, p.author_user);
    return {
      ...p,
      author_name: info.name,
      author_avatar_url: info.avatar,
      media: mediaByPost.get(p.id) ?? [],
      comments: commentsByPost.get(p.id) ?? [],
      reactions: reactionsByPost.get(p.id) ?? [],
      selected_person_ids: audienceByPost.get(p.id) ?? [],
    };
  });
}
