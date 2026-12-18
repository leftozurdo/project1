import type { Metadata } from "next";
import { getFamilyContext } from "@/lib/data";
import { PrivacySettings } from "@/components/settings/privacy-settings";
import { ClaimProfilePanel } from "@/components/profile/profile-editor";
import { PageHeader } from "@/components/page-header";
import type { PrivacyRequest } from "@/lib/types";

export const metadata: Metadata = { title: "Configuración y privacidad" };

export default async function PrivacyPage() {
  const { ctx, supabase } = await getFamilyContext();

  if (!ctx.me) {
    const displayName = ctx.members.find((m) => m.user_id === ctx.user.id)?.profile?.display_name?.split(" ")[0] ?? "";
    return (
      <div>
        <PageHeader kicker="Configuración y privacidad" title="Tu privacidad empieza por tu ficha" className="pr-12 lg:pr-14" />
        <ClaimProfilePanel
          familyId={ctx.family.id}
          userId={ctx.user.id}
          firstName={displayName}
          unclaimed={ctx.people.filter((p) => !p.user_id).map((p) => ({ id: p.id, first_name: p.first_name, last_name: p.last_name, birth_date: p.birth_date }))}
        />
      </div>
    );
  }

  const { data: reqData } = await supabase
    .from("privacy_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(60);

  const rawRequests = (reqData ?? []) as PrivacyRequest[];
  const profileByUser = new Map(ctx.members.map((m) => [m.user_id, m.profile]));
  const peopleById = new Map(ctx.people.map((p) => [p.id, p]));

  const requests = rawRequests.map((r) => {
    const person = r.person_id ? peopleById.get(r.person_id) : undefined;
    return {
      ...r,
      requester_name: r.user_id === ctx.user.id ? "Tú" : profileByUser.get(r.user_id)?.display_name?.trim() || "Un familiar",
      person_name: person ? [person.first_name, person.last_name].filter(Boolean).join(" ") : undefined,
    };
  });

  const unclaimedPeople = ctx.people.filter((p) => !p.user_id).map((p) => ({
    id: p.id,
    name: [p.first_name, p.last_name].filter(Boolean).join(" "),
  }));

  return (
    <div>
      <PageHeader
        kicker="Configuración y privacidad"
        title="Tú decides cómo te ven"
        description="Elige cómo apareces, qué compartes y quién puede verlo. Cada ajuste se guarda al momento y puedes cambiarlo las veces que quieras."
        className="pr-12 lg:pr-14"
      />
      <PrivacySettings
        familyId={ctx.family.id}
        userId={ctx.user.id}
        email={ctx.user.email}
        role={ctx.role}
        me={ctx.me}
        requests={requests}
        unclaimedPeople={unclaimedPeople}
      />
    </div>
  );
}
