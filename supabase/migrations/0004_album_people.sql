-- ============================================================================
-- RAÍCES · 0004 · Personas relacionadas con cada recuerdo del álbum
-- ============================================================================

create table public.album_people (
  album_item_id uuid not null references public.album_items (id) on delete cascade,
  person_id uuid not null references public.people (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  primary key (album_item_id, person_id)
);
create index album_people_person_idx on public.album_people (person_id);

alter table public.album_people enable row level security;

create policy "album_people_select_visible_item" on public.album_people
  for select to authenticated
  using (public.can_view_album_item(album_item_id));

create policy "album_people_insert_owner" on public.album_people
  for insert to authenticated
  with check (
    exists (select 1 from public.album_items a where a.id = album_item_id and a.owner_user = auth.uid())
    and public.is_family_member(family_id)
  );

create policy "album_people_delete_owner" on public.album_people
  for delete to authenticated
  using (exists (select 1 from public.album_items a where a.id = album_item_id and a.owner_user = auth.uid()));

revoke all on public.album_people from anon;
grant select, insert, delete on public.album_people to authenticated;
grant all on public.album_people to service_role;
