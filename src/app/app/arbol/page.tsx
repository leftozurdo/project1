import type { Metadata } from "next";
import { getFamilyContext } from "@/lib/data";
import { layoutTree } from "@/lib/genealogy";
import { TreeExperience } from "@/components/tree/tree-experience";

export const metadata: Metadata = { title: "Árbol genealógico" };

export default async function TreePage() {
  const { ctx } = await getFamilyContext();
  const layout = layoutTree(ctx.people, ctx.relationships);

  return (
    <TreeExperience
      people={ctx.people}
      relationships={ctx.relationships}
      layout={layout}
      userId={ctx.user.id}
      role={ctx.role}
      meId={ctx.me?.id ?? null}
      familyName={ctx.family.name}
      familyId={ctx.family.id}
    />
  );
}
