import type { Metadata } from "next";
import { getFamilyContext } from "@/lib/data";
import { loadPosts } from "@/lib/social";
import { WallFeed } from "@/components/wall/wall-feed";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Nuestro Muro" };

export default async function WallPage({
  searchParams,
}: {
  searchParams: Promise<{ felicitar?: string }>;
}) {
  const { felicitar } = await searchParams;
  const { ctx, supabase } = await getFamilyContext();
  const posts = await loadPosts(supabase, ctx, { limit: 40 });

  const profile = ctx.members.find((m) => m.user_id === ctx.user.id)?.profile;
  const currentMe = {
    id: ctx.me?.id ?? null,
    name:
      ctx.me && ctx.me.participation !== "none" && ctx.me.first_name !== "Perfil reservado"
        ? [ctx.me.first_name, ctx.me.last_name].filter(Boolean).join(" ")
        : profile?.display_name?.trim() || ctx.user.email?.split("@")[0] || "Familiar",
    avatarUrl: ctx.me?.avatar_url ?? null,
  };

  const felicitarPerson = felicitar ? ctx.people.find((p) => p.id === felicitar) ?? null : null;

  return (
    <div>
      <PageHeader
        kicker="La red social privada de tu familia"
        title="Nuestro Muro"
        description="Fotos, recuerdos, felicitaciones y conversaciones que merece la pena conservar. Solo lo ve vuestra familia."
        className="pr-12 lg:pr-14"
      />
      <div className="max-w-2xl">
        <WallFeed
          familyId={ctx.family.id}
          currentUserId={ctx.user.id}
          currentMe={currentMe}
          people={ctx.people.filter((p) => p.participation !== "none" && p.first_name !== "Perfil reservado")}
          initialPosts={posts}
          felicitarPerson={felicitarPerson}
          defaultAudience={ctx.me?.posts_audience ?? "family"}
        />
      </div>
    </div>
  );
}
