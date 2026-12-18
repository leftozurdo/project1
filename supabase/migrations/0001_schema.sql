-- ============================================================================
-- RAÍCES · 0001 · Esquema, tipos, funciones auxiliares y triggers
-- ============================================================================

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.family_role as enum ('admin', 'member');

-- Grado de participación elegido libremente por cada persona:
--   full        → perfil completo (cada campo sigue controlado por sus ajustes)
--   photo_name  → solo fotografía y nombre
--   name_only   → solo nombre y parentesco
--   none        → no participar (el resto de la familia solo ve "Perfil reservado")
create type public.participation_level as enum ('full', 'photo_name', 'name_only', 'none');

create type public.audience_level as enum ('family', 'selected', 'only_me');
create type public.relationship_kind as enum ('parent', 'partner');
create type public.post_kind as enum ('post', 'memory', 'birthday', 'album');
create type public.media_kind as enum ('image', 'video', 'audio', 'document', 'note');
create type public.request_type as enum ('export', 'delete_account', 'delete_data', 'withdraw_consent');
create type public.conversation_kind as enum ('direct', 'group');
create type public.notification_kind as enum ('reaction', 'comment', 'message', 'post', 'invite', 'system');

-- ---------------------------------------------------------------------------
-- Utilidad: código de invitación legible (sin caracteres ambiguos)
-- ---------------------------------------------------------------------------
create or replace function public.generate_invite_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(
    substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
           (get_byte(extensions.gen_random_bytes(1), 0) % 32) + 1, 1),
    ''
  )
  from generate_series(1, 8);
$$;

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  created_at timestamptz not null default now()
);

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  description text,
  created_by uuid references public.profiles (id) on delete set null,
  invite_code text not null unique default public.generate_invite_code(),
  created_at timestamptz not null default now()
);

create table public.family_members (
  family_id uuid not null references public.families (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.family_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (family_id, user_id)
);
create index family_members_user_idx on public.family_members (user_id);

create table public.family_invites (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  code text not null unique default public.generate_invite_code(),
  email text,
  role public.family_role not null default 'member',
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz
);

-- Personas del árbol genealógico. Pueden tener cuenta (user_id) o no.
create table public.people (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  first_name text not null check (char_length(trim(first_name)) between 1 and 80),
  last_name text check (char_length(last_name) <= 120),
  nickname text check (char_length(nickname) <= 80),
  gender text check (gender in ('female', 'male', 'other')),
  birth_date date,
  death_date date,
  city text check (char_length(city) <= 120),
  country text check (char_length(country) <= 120),
  bio text check (char_length(bio) <= 4000),
  phone text check (char_length(phone) <= 40),
  social_links jsonb not null default '[]'::jsonb check (jsonb_typeof(social_links) = 'array'),
  avatar_path text,
  created_by uuid references public.profiles (id) on delete set null,
  -- Privacidad: por defecto, una ficha creada por otra persona es mínima
  participation public.participation_level not null default 'name_only',
  show_avatar boolean not null default true,
  show_last_name boolean not null default true,
  show_phone boolean not null default false,
  show_location boolean not null default false,
  show_social boolean not null default false,
  photos_audience public.audience_level not null default 'family',
  posts_audience public.audience_level not null default 'family',
  recordings_audience public.audience_level not null default 'family',
  allow_messages boolean not null default false,
  allow_profile_edits boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (death_date is null or birth_date is null or death_date >= birth_date)
);
create unique index people_user_unique on public.people (user_id) where user_id is not null;
create index people_family_idx on public.people (family_id);
create index people_user_idx on public.people (user_id);

create table public.relationships (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  kind public.relationship_kind not null,
  from_person uuid not null references public.people (id) on delete cascade, -- madre/padre o pareja A
  to_person uuid not null references public.people (id) on delete cascade,   -- hijo/a o pareja B
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint relationships_no_self check (from_person <> to_person),
  unique (kind, from_person, to_person)
);
create index relationships_family_idx on public.relationships (family_id);
create index relationships_from_idx on public.relationships (from_person);
create index relationships_to_idx on public.relationships (to_person);

-- Personas concretas autorizadas a ver un recurso con audiencia "selected"
create table public.audience_members (
  family_id uuid not null references public.families (id) on delete cascade,
  resource_type text not null check (resource_type in ('post', 'recording', 'album_item')),
  resource_id uuid not null,
  person_id uuid not null references public.people (id) on delete cascade,
  primary key (resource_type, resource_id, person_id)
);
create index audience_members_person_idx on public.audience_members (person_id);

create table public.album_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  owner_user uuid not null references public.profiles (id) on delete cascade,
  owner_person uuid references public.people (id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  description text check (char_length(description) <= 4000),
  occurred_on date,
  kind public.media_kind not null default 'image',
  storage_path text,
  mime text,
  size_bytes bigint,
  audience public.audience_level not null default 'family',
  created_at timestamptz not null default now(),
  check (kind = 'note' or storage_path is not null)
);
create index album_items_family_idx on public.album_items (family_id, occurred_on desc nulls last, created_at desc);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  author_user uuid not null references public.profiles (id) on delete cascade,
  author_person uuid references public.people (id) on delete set null,
  kind public.post_kind not null default 'post',
  body text not null default '' check (char_length(body) <= 5000),
  audience public.audience_level not null default 'family',
  related_person uuid references public.people (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (char_length(body) > 0 or kind = 'album')
);
create index posts_family_idx on public.posts (family_id, created_at desc);

create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  storage_path text not null,
  kind public.media_kind not null check (kind in ('image', 'video')),
  mime text,
  size_bytes bigint,
  sort int not null default 0
);
create index post_media_post_idx on public.post_media (post_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  author_user uuid not null references public.profiles (id) on delete cascade,
  author_person uuid references public.people (id) on delete set null,
  body text not null check (char_length(body) between 1 and 2000),
  parent_id uuid references public.comments (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index comments_post_idx on public.comments (post_id, created_at);

create table public.reactions (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null check (char_length(emoji) <= 8),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.recordings (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  owner_user uuid not null references public.profiles (id) on delete cascade,
  owner_person uuid references public.people (id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  description text check (char_length(description) <= 4000),
  chapter text,
  storage_path text not null,
  mime text,
  size_bytes bigint,
  duration_seconds numeric(8, 1) not null default 0,
  recorded_on date not null default current_date,
  audience public.audience_level not null default 'family',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index recordings_family_idx on public.recordings (family_id, created_at desc);

create table public.recording_photos (
  id uuid primary key default gen_random_uuid(),
  recording_id uuid not null references public.recordings (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  storage_path text not null,
  sort int not null default 0
);
create index recording_photos_recording_idx on public.recording_photos (recording_id);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  kind public.conversation_kind not null default 'direct',
  title text check (char_length(title) <= 120),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index conversation_participants_user_idx on public.conversation_participants (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 4000),
  attachment_path text,
  attachment_kind public.media_kind,
  attachment_mime text,
  attachment_name text,
  created_at timestamptz not null default now(),
  check (char_length(body) > 0 or attachment_path is not null)
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  title text not null,
  body text,
  link text,
  actor_person uuid references public.people (id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  family_id uuid references public.families (id) on delete set null,
  person_id uuid references public.people (id) on delete set null,
  type public.request_type not null,
  message text check (char_length(message) <= 2000),
  status text not null default 'pending' check (status in ('pending', 'completed', 'rejected')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Funciones de contexto (security definer para evitar recursión en RLS)
-- ---------------------------------------------------------------------------
create or replace function public.is_family_member(p_family uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.family_members fm
    where fm.family_id = p_family and fm.user_id = auth.uid()
  );
$$;

create or replace function public.is_family_admin(p_family uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.family_members fm
    where fm.family_id = p_family and fm.user_id = auth.uid() and fm.role = 'admin'
  );
$$;

create or replace function public.my_person_id(p_family uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.people
  where family_id = p_family and user_id = auth.uid()
  limit 1;
$$;

create or replace function public.is_person_self(p_person uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.people p where p.id = p_person and p.user_id = auth.uid()
  );
$$;

create or replace function public.is_resource_owner(p_type text, p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case p_type
    when 'post' then exists (select 1 from public.posts where id = p_id and author_user = auth.uid())
    when 'recording' then exists (select 1 from public.recordings where id = p_id and owner_user = auth.uid())
    when 'album_item' then exists (select 1 from public.album_items where id = p_id and owner_user = auth.uid())
    else false
  end;
$$;

create or replace function public.can_view_audience(
  p_family uuid,
  p_audience public.audience_level,
  p_type text,
  p_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when auth.uid() is null then false
    when not public.is_family_member(p_family) then false
    when p_audience = 'family' then true
    when public.is_resource_owner(p_type, p_id) then true
    when p_audience = 'only_me' then false
    when p_audience = 'selected' then exists (
      select 1
      from public.audience_members am
      join public.people pe on pe.id = am.person_id
      where am.resource_type = p_type
        and am.resource_id = p_id
        and pe.user_id = auth.uid()
        and pe.family_id = p_family
    )
    else false
  end;
$$;

create or replace function public.can_view_post(p_post uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select public.can_view_audience(p.family_id, p.audience, 'post', p.id)
    from public.posts p where p.id = p_post
  ), false);
$$;

create or replace function public.can_view_recording(p_recording uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select public.can_view_audience(r.family_id, r.audience, 'recording', r.id)
    from public.recordings r where r.id = p_recording
  ), false);
$$;

create or replace function public.can_view_album_item(p_item uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select public.can_view_audience(a.family_id, a.audience, 'album_item', a.id)
    from public.album_items a where a.id = p_item
  ), false);
$$;

create or replace function public.is_conversation_participant(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_participants cp
    where cp.conversation_id = p_conversation and cp.user_id = auth.uid()
  );
$$;

-- ¿Puedo escribir en esta conversación?
--   · debo ser participante
--   · en conversaciones directas, la otra persona debe aceptar mensajes
create or replace function public.can_send_message(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1 from public.conversation_participants cp
      where cp.conversation_id = p_conversation and cp.user_id = auth.uid()
    )
    and exists (
      select 1 from public.conversations c
      where c.id = p_conversation
        and (
          c.kind = 'group'
          or not exists (
            select 1
            from public.conversation_participants other
            left join public.people pe
              on pe.user_id = other.user_id and pe.family_id = c.family_id
            where other.conversation_id = c.id
              and other.user_id <> auth.uid()
              and pe.allow_messages = false
          )
        )
    );
$$;

-- Extrae el family_id de la primera carpeta de una ruta de Storage (sin lanzar error)
create or replace function public.storage_family_id(p_name text)
returns uuid
language plpgsql
immutable
security definer
set search_path = ''
as $$
declare
  v text := split_part(p_name, '/', 1);
begin
  if v ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return v::uuid;
  end if;
  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Vista pública de personas con enmascarado de campos según privacidad
-- (security_invoker: la RLS de `people` sigue aplicándose)
-- ---------------------------------------------------------------------------
create view public.people_visible
with (security_invoker = true) as
select
  p.id,
  p.family_id,
  p.user_id,
  case
    when public.is_person_self(p.id) then p.first_name
    when p.participation = 'none' then 'Perfil reservado'
    else p.first_name
  end as first_name,
  case
    when public.is_person_self(p.id) then p.last_name
    when p.participation = 'full' and p.show_last_name then p.last_name
    else null
  end as last_name,
  case
    when public.is_person_self(p.id) or p.participation = 'full' then p.nickname
    else null
  end as nickname,
  case
    when public.is_person_self(p.id) or p.participation = 'full' then p.gender
    else null
  end as gender,
  case
    when public.is_person_self(p.id) or p.participation = 'full' then p.birth_date
    else null
  end as birth_date,
  case
    when public.is_person_self(p.id) or p.participation = 'full' then p.death_date
    else null
  end as death_date,
  case
    when public.is_person_self(p.id) or (p.participation = 'full' and p.show_location) then p.city
    else null
  end as city,
  case
    when public.is_person_self(p.id) or (p.participation = 'full' and p.show_location) then p.country
    else null
  end as country,
  case
    when public.is_person_self(p.id) or p.participation = 'full' then p.bio
    else null
  end as bio,
  case
    when public.is_person_self(p.id) or (p.participation = 'full' and p.show_phone) then p.phone
    else null
  end as phone,
  case
    when public.is_person_self(p.id) or (p.participation = 'full' and p.show_social) then p.social_links
    else '[]'::jsonb
  end as social_links,
  case
    when public.is_person_self(p.id) then p.avatar_path
    when p.show_avatar and p.participation in ('full', 'photo_name') then p.avatar_path
    else null
  end as avatar_path,
  p.allow_messages,
  p.allow_profile_edits,
  case when public.is_person_self(p.id) then p.participation else null end as participation,
  case when public.is_person_self(p.id) then p.show_avatar else null end as show_avatar,
  case when public.is_person_self(p.id) then p.show_last_name else null end as show_last_name,
  case when public.is_person_self(p.id) then p.show_phone else null end as show_phone,
  case when public.is_person_self(p.id) then p.show_location else null end as show_location,
  case when public.is_person_self(p.id) then p.show_social else null end as show_social,
  case when public.is_person_self(p.id) then p.photos_audience else null end as photos_audience,
  case when public.is_person_self(p.id) then p.posts_audience else null end as posts_audience,
  case when public.is_person_self(p.id) then p.recordings_audience else null end as recordings_audience,
  p.created_at,
  p.updated_at,
  p.created_by
from public.people p;

-- ---------------------------------------------------------------------------
-- Trigger: protección de privacidad y de la cuenta vinculada
-- Los administradores NO pueden cambiar las preferencias de privacidad ajenas.
-- ---------------------------------------------------------------------------
create or replace function public.protect_people_privacy()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_self boolean := (auth.uid() is not null);
  v_is_self boolean := (old.user_id is not null and old.user_id = auth.uid());
  v_claiming boolean := (tg_op = 'UPDATE' and old.user_id is null and new.user_id = auth.uid());
begin
  -- Contexto de sistema / service_role: sin restricciones
  if not v_self then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Una ficha creada para otra persona nace con la privacidad más protectora
    if new.user_id is null or new.user_id <> auth.uid() then
      new.participation := 'name_only';
      new.show_avatar := true;
      new.show_last_name := false;
      new.show_phone := false;
      new.show_location := false;
      new.show_social := false;
      new.photos_audience := 'family';
      new.posts_audience := 'family';
      new.recordings_audience := 'family';
      new.allow_messages := false;
      new.allow_profile_edits := false;
    end if;
    return new;
  end if;

  -- UPDATE
  if new.user_id is distinct from old.user_id then
    if new.user_id is not null and new.user_id <> auth.uid() then
      raise exception 'Solo la propia persona puede vincular su cuenta a una ficha';
    end if;
    if old.user_id is not null and old.user_id <> auth.uid() then
      raise exception 'No puedes modificar la cuenta vinculada de otra persona';
    end if;
  end if;

  if not v_is_self and not v_claiming then
    if new.participation is distinct from old.participation
      or new.show_avatar is distinct from old.show_avatar
      or new.show_last_name is distinct from old.show_last_name
      or new.show_phone is distinct from old.show_phone
      or new.show_location is distinct from old.show_location
      or new.show_social is distinct from old.show_social
      or new.photos_audience is distinct from old.photos_audience
      or new.posts_audience is distinct from old.posts_audience
      or new.recordings_audience is distinct from old.recordings_audience
      or new.allow_messages is distinct from old.allow_messages
      or new.allow_profile_edits is distinct from old.allow_profile_edits
    then
      raise exception 'Las preferencias de privacidad solo puede modificarlas la propia persona';
    end if;
    -- Quien edita una ficha ajena (aunque tenga permiso) no puede apropiarse de la cuenta
    if new.user_id is distinct from old.user_id and new.user_id is not null then
      raise exception 'No puedes vincular esta ficha a tu cuenta';
    end if;
  end if;

  return new;
end;
$$;

create trigger people_privacy_guard
  before insert or update on public.people
  for each row execute function public.protect_people_privacy();

create trigger people_touch_updated_at
  before update on public.people
  for each row execute function public.touch_updated_at();

create trigger posts_touch_updated_at
  before update on public.posts
  for each row execute function public.touch_updated_at();

create trigger recordings_touch_updated_at
  before update on public.recordings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Trigger: validar relaciones (misma familia, sin ciclos)
-- ---------------------------------------------------------------------------
create or replace function public.validate_relationship()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_from_family uuid;
  v_to_family uuid;
begin
  select family_id into v_from_family from public.people where id = new.from_person;
  select family_id into v_to_family from public.people where id = new.to_person;

  if v_from_family is null or v_to_family is null
     or v_from_family <> v_to_family or v_from_family <> new.family_id then
    raise exception 'Las dos personas deben pertenecer a la misma familia';
  end if;

  if new.kind = 'parent' then
    if new.from_person = new.to_person then
      raise exception 'Una persona no puede ser su propio familiar';
    end if;
    -- ¿new.to_person es antepasado de new.from_person? → ciclo
    if exists (
      with recursive ancestors as (
        select r.from_person as id
        from public.relationships r
        where r.kind = 'parent' and r.to_person = new.from_person
        union
        select r.from_person
        from public.relationships r
        join ancestors a on r.to_person = a.id
        where r.kind = 'parent'
      )
      select 1 from ancestors where id = new.to_person
    ) then
      raise exception 'Esta relación crearía un ciclo en el árbol genealógico';
    end if;
  end if;

  return new;
end;
$$;

create trigger relationships_validate
  before insert or update on public.relationships
  for each row execute function public.validate_relationship();

-- ---------------------------------------------------------------------------
-- Trigger: alta automática de perfil al registrarse
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Trigger: si se crea una familia directamente, quien la crea es admin
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_family()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.family_members (family_id, user_id, role)
    values (new.id, new.created_by, 'admin')
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger on_family_created
  after insert on public.families
  for each row execute function public.handle_new_family();

-- ---------------------------------------------------------------------------
-- Triggers de notificaciones
-- ---------------------------------------------------------------------------
create or replace function public.display_name_of(p_person uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(nullif(trim(p.first_name || ' ' || coalesce(p.last_name, '')), ''), 'Un familiar')
  from public.people p where p.id = p_person
  union all
  select 'Un familiar'
  limit 1;
$$;

create or replace function public.notify_on_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_post record;
begin
  select p.author_user, p.id, p.family_id into v_post from public.posts p where p.id = new.post_id;
  if v_post.author_user is null or v_post.author_user = new.author_user then
    return new;
  end if;
  insert into public.notifications (user_id, kind, title, body, link, actor_person)
  values (
    v_post.author_user,
    'comment',
    public.display_name_of(new.author_person) || ' comentó en tu publicación',
    left(new.body, 160),
    '/app/muro#post-' || new.post_id,
    new.author_person
  );
  return new;
end;
$$;

create trigger comments_notify
  after insert on public.comments
  for each row execute function public.notify_on_comment();

create or replace function public.notify_on_reaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_post record;
  v_person uuid;
begin
  select p.author_user, p.id into v_post from public.posts p where p.id = new.post_id;
  if v_post.author_user is null or v_post.author_user = new.user_id then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    return new;
  end if;
  select pe.id into v_person from public.people pe
  where pe.user_id = new.user_id and pe.family_id = (select family_id from public.posts where id = new.post_id)
  limit 1;
  insert into public.notifications (user_id, kind, title, body, link, actor_person)
  values (
    v_post.author_user,
    'reaction',
    public.display_name_of(v_person) || ' reaccionó con ' || new.emoji,
    null,
    '/app/muro#post-' || new.post_id,
    v_person
  );
  return new;
end;
$$;

create trigger reactions_notify
  after insert on public.reactions
  for each row execute function public.notify_on_reaction();

create or replace function public.notify_on_post()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.audience <> 'family' then
    return new;
  end if;
  insert into public.notifications (user_id, kind, title, body, link, actor_person)
  select fm.user_id, 'post',
         public.display_name_of(new.author_person) || ' compartió algo en el muro',
         nullif(left(new.body, 160), ''),
         '/app/muro#post-' || new.id,
         new.author_person
  from public.family_members fm
  where fm.family_id = new.family_id and fm.user_id <> new.author_user;
  return new;
end;
$$;

create trigger posts_notify
  after insert on public.posts
  for each row execute function public.notify_on_post();

create or replace function public.notify_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conv record;
  v_person uuid;
begin
  select c.kind, c.title, c.family_id into v_conv from public.conversations c where c.id = new.conversation_id;
  select pe.id into v_person from public.people pe
  where pe.user_id = new.sender_id and pe.family_id = new.family_id limit 1;

  insert into public.notifications (user_id, kind, title, body, link, actor_person)
  select cp.user_id, 'message',
         case when v_conv.kind = 'group'
           then public.display_name_of(v_person) || ' escribió en ' || coalesce(v_conv.title, 'el grupo')
           else public.display_name_of(v_person) || ' te envió un mensaje'
         end,
         left(coalesce(nullif(new.body, ''), 'Te envió un archivo'), 160),
         '/app/mensajes/' || new.conversation_id,
         v_person
  from public.conversation_participants cp
  where cp.conversation_id = new.conversation_id and cp.user_id <> new.sender_id;
  return new;
end;
$$;

create trigger messages_notify
  after insert on public.messages
  for each row execute function public.notify_on_message();

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.people_visible to authenticated;
grant all on all tables in schema public to service_role;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
