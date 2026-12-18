import type { Metadata } from "next";
import { getFamilyContext, signPaths } from "@/lib/data";
import { VoiceStudio } from "@/components/voice/voice-studio";
import { PageHeader } from "@/components/page-header";
import type { Recording } from "@/lib/types";
import { resolveMediaUrl } from "@/lib/illustrations";

export const metadata: Metadata = { title: "Mi voz, mi historia" };

export default async function VoicePage() {
  const { ctx, supabase } = await getFamilyContext();

  const { data: recData } = await supabase
    .from("recordings")
    .select("*, recording_photos(id, storage_path, illustration_key)")
    .eq("family_id", ctx.family.id)
    .order("created_at", { ascending: false })
    .limit(100);

  const rows = (recData ?? []) as (Recording & { recording_photos?: { id: string; storage_path: string; illustration_key?: string | null }[] })[];
  const signed = await signPaths(supabase, rows.map((r) => r.storage_path));
  const photoSigned = await signPaths(
    supabase,
    rows.flatMap((r) => (r.recording_photos ?? []).map((p) => p.storage_path)),
  );

  const peopleById = new Map(ctx.people.map((p) => [p.id, p]));
  const profile = ctx.members.find((m) => m.user_id === ctx.user.id)?.profile;

  const recordings: Recording[] = rows.map((r) => {
    const owner = r.owner_person ? peopleById.get(r.owner_person) : undefined;
    return {
      ...r,
      audio_url: signed[r.storage_path] ?? null,
      owner_name: owner ? [owner.first_name, owner.last_name].filter(Boolean).join(" ") : profile?.display_name ?? "Familiar",
      owner_avatar_url: owner?.avatar_url ?? null,
      is_mine: r.owner_user === ctx.user.id,
      photos: (r.recording_photos ?? []).map((p) => ({ id: p.id, storage_path: p.storage_path, illustration_key: p.illustration_key ?? null, url: resolveMediaUrl(p.illustration_key, photoSigned[p.storage_path] ?? null) })),
    };
  });

  return (
    <div>
      <PageHeader
        kicker="Memoria oral"
        title="Mi voz, mi historia"
        description="Un diario de vida en audio, sencillo y emocionante. Graba, escucha, guarda y decide quién puede oírte."
        className="pr-12 lg:pr-14"
      />
      <VoiceStudio
        familyId={ctx.family.id}
        currentUserId={ctx.user.id}
        currentPersonId={ctx.me?.id ?? null}
        people={ctx.people}
        recordings={recordings}
        defaultAudience={ctx.me?.recordings_audience ?? "family"}
      />
    </div>
  );
}
