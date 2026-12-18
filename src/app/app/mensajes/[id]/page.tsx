import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFamilyContext } from "@/lib/data";
import { loadConversations, loadMessages } from "@/lib/messaging";
import { MessagesClient } from "@/components/messages/messages-client";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Conversación" };

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, supabase } = await getFamilyContext();
  const conversations = await loadConversations(supabase, ctx);
  const active = conversations.find((c) => c.id === id);
  if (!active) notFound();

  const { messages } = await loadMessages(supabase, ctx, id);

  const profile = ctx.members.find((m) => m.user_id === ctx.user.id)?.profile;
  const currentUser = {
    id: ctx.user.id,
    name:
      ctx.me && ctx.me.participation !== "none" && ctx.me.first_name !== "Perfil reservado"
        ? [ctx.me.first_name, ctx.me.last_name].filter(Boolean).join(" ")
        : profile?.display_name?.trim() || ctx.user.email?.split("@")[0] || "Yo",
    avatarUrl: ctx.me?.avatar_url ?? null,
  };

  return (
    <div>
      <PageHeader kicker="En confianza" title="Mensajes" className="hidden lg:block lg:pr-14" />
      <MessagesClient
        conversations={conversations}
        activeId={id}
        initialMessages={messages}
        currentUser={currentUser}
        familyId={ctx.family.id}
        people={ctx.people}
      />
    </div>
  );
}
