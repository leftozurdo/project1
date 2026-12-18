-- ============================================================================
-- RAÍCES · 0003 · Funciones RPC, Storage, Realtime y salvaguardas
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Salvaguarda: siempre debe quedar al menos un administrador en la familia
-- ---------------------------------------------------------------------------
create or replace function public.guard_last_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Contexto de sistema (service_role, cascadas de borrado): sin restricciones
  if auth.uid() is null then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;

  if old.role = 'admin' and (tg_op = 'DELETE' or new.role <> 'admin') then
    -- Una persona siempre puede abandonar la familia o eliminar su propia cuenta
    if tg_op = 'DELETE' and old.user_id = auth.uid() then
      return old;
    end if;
    if not exists (
      select 1 from public.family_members fm
      where fm.family_id = old.family_id and fm.role = 'admin' and fm.user_id <> old.user_id
    ) then
      raise exception 'La familia necesita al menos un administrador';
    end if;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger family_members_guard_last_admin
  before update or delete on public.family_members
  for each row execute function public.guard_last_admin();

-- ---------------------------------------------------------------------------
-- Crear familia (crea la familia, la membresía admin y la ficha de la persona)
-- ---------------------------------------------------------------------------
create or replace function public.create_family(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_family uuid;
  v_name text;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión';
  end if;
  if p_name is null or char_length(trim(p_name)) < 2 then
    raise exception 'El nombre de la familia es demasiado corto';
  end if;

  insert into public.families (name, created_by)
  values (trim(p_name), v_uid)
  returning id into v_family;

  insert into public.family_members (family_id, user_id, role)
  values (v_family, v_uid, 'admin')
  on conflict do nothing;

  select coalesce(nullif(trim(display_name), ''), nullif(split_part(coalesce(email, ''), '@', 1), ''), 'Yo')
    into v_name
  from public.profiles where id = v_uid;

  insert into public.people (family_id, user_id, first_name, created_by, participation, allow_messages, show_last_name)
  values (v_family, v_uid, coalesce(v_name, 'Yo'), v_uid, 'full', true, true);

  return v_family;
end;
$$;

-- ---------------------------------------------------------------------------
-- Unirse a una familia con código de invitación
-- ---------------------------------------------------------------------------
create or replace function public.join_family(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(trim(coalesce(p_code, '')));
  v_invite record;
  v_family uuid;
  v_role public.family_role := 'member';
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión';
  end if;
  if v_code = '' then
    raise exception 'Introduce un código de invitación';
  end if;

  select * into v_invite
  from public.family_invites
  where code = v_code
    and accepted_at is null
    and (expires_at is null or expires_at > now())
  limit 1;

  if found then
    v_family := v_invite.family_id;
    v_role := v_invite.role;
  else
    select id into v_family from public.families where invite_code = v_code;
  end if;

  if v_family is null then
    raise exception 'El código de invitación no es válido o ha caducado';
  end if;

  insert into public.family_members (family_id, user_id, role)
  values (v_family, v_uid, v_role)
  on conflict (family_id, user_id) do nothing;

  if v_invite.id is not null then
    update public.family_invites
    set accepted_by = v_uid, accepted_at = now()
    where id = v_invite.id;
  end if;

  return v_family;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reclamar una ficha sin cuenta ("Soy yo")
-- ---------------------------------------------------------------------------
create or replace function public.claim_person(p_person uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_person record;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;

  select * into v_person from public.people where id = p_person;
  if not found then
    raise exception 'Ficha no encontrada';
  end if;
  if not public.is_family_member(v_person.family_id) then
    raise exception 'No perteneces a esta familia';
  end if;
  if v_person.user_id is not null then
    raise exception 'Esta ficha ya está vinculada a una cuenta';
  end if;
  if exists (select 1 from public.people where user_id = auth.uid()) then
    raise exception 'Tu cuenta ya está vinculada a otra ficha';
  end if;

  update public.people
  set user_id = auth.uid(), participation = 'full'
  where id = p_person;
end;
$$;

-- ---------------------------------------------------------------------------
-- Conversaciones
-- ---------------------------------------------------------------------------
create or replace function public.start_direct_conversation(p_other uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_family uuid;
  v_allow boolean;
  v_conv uuid;
begin
  if v_uid is null then raise exception 'Debes iniciar sesión'; end if;
  if p_other is null or p_other = v_uid then raise exception 'Elige a otra persona'; end if;

  select fm.family_id into v_family
  from public.family_members fm
  join public.family_members me on me.family_id = fm.family_id
  where fm.user_id = p_other and me.user_id = v_uid
  limit 1;

  if v_family is null then raise exception 'No compartís una familia'; end if;

  select coalesce(bool_or(allow_messages), true) into v_allow
  from public.people where user_id = p_other and family_id = v_family;
  if v_allow = false then
    raise exception 'Esta persona ha decidido no recibir mensajes';
  end if;

  select c.id into v_conv
  from public.conversations c
  where c.family_id = v_family
    and c.kind = 'direct'
    and exists (select 1 from public.conversation_participants cp where cp.conversation_id = c.id and cp.user_id = v_uid)
    and exists (select 1 from public.conversation_participants cp where cp.conversation_id = c.id and cp.user_id = p_other)
    and (select count(*) from public.conversation_participants cp where cp.conversation_id = c.id) = 2
  limit 1;

  if v_conv is not null then
    return v_conv;
  end if;

  insert into public.conversations (family_id, kind, created_by)
  values (v_family, 'direct', v_uid)
  returning id into v_conv;

  insert into public.conversation_participants (conversation_id, user_id)
  values (v_conv, v_uid), (v_conv, p_other);

  return v_conv;
end;
$$;

create or replace function public.create_group_conversation(p_title text, p_members uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_family uuid;
  v_conv uuid;
  v_member uuid;
  v_blocked text;
begin
  if v_uid is null then raise exception 'Debes iniciar sesión'; end if;
  if p_title is null or char_length(trim(p_title)) < 2 then
    raise exception 'Ponle un nombre al grupo';
  end if;
  if p_members is null or array_length(p_members, 1) is null then
    raise exception 'Elige al menos a una persona';
  end if;

  select family_id into v_family
  from public.family_members
  where user_id = v_uid
  order by joined_at
  limit 1;

  if v_family is null then raise exception 'No perteneces a ninguna familia'; end if;

  -- Todos los miembros deben pertenecer a la familia y aceptar mensajes
  foreach v_member in array p_members loop
    if v_member = v_uid then continue; end if;
    if not exists (select 1 from public.family_members where family_id = v_family and user_id = v_member) then
      raise exception 'Una de las personas no pertenece a tu familia';
    end if;
    if exists (
      select 1 from public.people
      where user_id = v_member and family_id = v_family and allow_messages = false
    ) then
      raise exception 'Una de las personas ha decidido no recibir mensajes';
    end if;
  end loop;

  insert into public.conversations (family_id, kind, title, created_by)
  values (v_family, 'group', trim(p_title), v_uid)
  returning id into v_conv;

  insert into public.conversation_participants (conversation_id, user_id)
  select v_conv, v_uid
  union
  select v_conv, m from unnest(p_members) as m where m <> v_uid
  on conflict do nothing;

  return v_conv;
end;
$$;

create or replace function public.mark_conversation_read(p_conversation uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.conversation_participants
  set last_read_at = now()
  where conversation_id = p_conversation and user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- Eliminar mi cuenta y mis datos personales (derecho al olvido)
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión';
  end if;

  -- La ficha permanece en el árbol como "Perfil reservado", sin datos personales
  update public.people
  set participation = 'none',
      show_avatar = false,
      show_last_name = false,
      show_phone = false,
      show_location = false,
      show_social = false,
      avatar_path = null,
      bio = null,
      phone = null,
      city = null,
      country = null,
      social_links = '[]'::jsonb,
      birth_date = null,
      death_date = null,
      nickname = null,
      last_name = null,
      gender = null,
      allow_messages = false,
      allow_profile_edits = false
  where user_id = v_uid;

  -- Al borrar el usuario de auth se eliminan en cascada: perfil, membresías,
  -- publicaciones, comentarios, reacciones, grabaciones, fotos, mensajes y notificaciones.
  delete from auth.users where id = v_uid;
end;
$$;

-- ---------------------------------------------------------------------------
-- Storage: bucket privado `raices`
-- Estructura de rutas: {family_id}/{categoria}/{archivo}
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'raices',
  'raices',
  false,
  104857600,
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/x-m4a', 'audio/wav',
    'application/pdf'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "raices_select_family" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'raices'
    and public.is_family_member(public.storage_family_id(name))
  );

create policy "raices_insert_family" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'raices'
    and public.is_family_member(public.storage_family_id(name))
  );

create policy "raices_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'raices' and owner::text = auth.uid()::text)
  with check (bucket_id = 'raices' and owner::text = auth.uid()::text);

create policy "raices_delete_own_or_admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'raices'
    and (
      owner::text = auth.uid()::text
      or public.is_family_admin(public.storage_family_id(name))
    )
  );

-- ---------------------------------------------------------------------------
-- Realtime: publicar tablas y usar replica identity full para DELETE filtrado
-- ---------------------------------------------------------------------------
alter table public.posts replica identity full;
alter table public.post_media replica identity full;
alter table public.comments replica identity full;
alter table public.reactions replica identity full;
alter table public.messages replica identity full;
alter table public.conversation_participants replica identity full;
alter table public.notifications replica identity full;
alter table public.recordings replica identity full;
alter table public.album_items replica identity full;
alter table public.people replica identity full;
alter table public.relationships replica identity full;

do $$
declare
  t text;
begin
  foreach t in array array[
    'posts', 'post_media', 'comments', 'reactions', 'messages',
    'conversation_participants', 'notifications', 'recordings', 'album_items',
    'people', 'relationships'
  ] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when others then
      null; -- ya estaba publicada
    end;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos finales
-- ---------------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
grant select on public.people_visible to authenticated;
grant all on all tables in schema public to service_role;
