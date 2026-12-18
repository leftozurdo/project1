"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Cake,
  Heart,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Send,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import { MediaLightbox } from "@/components/media-lightbox";
import { ConfirmDialog, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/primitives";
import { REACTIONS } from "@/lib/constants";
import type { CommentItem, Post, Reaction } from "@/lib/types";
import { cn, relativeTime } from "@/lib/utils";

function AudienceBadge({ audience }: { audience: Post["audience"] }) {
  if (audience === "family") return null;
  const map = {
    selected: { label: "Personas concretas", icon: UserCheck },
    only_me: { label: "Solo tú", icon: Lock },
  } as const;
  const item = map[audience];
  const Icon = item.icon;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2 py-0.5 text-[10.5px] font-medium text-ink/65">
      <Icon className="h-3 w-3" aria-hidden /> {item.label}
    </span>
  );
}

export function PostCard({
  post,
  currentUserId,
  currentMe,
  onChanged,
  onDeleted,
}: {
  post: Post;
  currentUserId: string;
  currentMe: { id: string | null; name: string; avatarUrl: string | null };
  onChanged?: () => void;
  onDeleted?: (id: string) => void;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [reactions, setReactions] = useState<Reaction[]>(post.reactions ?? []);
  const [comments, setComments] = useState<CommentItem[]>(post.comments ?? []);
  const [body, setBody] = useState(post.body);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; kind: "image" | "video" } | null>(null);
  const [reactionOpen, setReactionOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [sendingComment, setSendingComment] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);
  const commentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setReactions(post.reactions ?? []), [post.reactions]);
  useEffect(() => setComments(post.comments ?? []), [post.comments]);
  useEffect(() => setBody(post.body), [post.body]);

  const mine = post.author_user === currentUserId;
  const myReaction = reactions.find((r) => r.user_id === currentUserId);

  const grouped = useMemo(() => {
    const top = comments.filter((c) => !c.parent_id);
    const replies = (parentId: string) => comments.filter((c) => c.parent_id === parentId);
    return { top, replies };
  }, [comments]);

  const reactionSummary = useMemo(() => {
    const map = new Map<string, { count: number; names: string[] }>();
    for (const r of reactions) {
      const entry = map.get(r.emoji) ?? { count: 0, names: [] };
      entry.count += 1;
      map.set(r.emoji, entry);
    }
    return Array.from(map.entries()).map(([emoji, v]) => ({ emoji, ...v }));
  }, [reactions]);

  async function setReaction(emoji: string) {
    setReactionOpen(false);
    const prev = reactions;
    try {
      if (myReaction?.emoji === emoji) {
        setReactions((rs) => rs.filter((r) => r.user_id !== currentUserId));
        const { error } = await supabase.from("reactions").delete().eq("post_id", post.id).eq("user_id", currentUserId);
        if (error) throw error;
      } else {
        setReactions((rs) => [
          ...rs.filter((r) => r.user_id !== currentUserId),
          { post_id: post.id, user_id: currentUserId, emoji, created_at: new Date().toISOString() },
        ]);
        const { error } = await supabase.from("reactions").upsert({ post_id: post.id, user_id: currentUserId, emoji }, { onConflict: "post_id,user_id" });
        if (error) throw error;
      }
    } catch {
      setReactions(prev);
      toast.error("No se pudo guardar tu reacción");
    }
  }

  async function submitComment(e?: React.FormEvent, parent?: CommentItem | null) {
    e?.preventDefault();
    const text = commentText.trim();
    if (!text) return;
    setSendingComment(true);
    const { data, error } = await supabase
      .from("comments")
      .insert({
        post_id: post.id,
        family_id: post.family_id,
        author_user: currentUserId,
        author_person: currentMe.id,
        body: text,
        parent_id: (parent ?? null)?.id ?? null,
      })
      .select("*")
      .single();
    setSendingComment(false);
    if (error || !data) {
      toast.error("No se pudo enviar el comentario", { description: error?.message });
      return;
    }
    const newComment: CommentItem = {
      ...(data as CommentItem),
      author_name: currentMe.name,
      author_avatar_url: currentMe.avatarUrl,
    };
    setComments((cs) => [...cs, newComment]);
    setCommentText("");
    setReplyTo(null);
    onChanged?.();
  }

  async function deleteComment(id: string) {
    const prev = comments;
    setComments((cs) => cs.filter((c) => c.id !== id && c.parent_id !== id));
    const { error } = await supabase.from("comments").delete().eq("id", id);
    if (error) {
      setComments(prev);
      toast.error("No se pudo eliminar el comentario");
    } else {
      onChanged?.();
    }
  }

  async function deletePost() {
    setBusy(true);
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    setBusy(false);
    setConfirmDelete(false);
    if (error) {
      toast.error("No se pudo eliminar la publicación");
      return;
    }
    toast.success("Publicación eliminada");
    onDeleted?.(post.id);
    router.refresh();
  }

  const media = post.media ?? [];
  const visibleComments = showAllComments ? grouped.top : grouped.top.slice(-2);

  return (
    <article id={`post-${post.id}`} className="scroll-mt-24 rounded-[1.75rem] border border-line bg-white shadow-soft">
      {/* Cabecera */}
      <div className="flex items-start gap-3 px-5 pt-5 sm:px-6">
        <Link href={post.author_person ? `/app/arbol/${post.author_person}` : "/app/familia"} aria-label={post.author_name}>
          <Avatar name={post.author_name ?? "Familiar"} src={post.author_avatar_url} size="md" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px]">
            <span className="font-medium text-ink">{post.author_name}</span>
            {post.kind === "birthday" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#f7ece5] px-2 py-0.5 text-[10.5px] font-medium text-[#96593f]">
                <Cake className="h-3 w-3" aria-hidden /> Felicitación
              </span>
            )}
            {post.kind === "memory" && !post.kind.includes("birthday") && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sage-mist px-2 py-0.5 text-[10.5px] font-medium text-forest">
                Un recuerdo
              </span>
            )}
            <AudienceBadge audience={post.audience} />
          </p>
          <p className="mt-0.5 text-[12px] text-stone">{relativeTime(post.created_at)}</p>
        </div>

        {mine && (
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button type="button" className="grid h-8 w-8 place-items-center rounded-full text-stone transition-colors hover:bg-sand hover:text-ink" aria-label="Opciones de la publicación">
                <MoreHorizontal className="h-4 w-4" aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="min-w-[10rem]">
              <DropdownMenuItem className="text-[#8c463c]" onSelect={() => { setMenuOpen(false); setConfirmDelete(true); }}>
                <Trash2 className="h-4 w-4" aria-hidden /> Eliminar publicación
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Texto */}
      {body && (
        <p className="mt-3 whitespace-pre-line px-5 text-[15px] leading-relaxed text-ink/90 sm:px-6">{body}</p>
      )}

      {/* Multimedia */}
      {media.length > 0 && (
        <div className={cn("mt-4 grid gap-1.5 px-5 sm:px-6", media.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
          {media.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => m.url && setLightbox({ url: m.url, kind: m.kind })}
              className={cn(
                "group relative overflow-hidden rounded-2xl bg-sand focus-visible:outline-2 focus-visible:outline-forest",
                media.length === 1 ? "aspect-[4/3] max-h-[520px] w-full" : "aspect-square",
              )}
              aria-label={m.kind === "video" ? "Ver vídeo" : "Ver fotografía"}
            >
              {m.url ? (
                m.kind === "video" ? (
                  <>
                    <video src={m.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                    <span className="absolute inset-0 grid place-items-center bg-ink/20">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-white/90 text-forest">▶</span>
                    </span>
                  </>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.url} alt={post.body.slice(0, 80) || "Fotografía compartida"} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
                )
              ) : (
                <span className="grid h-full min-h-40 place-items-center text-[12px] text-stone">Sin vista previa</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Reacciones y comentarios */}
      <div className="mt-4 px-5 pb-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/80 pt-3.5">
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => setReactionOpen((v) => !v)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
                  myReaction ? "border-forest/30 bg-sage-mist text-forest" : "border-line bg-white text-ink/75 hover:border-sage",
                )}
                aria-expanded={reactionOpen}
              >
                <span aria-hidden>{myReaction ? myReaction.emoji : "🤍"}</span>
                {myReaction ? "Me gusta" : "Reaccionar"}
              </button>
              {reactionOpen && (
                <>
                  <button type="button" aria-label="Cerrar reacciones" className="fixed inset-0 z-30 cursor-default" onClick={() => setReactionOpen(false)} />
                  <div className="absolute bottom-11 left-0 z-40 flex flex-wrap gap-1 rounded-2xl border border-line bg-white p-2 shadow-lift">
                    {REACTIONS.map((r) => (
                      <button
                        key={r.emoji}
                        type="button"
                        onClick={() => setReaction(r.emoji)}
                        title={r.label}
                        aria-label={r.label}
                        className={cn(
                          "grid h-9 w-9 place-items-center rounded-full text-[18px] transition-transform hover:scale-110 hover:bg-sand",
                          myReaction?.emoji === r.emoji && "bg-sage-mist",
                        )}
                      >
                        {r.emoji}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {reactionSummary.map((r) => (
              <button
                key={r.emoji}
                type="button"
                onClick={() => setReaction(r.emoji)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors",
                  myReaction?.emoji === r.emoji ? "border-forest/30 bg-sage-mist text-forest" : "border-line bg-white text-ink/75 hover:border-sage",
                )}
                aria-label={`${r.count} ${r.count === 1 ? "reacción" : "reacciones"} ${r.emoji}`}
              >
                <span aria-hidden>{r.emoji}</span> {r.count}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => commentInputRef.current?.focus()}
            className="inline-flex items-center gap-1.5 text-[12.5px] text-stone transition-colors hover:text-ink"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            {comments.length === 0 ? "Comentar" : `${comments.length} ${comments.length === 1 ? "comentario" : "comentarios"}`}
          </button>
        </div>

        {comments.length > 0 && (
          <div className="mt-4 space-y-3">
            {grouped.top.length > 2 && !showAllComments && (
              <button type="button" onClick={() => setShowAllComments(true)} className="text-[12.5px] font-medium text-forest hover:underline">
                Ver los {grouped.top.length} comentarios
              </button>
            )}
            {visibleComments.map((c) => (
              <CommentBubble
                key={c.id}
                comment={c}
                replies={grouped.replies(c.id)}
                currentUserId={currentUserId}
                postAuthorId={post.author_user}
                onReply={(target) => {
                  setReplyTo(target);
                  commentInputRef.current?.focus();
                }}
                onDelete={deleteComment}
                onReplySubmit={undefined}
              />
            ))}
          </div>
        )}

        {/* Nuevo comentario */}
        <form onSubmit={(e) => submitComment(e, replyTo)} className="mt-4">
          {replyTo && (
            <p className="mb-1.5 flex items-center justify-between text-[12px] text-stone">
              <span>Respondiendo a <strong className="font-medium text-ink">{replyTo.author_name}</strong></span>
              <button type="button" onClick={() => setReplyTo(null)} className="text-forest hover:underline">Cancelar</button>
            </p>
          )}
          <div className="flex items-center gap-2.5">
            <Avatar name={currentMe.name} src={currentMe.avatarUrl} size="sm" />
            <input
              ref={commentInputRef}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={replyTo ? "Escribe una respuesta…" : "Escribe un comentario…"}
              maxLength={2000}
              aria-label="Escribe un comentario"
              className="h-10 min-w-0 flex-1 rounded-full border border-line bg-cream/60 px-4 text-[14px] text-ink placeholder:text-stone/60 focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
            />
            <button
              type="submit"
              disabled={!commentText.trim() || sendingComment}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-cream transition-colors hover:bg-forest-deep disabled:opacity-40"
              aria-label="Enviar comentario"
            >
              <Send className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="¿Eliminar esta publicación?"
        description="Se borrarán también sus fotos, comentarios y reacciones. Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        destructive
        loading={busy}
        onConfirm={deletePost}
      />

      <MediaLightbox
        open={!!lightbox}
        onOpenChange={(v) => !v && setLightbox(null)}
        url={lightbox?.url ?? null}
        kind={lightbox?.kind ?? "image"}
      />
    </article>
  );
}

function CommentBubble({
  comment,
  replies,
  currentUserId,
  postAuthorId,
  onReply,
  onDelete,
  onReplySubmit,
}: {
  comment: CommentItem;
  replies: CommentItem[];
  currentUserId: string;
  postAuthorId: string;
  onReply: (c: CommentItem) => void;
  onDelete: (id: string) => void;
  onReplySubmit?: () => void;
}) {
  const canDelete = (c: CommentItem) => c.author_user === currentUserId || postAuthorId === currentUserId;
  const renderOne = (c: CommentItem, isReply: boolean) => (
    <div key={c.id} className={cn("flex items-start gap-2.5", isReply && "ml-10 mt-2")}>
      <Avatar name={c.author_name ?? "Familiar"} src={c.author_avatar_url} size="xs" />
      <div className="min-w-0 flex-1 rounded-2xl bg-cream/80 px-3.5 py-2">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[12.5px] font-medium text-ink">{c.author_name}</span>
          <span className="text-[11px] text-stone/80">{relativeTime(c.created_at)}</span>
        </p>
        <p className="mt-0.5 whitespace-pre-line text-[13.5px] leading-relaxed text-ink/85">{c.body}</p>
        <div className="mt-1 flex items-center gap-3">
          {!isReply && (
            <button type="button" onClick={() => onReply(c)} className="text-[11.5px] font-medium text-forest hover:underline">
              Responder
            </button>
          )}
          {canDelete(c) && (
            <button type="button" onClick={() => onDelete(c.id)} className="inline-flex items-center gap-1 text-[11.5px] text-stone hover:text-[#8c463c]">
              <Trash2 className="h-3 w-3" aria-hidden /> Eliminar
            </button>
          )}
        </div>
      </div>
    </div>
  );
  return (
    <div>
      {renderOne(comment, false)}
      {replies.map((r) => renderOne(r, true))}
    </div>
  );
}
