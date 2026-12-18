import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getFamilyContext, signPaths } from "@/lib/data";
import { RecordingDetail } from "@/components/voice/recording-detail";
import type { Recording } from "@/lib/types";
import { resolveMediaUrl } from "@/lib/illustrations";

export const metadata: Metadata = { title: "Grabación" };

export default async function RecordingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, supabase } = await getFamilyContext();

  const { data } = await supabase
    .from("recordings")
    .select("*, recording_photos(id, storage_path, illustration_key)")
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();
  const row = data as Recording & { recording_photos?: { id: string; storage_path: string; illustration_key?: string | null }[] };
  const mine = row.owner_user === ctx.user.id;

  const signed = await signPaths(supabase, [row.storage_path, ...(row.recording_photos ?? []).map((p) => p.storage_path)]);

  let selectedPersonIds: string[] = [];
  if (mine) {
    const { data: aud } = await supabase
      .from("audience_members")
      .select("person_id")
      .eq("resource_type", "recording")
      .eq("resource_id", id);
    selectedPersonIds = ((aud ?? []) as { person_id: string }[]).map((a) => a.person_id);
  }

  const owner = row.owner_person ? ctx.people.find((p) => p.id === row.owner_person) : undefined;
  const profile = ctx.members.find((m) => m.user_id === row.owner_user)?.profile;

  const recording: Recording = {
    ...row,
    audio_url: signed[row.storage_path] ?? null,
    owner_name: owner ? [owner.first_name, owner.last_name].filter(Boolean).join(" ") : profile?.display_name ?? "Familiar",
    owner_avatar_url: owner?.avatar_url ?? null,
    is_mine: mine,
    photos: (row.recording_photos ?? []).map((p) => ({ id: p.id, storage_path: p.storage_path, illustration_key: p.illustration_key ?? null, url: resolveMediaUrl(p.illustration_key, signed[p.storage_path] ?? null) })),
  };

  return (
    <div>
      <Link href="/app/voz" className="mb-6 inline-flex items-center gap-1.5 text-[13px] text-stone transition-colors hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Mi voz, mi historia
      </Link>
      <RecordingDetail
        recording={recording}
        people={ctx.people.filter((p) => p.participation !== "none" && p.first_name !== "Perfil reservado")}
        familyId={ctx.family.id}
        userId={ctx.user.id}
        selectedPersonIds={selectedPersonIds}
        ownerHref={owner ? `/app/arbol/${owner.id}` : null}
      />
    </div>
  );
}
