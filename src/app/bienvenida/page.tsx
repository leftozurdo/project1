import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OnboardingFlow } from "./onboarding-flow";

export const metadata: Metadata = { title: "Tu familia" };

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string }>;
}) {
  const { codigo } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/entrar");

  const { data: membership } = await supabase
    .from("family_members")
    .select("family_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (membership) redirect("/app");

  const firstName =
    (user.user_metadata?.display_name as string | undefined)?.split(" ")[0] ??
    user.email?.split("@")[0] ??
    "";

  return <OnboardingFlow userId={user.id} firstName={firstName} initialCode={codigo ?? null} />;
}
