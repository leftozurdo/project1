import type { Metadata } from "next";
import { getFamilyContext } from "@/lib/data";
import { FamilyDirectory } from "@/components/family/family-directory";
import { PageHeader } from "@/components/page-header";
import type { FamilyInvite } from "@/lib/types";

export const metadata: Metadata = { title: "Mi familia" };

export default async function FamilyPage() {
  const { ctx, supabase } = await getFamilyContext();
  let invites: FamilyInvite[] = [];
  if (ctx.role === "admin") {
    const { data } = await supabase
      .from("family_invites")
      .select("*")
      .eq("family_id", ctx.family.id)
      .order("created_at", { ascending: false })
      .limit(20);
    invites = (data ?? []) as FamilyInvite[];
  }

  return (
    <div>
      <PageHeader
        kicker="Mi familia"
        title="Las personas de esta historia"
        description="Quienes ya tienen cuenta, quienes forman parte del árbol sin necesidad de registrarse y las invitaciones pendientes."
        className="pr-12 lg:pr-14"
      />
      <FamilyDirectory
        family={ctx.family}
        role={ctx.role}
        userId={ctx.user.id}
        meId={ctx.me?.id ?? null}
        people={ctx.people}
        relationships={ctx.relationships}
        members={ctx.members}
        invites={invites}
      />
    </div>
  );
}
