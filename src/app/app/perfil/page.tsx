import type { Metadata } from "next";
import { getFamilyContext, signPaths } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { ClaimProfilePanel, ProfileEditor } from "@/components/profile/profile-editor";

export const metadata: Metadata = { title: "Mi perfil" };

export default async function ProfilePage() {
  const { ctx, supabase } = await getFamilyContext();

  const displayName =
    ctx.me && ctx.me.first_name !== "Perfil reservado"
      ? ctx.me.first_name
      : ctx.members.find((m) => m.user_id === ctx.user.id)?.profile?.display_name?.split(" ")[0] ?? "";

  // URL firmada de la fotografía guardada, para poder alternar entre foto e ilustración
  const signed = ctx.me?.avatar_path ? await signPaths(supabase, [ctx.me.avatar_path]) : {};
  const photoUrl = ctx.me?.avatar_path ? signed[ctx.me.avatar_path] ?? null : null;

  return (
    <div>
      <PageHeader
        kicker="Mi perfil"
        title="Cómo te presentas a tu familia"
        description="Tu ficha en el árbol. Todos los datos son opcionales y puedes decidir cuáles se muestran."
        className="pr-12 lg:pr-14"
      />
      {ctx.me ? (
        <ProfileEditor
          familyId={ctx.family.id}
          userId={ctx.user.id}
          me={ctx.me}
          email={ctx.user.email}
          photoUrl={photoUrl}
        />
      ) : (
        <ClaimProfilePanel
          familyId={ctx.family.id}
          userId={ctx.user.id}
          firstName={displayName}
          unclaimed={ctx.people.filter((p) => !p.user_id).map((p) => ({ id: p.id, first_name: p.first_name, last_name: p.last_name, birth_date: p.birth_date }))}
        />
      )}
    </div>
  );
}
