import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OnboardingFlow } from "./onboarding-flow";

export const metadata: Metadata = { title: "Tu familia" };

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string; recien?: string }>;
}) {
  const { codigo, recien } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const destination = `/bienvenida${codigo ? `?codigo=${encodeURIComponent(codigo)}` : ""}`;
    redirect(`/entrar?next=${encodeURIComponent(destination)}`);
  }

  const { data: membership } = await supabase
    .from("family_members")
    .select("family_id")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const firstName =
    (user.user_metadata?.display_name as string | undefined)?.split(" ")[0] ??
    user.email?.split("@")[0] ??
    "";

  // Acaba de aceptar una invitación: continúa eligiendo si ya tenía ficha en el árbol
  // o creando la suya, y después su grado de participación.
  if (membership && recien === "1") {
    const familyId = membership.family_id as string;
    const [{ data: mine }, { data: family }, { data: people }] = await Promise.all([
      supabase.from("people").select("id").eq("family_id", familyId).eq("user_id", user.id).maybeSingle(),
      supabase.from("families").select("id, name").eq("id", familyId).maybeSingle(),
      supabase
        .from("people_visible")
        .select("id, first_name, last_name, birth_date, user_id")
        .eq("family_id", familyId)
        .is("user_id", null)
        .order("first_name"),
    ]);

    if (mine?.id) redirect("/app");

    return (
      <OnboardingFlow
        userId={user.id}
        firstName={firstName}
        initialCode={null}
        initialFamily={{
          id: familyId,
          name: (family as { name?: string } | null)?.name ?? "Tu familia",
          unclaimed: (people ?? []) as { id: string; first_name: string; last_name: string | null; birth_date: string | null; user_id: string | null }[],
        }}
      />
    );
  }

  if (membership) redirect("/app");

  return <OnboardingFlow userId={user.id} firstName={firstName} initialCode={codigo ?? null} />;
}
