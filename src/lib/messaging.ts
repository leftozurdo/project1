import type { SupabaseServer } from "./data";
import { signPaths } from "./data";
import type { Conversation, FamilyContext, Message } from "./types";

export async function loadConversations(supabase: SupabaseServer, ctx: FamilyContext): Promise<Conversation[]> {
  const { data: convData } = await supabase
    .from("conversations")
    .select("*")
    .eq("family_id", ctx.family.id)
    .order("created_at", { ascending: false });
  const convs = (convData ?? []) as Conversation[];
  if (convs.length === 0) return [];

  const ids = convs.map((c) => c.id);
  const { data: partsData } = await supabase.from("conversation_participants").select("*").in("conversation_id", ids);

  const personByUser = new Map(ctx.people.filter((p) => p.user_id).map((p) => [p.user_id as string, p]));
  const profileByUser = new Map(ctx.members.map((m) => [m.user_id, m.profile]));
  const nameOf = (userId: string) => {
    const person = personByUser.get(userId);
    if (person && person.participation !== "none" && person.first_name !== "Perfil reservado") {
      return { name: [person.first_name, person.last_name].filter(Boolean).join(" ") || "Familiar", avatar_url: person.avatar_url ?? null };
    }
    const profile = profileByUser.get(userId);
    return { name: profile?.display_name?.trim() || "Familiar", avatar_url: null };
  };

  const participants = (partsData ?? []) as { conversation_id: string; user_id: string; last_read_at: string | null; joined_at: string }[];

  const lastMessageByConv = new Map<string, Message | null>();
  const unreadByConv = new Map<string, number>();
  await Promise.all(
    convs.map(async (c) => {
      const mine = participants.find((p) => p.conversation_id === c.id && p.user_id === ctx.user.id);
      const lastQuery = supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", c.id)
        .order("created_at", { ascending: false })
        .limit(1);
      const unreadBase = supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("conversation_id", c.id)
        .neq("sender_id", ctx.user.id);
      // Sin last_read_at (null) todos los mensajes de otras personas cuentan como no leídos.
      const unreadQuery = mine?.last_read_at ? unreadBase.gt("created_at", mine.last_read_at) : unreadBase;
      const [{ data: lastData }, { count }] = await Promise.all([
        lastQuery,
        mine ? unreadQuery : Promise.resolve({ count: 0 }),
      ]);
      lastMessageByConv.set(c.id, ((lastData ?? []) as Message[])[0] ?? null);
      unreadByConv.set(c.id, count ?? 0);
    }),
  );

  const out: Conversation[] = convs.map((c) => {
    const parts = participants.filter((p) => p.conversation_id === c.id);
    const enriched = parts.map((p) => ({ user_id: p.user_id, last_read_at: p.last_read_at, ...nameOf(p.user_id) }));
    const last = lastMessageByConv.get(c.id) ?? null;
    const unread = unreadByConv.get(c.id) ?? 0;
    let display_title = c.title ?? "Conversación";
    let display_avatar_url: string | null = null;
    if (c.kind === "direct") {
      const other = enriched.find((p) => p.user_id !== ctx.user.id);
      if (other) {
        display_title = other.name;
        display_avatar_url = other.avatar_url;
      }
    } else {
      const others = enriched.filter((p) => p.user_id !== ctx.user.id);
      display_avatar_url = others[0]?.avatar_url ?? null;
    }
    return {
      ...c,
      participants: enriched,
      last_message: last,
      unread_count: unread,
      display_title,
      display_avatar_url,
    };
  });

  // Ordenar por último mensaje
  return out.sort((a, b) => {
    const ta = a.last_message?.created_at ?? a.created_at;
    const tb = b.last_message?.created_at ?? b.created_at;
    return tb.localeCompare(ta);
  });
}

export async function loadMessages(
  supabase: SupabaseServer,
  ctx: FamilyContext,
  conversationId: string,
): Promise<{ messages: Message[]; allowed: boolean }> {
  const { data: conv } = await supabase.from("conversations").select("id").eq("id", conversationId).maybeSingle();
  if (!conv) return { messages: [], allowed: false };

  const { data } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(300);

  // Los últimos 300 mensajes, devueltos en orden cronológico ascendente para la UI.
  const rows = ((data ?? []) as Message[]).slice().reverse();
  const signed = await signPaths(
    supabase,
    rows.map((m) => m.attachment_path),
  );

  const personByUser = new Map(ctx.people.filter((p) => p.user_id).map((p) => [p.user_id as string, p]));
  const profileByUser = new Map(ctx.members.map((m) => [m.user_id, m.profile]));

  const messages: Message[] = rows.map((m) => {
    const person = personByUser.get(m.sender_id);
    const profile = profileByUser.get(m.sender_id);
    const visible = person && person.participation !== "none" && person.first_name !== "Perfil reservado";
    return {
      ...m,
      attachment_url: m.attachment_path ? signed[m.attachment_path] ?? null : null,
      sender_name: visible
        ? [person.first_name, person.last_name].filter(Boolean).join(" ")
        : profile?.display_name?.trim() || "Familiar",
      sender_avatar_url: visible ? person.avatar_url ?? null : null,
    };
  });

  return { messages, allowed: true };
}
