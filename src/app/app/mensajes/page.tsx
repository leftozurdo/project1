import type { Metadata } from "next";
import { getFamilyContext } from "@/lib/data";
import { loadConversations } from "@/lib/messaging";
import { MessagesClient } from "@/components/messages/messages-client";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Mensajes" };

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ con?: string }>;
}) {
  const { con } = await searchParams;
  const { ctx, supabase } = await getFamilyContext();
  const conversations = await loadConversations(supabase, ctx);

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
      <PageHeader
        kicker="En confianza"
        title="Mensajes"
        description="Conversaciones privadas con uno o varios familiares. Comparte fotos y vídeos; nadie fuera de la conversación puede leerlos."
        className="pr-12 lg:pr-14"
      />
      <MessagesClient
        conversations={conversations}
        activeId={null}
        initialMessages={[]}
        currentUser={currentUser}
        familyId={ctx.family.id}
        people={ctx.people}
        startWithUserId={con ?? null}
      />
    </div>
  );
}
