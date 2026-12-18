"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ImagePlus,
  MessageCircleHeart,
  Plus,
  Search,
  Send,
  Smile,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, ConfirmDialog } from "@/components/ui/primitives";
import { MediaLightbox } from "@/components/media-lightbox";
import { uploadFamilyFile } from "@/lib/storage";
import { MAX_UPLOAD_BYTES, SUGGESTED_EMOJIS } from "@/lib/constants";
import type { Conversation, Message, Person } from "@/lib/types";
import { cn, formatShortDate, relativeTime } from "@/lib/utils";

type PersonLite = { id: string; first_name: string; last_name: string | null; avatar_url: string | null; allow_messages: boolean; user_id: string };

export function MessagesClient({
  conversations,
  activeId,
  initialMessages,
  currentUser,
  familyId,
  people,
  startWithUserId,
}: {
  conversations: Conversation[];
  activeId: string | null;
  initialMessages: Message[];
  currentUser: { id: string; name: string; avatarUrl: string | null };
  familyId: string;
  people: Person[];
  startWithUserId?: string | null;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [lightbox, setLightbox] = useState<{ url: string; kind: "image" | "video" } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Message | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const active = conversations.find((c) => c.id === activeId) ?? null;

  const accountPeople: PersonLite[] = useMemo(
    () =>
      people
        .filter((p) => p.user_id && p.user_id !== currentUser.id)
        .map((p) => ({
          id: p.id,
          first_name: p.first_name,
          last_name: p.last_name,
          avatar_url: p.avatar_url ?? null,
          allow_messages: p.allow_messages,
          user_id: p.user_id as string,
        })),
    [people, currentUser.id],
  );

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages, activeId]);

  // Marcar como leído
  useEffect(() => {
    if (!activeId) return;
    supabase.rpc("mark_conversation_read", { p_conversation: activeId }).then(() => router.refresh());
  }, [activeId, supabase, router]);

  // Realtime: nuevos mensajes de la conversación activa
  useEffect(() => {
    if (!activeId) return;
    const channel = supabase
      .channel(`messages-${activeId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${activeId}` },
        (payload: { new: Message }) => {
          const incoming = payload.new;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
          if (incoming.sender_id !== currentUser.id) {
            supabase.rpc("mark_conversation_read", { p_conversation: activeId }).then(() => undefined);
          }
          router.refresh();
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages", filter: `conversation_id=eq.${activeId}` },
        (payload: { old: { id: string } }) => setMessages((prev) => prev.filter((m) => m.id !== payload.old.id)),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [activeId, supabase, currentUser.id, router]);

  // Realtime: lista de conversaciones
  useEffect(() => {
    const channel = supabase
      .channel(`conversations-${familyId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `family_id=eq.${familyId}` }, () => router.refresh())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, familyId, router]);

  // Autoscroll
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, activeId]);

  // Abrir diálogo si venimos de "Enviar mensaje" en una ficha
  useEffect(() => {
    if (startWithUserId) setNewOpen(true);
  }, [startWithUserId]);

  const filteredPeople = accountPeople.filter((p) =>
    `${p.first_name} ${p.last_name ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  async function sendMessage(e?: React.FormEvent) {
    e?.preventDefault();
    if (!activeId) return;
    const body = text.trim();
    if (!body) return;
    setSending(true);
    const optimistic: Message = {
      id: `temp-${crypto.randomUUID()}`,
      conversation_id: activeId,
      family_id: familyId,
      sender_id: currentUser.id,
      body,
      attachment_path: null,
      attachment_kind: null,
      attachment_mime: null,
      attachment_name: null,
      created_at: new Date().toISOString(),
      sender_name: currentUser.name,
      sender_avatar_url: currentUser.avatarUrl,
      pending: true,
    };
    setMessages((prev) => [...prev, optimistic]);
    setText("");
    const { data, error } = await supabase
      .from("messages")
      .insert({ conversation_id: activeId, family_id: familyId, sender_id: currentUser.id, body })
      .select("*")
      .single();
    setSending(false);
    if (error || !data) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setText(body);
      toast.error("No se pudo enviar el mensaje", { description: error?.message ?? "Comprueba si esta persona acepta mensajes." });
      return;
    }
    setMessages((prev) => prev.map((m) => (m.id === optimistic.id ? { ...(data as Message), sender_name: currentUser.name, sender_avatar_url: currentUser.avatarUrl } : m)));
    router.refresh();
  }

  async function sendAttachment(file: File | null) {
    if (!file || !activeId) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("El archivo supera los 100 MB");
      return;
    }
    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    if (!isImage && !isVideo) {
      toast.error("Solo puedes enviar fotografías o vídeos");
      return;
    }
    setUploading(true);
    try {
      const path = await uploadFamilyFile(supabase, familyId, "chat", file, file.name);
      const { data, error } = await supabase
        .from("messages")
        .insert({
          conversation_id: activeId,
          family_id: familyId,
          sender_id: currentUser.id,
          body: text.trim(),
          attachment_path: path,
          attachment_kind: isVideo ? "video" : "image",
          attachment_mime: file.type,
          attachment_name: file.name,
        })
        .select("*")
        .single();
      if (error || !data) throw new Error(error?.message ?? "Error al enviar");
      const { data: signed } = await supabase.storage.from("raices").createSignedUrl(path, 3600);
      setMessages((prev) => [
        ...prev,
        { ...(data as Message), attachment_url: signed?.signedUrl ?? null, sender_name: currentUser.name, sender_avatar_url: currentUser.avatarUrl },
      ]);
      setText("");
      router.refresh();
    } catch (err) {
      toast.error("No se pudo enviar el archivo", { description: err instanceof Error ? err.message : undefined });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function deleteMessage(msg: Message) {
    setDeleteTarget(null);
    const prev = messages;
    setMessages((ms) => ms.filter((m) => m.id !== msg.id));
    const { error } = await supabase.from("messages").delete().eq("id", msg.id);
    if (error) {
      setMessages(prev);
      toast.error("No se pudo eliminar el mensaje");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      {/* Lista de conversaciones */}
      {(
        <aside className={cn("min-w-0", active && "hidden lg:block")}>
          <div className="rounded-[1.75rem] border border-line bg-white p-3">
            <div className="flex items-center gap-2 px-1 pb-2.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone" aria-hidden />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar conversación…"
                  aria-label="Buscar conversación"
                  className="h-9 w-full rounded-full border border-line bg-cream/60 pl-9 pr-3 text-[13px] text-ink placeholder:text-stone/60 focus:border-sage focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setNewOpen(true)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest text-cream transition-colors hover:bg-forest-deep"
                aria-label="Nueva conversación"
              >
                <Plus className="h-4 w-4" aria-hidden />
              </button>
            </div>

            {conversations.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-sage-mist text-forest">
                  <MessageCircleHeart className="h-5 w-5" aria-hidden />
                </span>
                <p className="mt-3 font-serif text-[1.15rem] text-ink">Aún no hay conversaciones</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-stone">
                  Escribe a un familiar o crea un grupo pequeño para organizar una sorpresa.
                </p>
                <Button size="sm" variant="secondary" className="mt-4" onClick={() => setNewOpen(true)}>
                  <Plus className="h-3.5 w-3.5" aria-hidden /> Nueva conversación
                </Button>
              </div>
            ) : (
              <ul className="space-y-0.5">
                {conversations.map((c) => {
                  const isActive = c.id === activeId;
                  const last = c.last_message;
                  return (
                    <li key={c.id}>
                      <Link
                        href={`/app/mensajes/${c.id}`}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl px-2.5 py-2.5 transition-colors",
                          isActive ? "bg-sage-mist" : "hover:bg-cream",
                        )}
                      >
                        {c.kind === "group" ? (
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sage-light font-serif text-[15px] text-forest-ink">
                            <Users className="h-5 w-5" aria-hidden />
                          </span>
                        ) : (
                          <Avatar name={c.display_title ?? "Familiar"} src={c.display_avatar_url} size="md" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13.5px] font-medium text-ink">{c.display_title}</span>
                            {last && <span className="shrink-0 text-[10.5px] text-stone/75">{relativeTime(last.created_at)}</span>}
                          </span>
                          <span className="mt-0.5 flex items-center justify-between gap-2">
                            <span className="truncate text-[12px] text-stone">
                              {last
                                ? `${last.sender_id === currentUser.id ? "Tú: " : ""}${last.body || (last.attachment_kind === "video" ? "🎬 Vídeo" : "📷 Foto")}`
                                : "Empieza la conversación"}
                            </span>
                            {(c.unread_count ?? 0) > 0 && (
                              <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-forest px-1.5 text-[10.5px] font-medium text-cream">
                                {c.unread_count}
                              </span>
                            )}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      )}

      {/* Conversación activa */}
      {active ? (
        <section className="flex min-h-[60dvh] flex-col overflow-hidden rounded-[1.75rem] border border-line bg-white lg:h-[calc(100dvh-12rem)] lg:min-h-[540px]">
          <header className="flex items-center gap-3 border-b border-line px-4 py-3.5 sm:px-5">
            <Link href="/app/mensajes" className="grid h-9 w-9 place-items-center rounded-full text-stone hover:bg-sand lg:hidden" aria-label="Volver a conversaciones">
              <ArrowLeft className="h-4 w-4" aria-hidden />
            </Link>
            {active.kind === "group" ? (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage-light text-forest-ink">
                <Users className="h-4.5 w-4.5" aria-hidden />
              </span>
            ) : (
              <Avatar name={active.display_title ?? "Familiar"} src={active.display_avatar_url} size="md" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-serif text-[1.2rem] leading-tight text-ink">{active.display_title}</p>
              <p className="truncate text-[11.5px] text-stone">
                {active.kind === "group"
                  ? active.participants?.map((p) => p.name.split(" ")[0]).join(", ")
                  : "Conversación privada"}
              </p>
            </div>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto bg-cream/40 px-4 py-5 sm:px-5">
            {messages.length === 0 && (
              <p className="mx-auto max-w-xs rounded-2xl bg-white px-4 py-3 text-center text-[12.5px] leading-relaxed text-stone">
                Todavía no hay mensajes. Escribe el primero: seguro que le alegras el día.
              </p>
            )}
            {messages.map((m, i) => {
              const mine = m.sender_id === currentUser.id;
              const prev = messages[i - 1];
              const showDay = !prev || formatShortDate(prev.created_at) !== formatShortDate(m.created_at);
              return (
                <div key={m.id}>
                  {showDay && (
                    <p className="my-3 text-center text-[11px] uppercase tracking-[0.14em] text-stone/70">
                      {formatShortDate(m.created_at)}
                    </p>
                  )}
                  <div className={cn("group flex items-end gap-2", mine ? "justify-end" : "justify-start")}>
                    {!mine && <Avatar name={m.sender_name ?? "Familiar"} src={m.sender_avatar_url} size="xs" className="mb-1" />}
                    <div
                      className={cn(
                        "relative max-w-[82%] rounded-[1.25rem] px-3.5 py-2.5 text-[14px] leading-relaxed shadow-sm sm:max-w-[70%]",
                        mine ? "rounded-br-md bg-forest text-cream" : "rounded-bl-md border border-line bg-white text-ink",
                        m.pending && "opacity-60",
                      )}
                    >
                      {!mine && active.kind === "group" && (
                        <p className="mb-0.5 text-[11.5px] font-medium text-forest">{m.sender_name}</p>
                      )}
                      {m.attachment_url && (
                        <button
                          type="button"
                          onClick={() => setLightbox({ url: m.attachment_url!, kind: m.attachment_kind === "video" ? "video" : "image" })}
                          className="mb-2 block overflow-hidden rounded-xl"
                          aria-label="Ver archivo adjunto"
                        >
                          {m.attachment_kind === "video" ? (
                            <video src={m.attachment_url} muted playsInline className="max-h-64 w-full object-cover" />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={m.attachment_url} alt={m.attachment_name ?? "Fotografía"} className="max-h-64 w-full object-cover" loading="lazy" />
                          )}
                        </button>
                      )}
                      {m.body && <p className="whitespace-pre-line break-words">{m.body}</p>}
                      <p className={cn("mt-1 text-right text-[10px]", mine ? "text-cream/60" : "text-stone/70")}>
                        {new Date(m.created_at).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      {mine && !m.pending && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          className="absolute -left-8 bottom-1 hidden h-7 w-7 place-items-center rounded-full text-stone hover:bg-sand hover:text-[#8c463c] group-hover:grid"
                          aria-label="Eliminar mensaje"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={sendMessage} className="border-t border-line px-3 py-3 sm:px-4">
            <div className="relative flex items-end gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/*"
                className="sr-only"
                id="chat-file"
                onChange={(e) => sendAttachment(e.target.files?.[0] ?? null)}
              />
              <label
                htmlFor="chat-file"
                className={cn(
                  "grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-line text-ink/70 transition-colors hover:border-sage hover:text-ink",
                  uploading && "pointer-events-none opacity-50",
                )}
                aria-label="Adjuntar foto o vídeo"
              >
                <ImagePlus className="h-4.5 w-4.5" aria-hidden />
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setEmojiOpen((v) => !v)}
                  className="grid h-10 w-10 place-items-center rounded-full border border-line text-ink/70 transition-colors hover:border-sage hover:text-ink"
                  aria-label="Insertar emoji"
                >
                  <Smile className="h-4.5 w-4.5" aria-hidden />
                </button>
                {emojiOpen && (
                  <>
                    <button type="button" aria-label="Cerrar emojis" className="fixed inset-0 z-30 cursor-default" onClick={() => setEmojiOpen(false)} />
                    <div className="absolute bottom-12 left-0 z-40 flex w-64 flex-wrap gap-1 rounded-2xl border border-line bg-white p-2 shadow-lift">
                      {SUGGESTED_EMOJIS.map((e) => (
                        <button
                          key={e}
                          type="button"
                          onClick={() => {
                            setText((t) => t + e);
                            setEmojiOpen(false);
                          }}
                          className="grid h-9 w-9 place-items-center rounded-full text-[18px] hover:bg-sand"
                          aria-label={`Emoji ${e}`}
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage();
                  }
                }}
                rows={1}
                maxLength={4000}
                placeholder="Escribe un mensaje…"
                aria-label="Mensaje"
                className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl border border-line bg-cream/60 px-4 py-2.5 text-[14px] leading-relaxed text-ink placeholder:text-stone/55 focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
              />
              <button
                type="submit"
                disabled={!text.trim() || sending}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-cream transition-colors hover:bg-forest-deep disabled:opacity-40"
                aria-label="Enviar mensaje"
              >
                <Send className="h-4 w-4" aria-hidden />
              </button>
            </div>
            {uploading && <p className="mt-1.5 text-center text-[11.5px] text-stone">Subiendo archivo…</p>}
          </form>
        </section>
      ) : (
        <section className="hidden min-h-[540px] flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-sand-deep lg:flex">
          <MessageCircleHeart className="h-8 w-8 text-sage" aria-hidden />
          <p className="mt-3 font-serif text-[1.4rem] text-ink">Elige una conversación</p>
          <p className="mt-1 max-w-xs text-center text-[13px] text-stone">
            O empieza una nueva con un familiar. Los mensajes son privados: solo los veis quienes participáis.
          </p>
        </section>
      )}

      <NewConversationDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        people={filteredPeople}
        prefillUserId={startWithUserId ?? null}
        onCreated={(id) => {
          setNewOpen(false);
          router.push(`/app/mensajes/${id}`);
          router.refresh();
        }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="¿Eliminar este mensaje?"
        description="Se borrará para todas las personas de la conversación."
        confirmLabel="Eliminar"
        destructive
        onConfirm={() => deleteTarget && deleteMessage(deleteTarget)}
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

function NewConversationDialog({
  open,
  onOpenChange,
  people,
  prefillUserId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  people: PersonLite[];
  prefillUserId: string | null;
  onCreated: (id: string) => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [mode, setMode] = useState<"direct" | "group">(prefillUserId ? "direct" : "group");
  const [title, setTitle] = useState("");
  const [selected, setSelected] = useState<string[]>(prefillUserId ? [prefillUserId] : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (prefillUserId) {
      setMode("direct");
      setSelected([prefillUserId]);
    }
  }, [open, prefillUserId]);

  async function create() {
    setError(null);
    setBusy(true);
    try {
      if (mode === "direct") {
        if (selected.length !== 1) throw new Error("Elige a una persona.");
        const { data, error } = await supabase.rpc("start_direct_conversation", { p_other: selected[0] });
        if (error || !data) throw new Error(error?.message ?? "No se pudo iniciar la conversación");
        onCreated(data as string);
      } else {
        if (title.trim().length < 2) throw new Error("Ponle un nombre al grupo.");
        if (selected.length === 0) throw new Error("Elige al menos a una persona.");
        const { data, error } = await supabase.rpc("create_group_conversation", { p_title: title.trim(), p_members: selected });
        if (error || !data) throw new Error(error?.message ?? "No se pudo crear el grupo");
        setTitle("");
        onCreated(data as string);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo salió mal");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Nueva conversación"
        description="Habla en privado con un familiar o crea un grupo pequeño. Solo participan quienes elijas."
        className="max-w-lg"
      >
        <div className="space-y-4">
          <div className="flex gap-1.5">
            {(
              [
                { value: "direct", label: "Mensaje privado" },
                { value: "group", label: "Grupo" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setMode(opt.value);
                  setSelected(prefillUserId && opt.value === "direct" ? [prefillUserId] : []);
                }}
                className={cn(
                  "h-9 rounded-full border px-4 text-[13px] font-medium transition-colors",
                  mode === opt.value ? "border-forest bg-forest text-cream" : "border-line bg-white text-ink/70 hover:border-sage",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {(mode === "direct" || mode === "group") && (
            <div className="max-h-64 space-y-1 overflow-y-auto rounded-2xl border border-line bg-white p-1.5">
              {people.length === 0 && (
                <p className="px-3 py-6 text-center text-[13px] text-stone">No hay otras personas con cuenta en tu familia.</p>
              )}
              {people.map((p) => {
                const active = selected.includes(p.id);
                const disabled = !p.allow_messages;
                const single = mode === "direct";
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      single
                        ? setSelected(active ? [] : [p.user_id])
                        : setSelected(active ? selected.filter((x) => x !== p.user_id) : [...selected, p.user_id])
                    }
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors disabled:opacity-45",
                      active ? "bg-sage-mist" : "hover:bg-sand/40",
                    )}
                  >
                    <Avatar name={`${p.first_name} ${p.last_name ?? ""}`} src={p.avatar_url} size="xs" />
                    <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">
                      {p.first_name} {p.last_name ?? ""}
                      {disabled && <span className="ml-1.5 text-[11px] text-stone">· no acepta mensajes</span>}
                    </span>
                    <span
                      className={cn(
                        "grid h-5 w-5 place-items-center rounded-full border",
                        single ? "rounded-full" : "",
                        active ? "border-forest bg-forest text-cream" : "border-sand-deep",
                      )}
                      aria-hidden
                    >
                      {active && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {mode === "group" && (
            <div className="space-y-1.5">
              <label htmlFor="group-title" className="text-[13px] font-medium text-ink/80">Nombre del grupo</label>
              <input
                id="group-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="Cumpleaños de la abuela"
                className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink placeholder:text-stone/55 focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage/15"
              />
            </div>
          )}

          {error && <p role="alert" className="text-[13px] text-[#8c463c]">{error}</p>}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="button" onClick={create} loading={busy} disabled={mode === "direct" ? selected.length !== 1 : selected.length === 0}>
              {mode === "direct" ? "Abrir conversación" : "Crear grupo"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
