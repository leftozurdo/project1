-- ============================================================================
-- RAÍCES · 0002 · Row Level Security y políticas de acceso
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.family_invites enable row level security;
alter table public.people enable row level security;
alter table public.relationships enable row level security;
alter table public.audience_members enable row level security;
alter table public.album_items enable row level security;
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.recordings enable row level security;
alter table public.recording_photos enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.privacy_requests enable row level security;

create or replace function public.shares_family(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.family_members a
    join public.family_members b on a.family_id = b.family_id
    where a.user_id = auth.uid() and b.user_id = p_user
  );
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy "profiles_select_self_or_family" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.shares_family(id));

create policy "profiles_insert_self" on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

create policy "profiles_update_self" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- families
-- ---------------------------------------------------------------------------
create policy "families_select_members" on public.families
  for select to authenticated
  using (public.is_family_member(id));

create policy "families_insert_own" on public.families
  for insert to authenticated
  with check (created_by = auth.uid());

create policy "families_update_admins" on public.families
  for update to authenticated
  using (public.is_family_admin(id))
  with check (public.is_family_admin(id));

-- ---------------------------------------------------------------------------
-- family_members
-- ---------------------------------------------------------------------------
create policy "family_members_select_family" on public.family_members
  for select to authenticated
  using (user_id = auth.uid() or public.is_family_member(family_id));

create policy "family_members_insert_admins" on public.family_members
  for insert to authenticated
  with check (public.is_family_admin(family_id));

create policy "family_members_update_admins" on public.family_members
  for update to authenticated
  using (public.is_family_admin(family_id))
  with check (public.is_family_admin(family_id));

create policy "family_members_delete_self_or_admin" on public.family_members
  for delete to authenticated
  using (user_id = auth.uid() or public.is_family_admin(family_id));

-- ---------------------------------------------------------------------------
-- family_invites (solo administradores; unirse es vía RPC join_family)
-- ---------------------------------------------------------------------------
create policy "family_invites_select_admins" on public.family_invites
  for select to authenticated
  using (public.is_family_admin(family_id));

create policy "family_invites_insert_admins" on public.family_invites
  for insert to authenticated
  with check (public.is_family_admin(family_id) and invited_by = auth.uid());

create policy "family_invites_update_admins" on public.family_invites
  for update to authenticated
  using (public.is_family_admin(family_id))
  with check (public.is_family_admin(family_id));

create policy "family_invites_delete_admins" on public.family_invites
  for delete to authenticated
  using (public.is_family_admin(family_id));

-- ---------------------------------------------------------------------------
-- people
-- ---------------------------------------------------------------------------
create policy "people_select_family" on public.people
  for select to authenticated
  using (public.is_family_member(family_id));

create policy "people_insert_family" on public.people
  for insert to authenticated
  with check (
    public.is_family_member(family_id)
    and created_by = auth.uid()
    and (user_id is null or user_id = auth.uid())
  );

-- Puedo editar mi ficha; un admin puede editar fichas sin cuenta;
-- cualquiera con allow_profile_edits puede editar datos de perfil (nunca la privacidad: lo impide el trigger)
create policy "people_update_self_admin_or_allowed" on public.people
  for update to authenticated
  using (
    public.is_family_member(family_id)
    and (
      user_id = auth.uid()
      or (user_id is null and public.is_family_admin(family_id))
      or allow_profile_edits
    )
  )
  with check (
    public.is_family_member(family_id)
    and (
      user_id = auth.uid()
      or (user_id is null and public.is_family_admin(family_id))
      or allow_profile_edits
    )
  );

create policy "people_delete_admin_unclaimed" on public.people
  for delete to authenticated
  using (
    public.is_family_admin(family_id)
    and (user_id is null or user_id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- relationships
-- ---------------------------------------------------------------------------
create policy "relationships_select_family" on public.relationships
  for select to authenticated
  using (public.is_family_member(family_id));

create policy "relationships_insert_family" on public.relationships
  for insert to authenticated
  with check (public.is_family_member(family_id) and created_by = auth.uid());

create policy "relationships_update_creator_or_admin" on public.relationships
  for update to authenticated
  using (public.is_family_member(family_id) and (created_by = auth.uid() or public.is_family_admin(family_id)))
  with check (public.is_family_member(family_id) and (created_by = auth.uid() or public.is_family_admin(family_id)));

create policy "relationships_delete_creator_or_admin" on public.relationships
  for delete to authenticated
  using (public.is_family_member(family_id) and (created_by = auth.uid() or public.is_family_admin(family_id)));

-- ---------------------------------------------------------------------------
-- audience_members (solo el propietario del recurso ve y gestiona la lista)
-- ---------------------------------------------------------------------------
create policy "audience_members_select_owner" on public.audience_members
  for select to authenticated
  using (public.is_resource_owner(resource_type, resource_id));

create policy "audience_members_insert_owner" on public.audience_members
  for insert to authenticated
  with check (public.is_resource_owner(resource_type, resource_id) and public.is_family_member(family_id));

create policy "audience_members_delete_owner" on public.audience_members
  for delete to authenticated
  using (public.is_resource_owner(resource_type, resource_id));

-- ---------------------------------------------------------------------------
-- album_items
-- ---------------------------------------------------------------------------
create policy "album_items_select_audience" on public.album_items
  for select to authenticated
  using (public.can_view_audience(family_id, audience, 'album_item', id));

create policy "album_items_insert_own" on public.album_items
  for insert to authenticated
  with check (
    owner_user = auth.uid()
    and public.is_family_member(family_id)
    and (owner_person is null or owner_person = public.my_person_id(family_id))
  );

create policy "album_items_update_own" on public.album_items
  for update to authenticated
  using (owner_user = auth.uid())
  with check (owner_user = auth.uid() and public.is_family_member(family_id));

create policy "album_items_delete_own" on public.album_items
  for delete to authenticated
  using (owner_user = auth.uid());

-- ---------------------------------------------------------------------------
-- posts
-- ---------------------------------------------------------------------------
create policy "posts_select_audience" on public.posts
  for select to authenticated
  using (public.can_view_audience(family_id, audience, 'post', id));

create policy "posts_insert_own" on public.posts
  for insert to authenticated
  with check (
    author_user = auth.uid()
    and public.is_family_member(family_id)
    and (author_person is null or author_person = public.my_person_id(family_id))
  );

create policy "posts_update_own" on public.posts
  for update to authenticated
  using (author_user = auth.uid())
  with check (author_user = auth.uid() and public.is_family_member(family_id));

create policy "posts_delete_own" on public.posts
  for delete to authenticated
  using (author_user = auth.uid());

-- ---------------------------------------------------------------------------
-- post_media
-- ---------------------------------------------------------------------------
create policy "post_media_select_visible_post" on public.post_media
  for select to authenticated
  using (public.can_view_post(post_id));

create policy "post_media_insert_post_author" on public.post_media
  for insert to authenticated
  with check (
    exists (select 1 from public.posts p where p.id = post_id and p.author_user = auth.uid())
  );

create policy "post_media_delete_post_author" on public.post_media
  for delete to authenticated
  using (
    exists (select 1 from public.posts p where p.id = post_id and p.author_user = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- comments
-- ---------------------------------------------------------------------------
create policy "comments_select_visible_post" on public.comments
  for select to authenticated
  using (public.can_view_post(post_id));

create policy "comments_insert_visible_post" on public.comments
  for insert to authenticated
  with check (
    author_user = auth.uid()
    and public.can_view_post(post_id)
    and (author_person is null or author_person = public.my_person_id(family_id))
    and (parent_id is null or exists (
      select 1 from public.comments c where c.id = parent_id and c.post_id = comments.post_id
    ))
  );

create policy "comments_delete_author_or_post_author" on public.comments
  for delete to authenticated
  using (
    author_user = auth.uid()
    or exists (select 1 from public.posts p where p.id = post_id and p.author_user = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- reactions
-- ---------------------------------------------------------------------------
create policy "reactions_select_visible_post" on public.reactions
  for select to authenticated
  using (public.can_view_post(post_id));

create policy "reactions_insert_own" on public.reactions
  for insert to authenticated
  with check (user_id = auth.uid() and public.can_view_post(post_id));

create policy "reactions_update_own" on public.reactions
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.can_view_post(post_id));

create policy "reactions_delete_own" on public.reactions
  for delete to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- recordings
-- ---------------------------------------------------------------------------
create policy "recordings_select_audience" on public.recordings
  for select to authenticated
  using (public.can_view_audience(family_id, audience, 'recording', id));

create policy "recordings_insert_own" on public.recordings
  for insert to authenticated
  with check (
    owner_user = auth.uid()
    and public.is_family_member(family_id)
    and (owner_person is null or owner_person = public.my_person_id(family_id))
  );

create policy "recordings_update_own" on public.recordings
  for update to authenticated
  using (owner_user = auth.uid())
  with check (owner_user = auth.uid() and public.is_family_member(family_id));

create policy "recordings_delete_own" on public.recordings
  for delete to authenticated
  using (owner_user = auth.uid());

-- ---------------------------------------------------------------------------
-- recording_photos
-- ---------------------------------------------------------------------------
create policy "recording_photos_select_visible_recording" on public.recording_photos
  for select to authenticated
  using (public.can_view_recording(recording_id));

create policy "recording_photos_insert_owner" on public.recording_photos
  for insert to authenticated
  with check (
    exists (select 1 from public.recordings r where r.id = recording_id and r.owner_user = auth.uid())
  );

create policy "recording_photos_delete_owner" on public.recording_photos
  for delete to authenticated
  using (
    exists (select 1 from public.recordings r where r.id = recording_id and r.owner_user = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- conversaciones y mensajes
-- ---------------------------------------------------------------------------
create policy "conversations_select_participants" on public.conversations
  for select to authenticated
  using (public.is_conversation_participant(id));

create policy "conversations_insert_own" on public.conversations
  for insert to authenticated
  with check (created_by = auth.uid() and public.is_family_member(family_id));

create policy "conversations_delete_creator" on public.conversations
  for delete to authenticated
  using (created_by = auth.uid());

create policy "conversation_participants_select_members" on public.conversation_participants
  for select to authenticated
  using (user_id = auth.uid() or public.is_conversation_participant(conversation_id));

create policy "conversation_participants_insert_creator" on public.conversation_participants
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.conversations c where c.id = conversation_id and c.created_by = auth.uid())
  );

create policy "conversation_participants_update_self" on public.conversation_participants
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "conversation_participants_delete_self" on public.conversation_participants
  for delete to authenticated
  using (user_id = auth.uid());

create policy "messages_select_participants" on public.messages
  for select to authenticated
  using (public.is_conversation_participant(conversation_id));

create policy "messages_insert_participants" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.can_send_message(conversation_id)
    and family_id = (select c.family_id from public.conversations c where c.id = conversation_id)
  );

create policy "messages_delete_sender" on public.messages
  for delete to authenticated
  using (sender_id = auth.uid());

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "notifications_delete_own" on public.notifications
  for delete to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- privacy_requests
-- ---------------------------------------------------------------------------
create policy "privacy_requests_select_own_or_admin" on public.privacy_requests
  for select to authenticated
  using (user_id = auth.uid() or public.is_family_admin(family_id));

create policy "privacy_requests_insert_own" on public.privacy_requests
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "privacy_requests_update_admin" on public.privacy_requests
  for update to authenticated
  using (public.is_family_admin(family_id) or user_id = auth.uid())
  with check (public.is_family_admin(family_id) or user_id = auth.uid());

create policy "privacy_requests_delete_own" on public.privacy_requests
  for delete to authenticated
  using (user_id = auth.uid());
