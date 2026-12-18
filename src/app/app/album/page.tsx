import type { Metadata } from "next";
import { getFamilyContext, signPaths } from "@/lib/data";
import { AlbumGallery } from "@/components/album/album-gallery";
import { PageHeader } from "@/components/page-header";
import type { AlbumItem } from "@/lib/types";
import { resolveMediaUrl } from "@/lib/illustrations";

export const metadata: Metadata = { title: "Álbum de recuerdos" };

export default async function AlbumPage() {
  const { ctx, supabase } = await getFamilyContext();

  const { data: itemsData } = await supabase
    .from("album_items")
    .select("*")
    .eq("family_id", ctx.family.id)
    .order("occurred_on", { ascending: false, nullsFirst: false })
    .limit(200);

  const rows = (itemsData ?? []) as AlbumItem[];
  const ids = rows.map((r) => r.id);

  let peopleLinks: { album_item_id: string; person_id: string }[] = [];
  if (ids.length > 0) {
    const { data } = await supabase.from("album_people").select("album_item_id, person_id").in("album_item_id", ids);
    peopleLinks = (data ?? []) as { album_item_id: string; person_id: string }[];
  }

  const signed = await signPaths(supabase, rows.map((r) => r.storage_path));
  const profile = ctx.members.find((m) => m.user_id === ctx.user.id)?.profile;

  const items = rows.map((r) => {
    const owner = r.owner_person ? ctx.people.find((p) => p.id === r.owner_person) : undefined;
    const pids = peopleLinks.filter((l) => l.album_item_id === r.id).map((l) => l.person_id);
    return {
      ...r,
      url: resolveMediaUrl(r.illustration_key, r.storage_path ? signed[r.storage_path] ?? null : null),
      owner_name: owner ? [owner.first_name, owner.last_name].filter(Boolean).join(" ") : profile?.display_name ?? "Familiar",
      is_mine: r.owner_user === ctx.user.id,
      people_ids: pids,
      people_names: pids.map((pid) => ctx.people.find((p) => p.id === pid)?.first_name).filter(Boolean) as string[],
    };
  });

  const visiblePeople = ctx.people.filter((p) => p.participation !== "none" && p.first_name !== "Perfil reservado");

  return (
    <div>
      <PageHeader
        kicker="Memoria visual"
        title="Álbum de recuerdos"
        description="Fotografías antiguas, vídeos, documentos y pequeños momentos. Con su fecha, su historia y las personas que aparecen."
        className="pr-12 lg:pr-14"
      />
      <AlbumGallery familyId={ctx.family.id} currentUserId={ctx.user.id} people={visiblePeople} items={items} defaultAudience={ctx.me?.photos_audience ?? "family"} />
    </div>
  );
}
