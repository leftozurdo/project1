"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Lock, Send, Users, Video, X, UserCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { AudiencePicker } from "@/components/pickers";
import { PostCard } from "./post-card";
import { kindForMime, uploadFamilyFile } from "@/lib/storage";
import { MAX_UPLOAD_BYTES, POST_KINDS } from "@/lib/constants";
import type { Person, Post } from "@/lib/types";
import { cn } from "@/lib/utils";

type DraftFile = { file: File; url: string; kind: "image" | "video" };

export function WallFeed({
  familyId,
  currentUserId,
  currentMe,
  people,
  initialPosts,
  felicitarPerson,
  defaultAudience = "family",
}: {
  familyId: string;
  currentUserId: string;
  currentMe: { id: string | null; name: string; avatarUrl: string | null };
  people: Person[];
  initialPosts: Post[];
  felicitarPerson?: Person | null;
  defaultAudience?: Post["audience"];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [posts, setPosts] = useState(initialPosts);
  const [body, setBody] = useState(
    felicitarPerson ? `¡Feliz cumpleaños, ${felicitarPerson.first_name}! Que tengas un día precioso. Un abrazo muy grande 🎂❤️` : "",
  );
  const [kind, setKind] = useState<Post["kind"]>(felicitarPerson ? "birthday" : "post");
  const [audience, setAudience] = useState<Post["audience"]>(defaultAudience);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [relatedPerson, setRelatedPerson] = useState<string>(felicitarPerson?.id ?? "");
  const [files, setFiles] = useState<DraftFile[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);

  useEffect(() => setPosts(initialPosts), [initialPosts]);

  useEffect(() => {
    return () => {
      files.forEach((f) => URL.revokeObjectURL(f.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nuevas publicaciones en tiempo real
  useEffect(() => {
    const channel = supabase
      .channel(`wall-${familyId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts", filter: `family_id=eq.${familyId}` },
        () => router.refresh(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, familyId, router]);

  useEffect(() => {
    if (felicitarPerson) composerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [felicitarPerson]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list);
    setError(null);
    const next: DraftFile[] = [...files];
    for (const file of incoming) {
      if (file.size > MAX_UPLOAD_BYTES) {
        setError(`«${file.name}» supera los 100 MB permitidos.`);
        continue;
      }
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
        setError("Solo puedes compartir fotografías o vídeos.");
        continue;
      }
      if (file.type.startsWith("video/") && next.some((f) => f.kind === "video")) {
        setError("Puedes compartir un vídeo por publicación.");
        continue;
      }
      if (next.length >= 4) {
        setError("Puedes adjuntar hasta 4 archivos por publicación.");
        break;
      }
      next.push({ file, url: URL.createObjectURL(file), kind: file.type.startsWith("video/") ? "video" : "image" });
    }
    setFiles(next);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeFile(index: number) {
    setFiles((fs) => {
      URL.revokeObjectURL(fs[index].url);
      return fs.filter((_, i) => i !== index);
    });
  }

  function reset() {
    setBody("");
    setKind("post");
    setAudience(defaultAudience);
    setSelectedIds([]);
    setRelatedPerson("");
    setAudienceOpen(false);
    files.forEach((f) => URL.revokeObjectURL(f.url));
    setFiles([]);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!body.trim() && files.length === 0) {
      setError("Escribe algo o añade una fotografía.");
      return;
    }
    if (audience === "selected" && selectedIds.length === 0) {
      setError("Elige al menos a una persona para una publicación seleccionada.");
      return;
    }
    if (kind === "birthday" && !relatedPerson) {
      setError("¿A quién quieres felicitar? Elige a la persona.");
      return;
    }
    setSubmitting(true);
    try {
      const uploaded: { path: string; kind: "image" | "video"; mime: string; size: number }[] = [];
      for (const f of files) {
        const path = await uploadFamilyFile(supabase, familyId, "wall", f.file, f.file.name);
        uploaded.push({ path, kind: f.kind, mime: f.file.type, size: f.file.size });
      }
      const { data: post, error: postError } = await supabase
        .from("posts")
        .insert({
          family_id: familyId,
          author_user: currentUserId,
          author_person: currentMe.id,
          kind,
          body: body.trim(),
          audience,
          related_person: kind === "birthday" ? relatedPerson : null,
        })
        .select("id")
        .single();
      if (postError || !post) throw new Error(postError?.message ?? "No se pudo publicar");

      if (uploaded.length > 0) {
        const { error: mediaError } = await supabase.from("post_media").insert(
          uploaded.map((u, i) => ({
            post_id: post.id,
            family_id: familyId,
            storage_path: u.path,
            kind: u.kind,
            mime: u.mime,
            size_bytes: u.size,
            sort: i,
          })),
        );
        if (mediaError) throw new Error(mediaError.message);
      }
      if (audience === "selected" && selectedIds.length > 0) {
        await supabase.from("audience_members").insert(
          selectedIds.map((pid) => ({ family_id: familyId, resource_type: "post", resource_id: post.id, person_id: pid })),
        );
      }
      reset();
      toast.success(kind === "birthday" ? "¡Felicidades enviadas!" : "Publicado en Nuestro Muro");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo publicar. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  const audienceLabel = audience === "family" ? "Mi familia" : audience === "selected" ? `Personas concretas (${selectedIds.length})` : "Solo yo";
  const AudienceIcon = audience === "family" ? Users : audience === "selected" ? UserCheck : Lock;

  return (
    <div className="space-y-6">
      {/* Compositor */}
      <div ref={composerRef}>
        <form onSubmit={handleSubmit} className="rounded-[1.75rem] border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-start gap-3.5">
            <Avatar name={currentMe.name} src={currentMe.avatarUrl} size="md" className="mt-0.5 hidden sm:inline-grid" />
            <div className="min-w-0 flex-1 space-y-3.5">
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={body.length > 90 ? 4 : 2}
                maxLength={5000}
                placeholder={`Comparte algo con tu familia, ${currentMe.name.split(" ")[0]}…`}
                aria-label="Escribe una publicación"
                className="w-full resize-none rounded-2xl border border-line bg-cream/50 px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-stone/55 focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
              />

              {/* Tipo */}
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Tipo de publicación">
                {POST_KINDS.map((k) => (
                  <button
                    key={k.value}
                    type="button"
                    onClick={() => setKind(k.value)}
                    aria-pressed={kind === k.value}
                    className={cn(
                      "h-8 rounded-full border px-3 text-[12.5px] font-medium transition-colors",
                      kind === k.value ? "border-forest bg-forest text-cream" : "border-line bg-white text-ink/70 hover:border-sage",
                    )}
                  >
                    {k.label}
                  </button>
                ))}
              </div>

              {kind === "birthday" && (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#f9f0ea] px-3.5 py-2.5">
                  <label htmlFor="birthday-person" className="text-[12.5px] font-medium text-[#8a543c]">
                    ¿A quién felicitas?
                  </label>
                  <select
                    id="birthday-person"
                    value={relatedPerson}
                    onChange={(e) => setRelatedPerson(e.target.value)}
                    className="h-9 rounded-full border border-[#ecd9cd] bg-white px-3 text-[13px] text-ink focus:border-sage focus:outline-none"
                  >
                    <option value="">Elige a la persona…</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>{p.first_name} {p.last_name ?? ""}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Adjuntos */}
              {files.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {files.map((f, i) => (
                    <div key={f.url} className="relative aspect-square overflow-hidden rounded-2xl bg-sand">
                      {f.kind === "video" ? (
                        <video src={f.url} muted playsInline className="h-full w-full object-cover" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={f.url} alt="" className="h-full w-full object-cover" />
                      )}
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-ink/70 text-white transition-colors hover:bg-ink"
                        aria-label="Quitar archivo"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {audienceOpen && (
                <div className="rounded-2xl border border-line bg-cream/60 p-3.5">
                  <AudiencePicker
                    value={audience}
                    onChange={setAudience}
                    people={people}
                    selectedIds={selectedIds}
                    onSelectedChange={setSelectedIds}
                    hint="Las personas con «No participar» no aparecen aquí. Las publicaciones «Solo yo» son un diario privado."
                  />
                </div>
              )}

              {error && <p role="alert" className="text-[13px] text-[#8c463c]">{error}</p>}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/80 pt-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    className="sr-only"
                    id="wall-files"
                    onChange={(e) => addFiles(e.target.files)}
                  />
                  <label
                    htmlFor="wall-files"
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-ink/70 transition-colors hover:bg-sand/60 hover:text-ink"
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden /> Foto
                  </label>
                  <label
                    htmlFor="wall-files"
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-ink/70 transition-colors hover:bg-sand/60 hover:text-ink"
                  >
                    <Video className="h-4 w-4" aria-hidden /> Vídeo
                  </label>
                  <button
                    type="button"
                    onClick={() => setAudienceOpen((v) => !v)}
                    aria-expanded={audienceOpen}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-sage-mist px-3.5 text-[12.5px] font-medium text-forest transition-colors hover:bg-sage-light"
                  >
                    <AudienceIcon className="h-3.5 w-3.5" aria-hidden /> {audienceLabel}
                  </button>
                </div>
                <Button type="submit" size="sm" loading={submitting} disabled={!body.trim() && files.length === 0}>
                  {!submitting && <Send className="h-3.5 w-3.5" aria-hidden />}
                  {kind === "birthday" ? "Felicitar" : "Publicar"}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Publicaciones */}
      {posts.length === 0 ? (
        <div className="flex flex-col items-center rounded-[1.75rem] border border-dashed border-sand-deep bg-white/60 px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-sage-mist text-forest">
            <Sparkles className="h-6 w-6" aria-hidden />
          </span>
          <h2 className="mt-4 font-serif text-[1.6rem] text-ink">Nuestro Muro está esperando vuestro primer recuerdo</h2>
          <p className="mt-2 max-w-md text-[14px] leading-relaxed text-stone">
            Una foto antigua, una felicitación, unas líneas contando algo del día. Lo pequeño también es memoria.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={currentUserId}
              currentMe={currentMe}
              onChanged={() => router.refresh()}
              onDeleted={(id) => setPosts((ps) => ps.filter((p) => p.id !== id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
