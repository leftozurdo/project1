-- ============================================================================
-- RAÍCES · 0006 · Roles de parentesco e invitaciones por enlace
-- ----------------------------------------------------------------------------
-- 1) El parentesco deja de depender del género: cada relación padre/madre
--    guarda su propio rol ('mother' | 'father' | 'parent' | 'partner').
--    El género de la persona sigue siendo un dato de identidad independiente.
-- 2) Invitaciones con enlace: token largo no adivinable, caducidad,
--    revocación, sin duplicados activos y validación siempre en servidor.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) Rol explícito en las relaciones
-- ---------------------------------------------------------------------------
alter table public.relationships add column if not exists role text not null default 'parent';

-- Relleno inicial (solo como punto de partida; el rol se puede corregir después):
-- las relaciones existentes de filiación toman el rol según el género conocido
-- de quien es madre/padre; si no hay género, queda 'parent' (sin especificar).
update public.relationships r
   set role = case p.gender
                when 'female' then 'mother'
                when 'male' then 'father'
                else 'parent'
              end
  from public.people p
 where p.id = r.from_person
   and r.kind = 'parent'
   and r.role = 'parent';

update public.relationships set role = 'partner' where kind = 'partner';

alter table public.relationships drop constraint if exists relationships_role_check;
alter table public.relationships
  add constraint relationships_role_check check (
    (kind = 'parent' and role in ('mother', 'father', 'parent'))
    or (kind = 'partner' and role = 'partner')
  );

-- El trigger de validación normaliza el rol cuando no se indica (compatibilidad
-- con inserciones antiguas): pareja → 'partner'; filiación → 'parent'.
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
  if new.kind = 'partner' then
    new.role := 'partner';
  elsif new.role = 'partner' or new.role is null then
    new.role := 'parent';
  end if;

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

-- ---------------------------------------------------------------------------
-- 2) Invitaciones: token, caducidad, revocación y no duplicados
-- ---------------------------------------------------------------------------
alter table public.family_invites add column if not exists token text;
alter table public.family_invites add column if not exists label text check (char_length(label) <= 80);
alter table public.family_invites add column if not exists revoked_at timestamptz;

update public.family_invites
   set token = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
 where token is null;

alter table public.family_invites
  alter column token set default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''));
alter table public.family_invites alter column token set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'family_invites_token_key') then
    alter table public.family_invites add constraint family_invites_token_key unique (token);
  end if;
end $$;

alter table public.family_invites alter column expires_at set default (now() + interval '14 days');

-- Limpieza previa: si hubiera duplicados activos, se revoca el más antiguo.
with ranked as (
  select id, row_number() over (partition by family_id order by created_at desc) as rn
  from public.family_invites
  where email is null and accepted_at is null and revoked_at is null
)
update public.family_invites i set revoked_at = now()
  from ranked r where r.id = i.id and r.rn > 1;

with ranked as (
  select id, row_number() over (partition by family_id, lower(email) order by created_at desc) as rn
  from public.family_invites
  where email is not null and accepted_at is null and revoked_at is null
)
update public.family_invites i set revoked_at = now()
  from ranked r where r.id = i.id and r.rn > 1;

-- Un solo enlace abierto activo por familia y una sola invitación activa por correo
create unique index if not exists family_invites_one_open_idx
  on public.family_invites (family_id)
  where email is null and accepted_at is null and revoked_at is null;

create unique index if not exists family_invites_one_email_idx
  on public.family_invites (family_id, lower(email))
  where email is not null and accepted_at is null and revoked_at is null;

-- ---------------------------------------------------------------------------
-- 2.1) Vista pública mínima de una invitación (sin sesión, solo por token)
-- ---------------------------------------------------------------------------
create or replace function public.get_invite_preview(p_token text)
returns table (
  family_name text,
  inviter_name text,
  role public.family_role,
  expires_at timestamptz,
  status text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v record;
  v_status text;
begin
  if p_token is null or char_length(trim(p_token)) < 24 then
    return;
  end if;

  select i.id, i.family_id, i.role, i.expires_at, i.accepted_at, i.revoked_at, i.invited_by
    into v
  from public.family_invites i
  where i.token = trim(p_token);

  if not found then
    return;
  end if;

  v_status := case
    when v.accepted_at is not null then 'accepted'
    when v.expires_at is not null and v.expires_at <= now() then 'expired'
    when v.revoked_at is not null then 'revoked'
    else 'valid'
  end;

  if v_status = 'valid' then
    return query
      select f.name,
             coalesce(nullif(trim(p.display_name), ''), split_part(coalesce(p.email, ''), '@', 1), 'Un familiar'),
             v.role,
             v.expires_at,
             v_status
        from public.families f
        left join public.profiles p on p.id = v.invited_by
       where f.id = v.family_id;
  else
    -- Si no está vigente no se revela nada de la familia
    return query select null::text, null::text, v.role, v.expires_at, v_status;
  end if;
end;
$$;

revoke all on function public.get_invite_preview(text) from public;
grant execute on function public.get_invite_preview(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2.2) Crear (o reutilizar) una invitación. Solo administradores.
-- ---------------------------------------------------------------------------
create or replace function public.create_family_invite(
  p_family uuid,
  p_email text default null,
  p_expires_days integer default 14,
  p_label text default null
)
returns table (
  invite_id uuid,
  invite_token text,
  invite_code text,
  invite_email text,
  invite_expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_days integer := greatest(1, least(coalesce(p_expires_days, 14), 30));
  v_inv public.family_invites;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión';
  end if;
  if not public.is_family_admin(p_family) then
    raise exception 'Solo un administrador puede crear invitaciones';
  end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'El correo no parece válido';
  end if;

  -- Las invitaciones equivalentes caducadas sin usar se cierran para liberar el cupo
  -- (los índices únicos parciales solo permiten una activa por familia y por correo)
  update public.family_invites i
     set revoked_at = now()
   where i.family_id = p_family
     and i.accepted_at is null
     and i.revoked_at is null
     and i.expires_at is not null
     and i.expires_at <= now()
     and ((v_email is null and i.email is null) or (v_email is not null and lower(i.email) = v_email));

  -- Evitar duplicados: si ya hay una invitación activa equivalente, se devuelve esa
  select * into v_inv
    from public.family_invites i
   where i.family_id = p_family
     and i.accepted_at is null
     and i.revoked_at is null
     and (i.expires_at is null or i.expires_at > now())
     and ((v_email is null and i.email is null) or (v_email is not null and lower(i.email) = v_email))
   order by i.created_at desc
   limit 1;

  if not found then
    insert into public.family_invites (family_id, email, role, invited_by, expires_at, label)
    values (p_family, v_email, 'member', v_uid, now() + make_interval(days => v_days), nullif(trim(coalesce(p_label, '')), ''))
    returning * into v_inv;
  end if;

  return query
    select v_inv.id, v_inv.token, v_inv.code, v_inv.email, v_inv.expires_at;
end;
$$;

revoke all on function public.create_family_invite(uuid, text, integer, text) from public;
grant execute on function public.create_family_invite(uuid, text, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2.3) Aceptar una invitación por token (con sesión iniciada)
-- ---------------------------------------------------------------------------
create or replace function public.accept_family_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.family_invites;
  v_email text;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión';
  end if;

  select * into v_inv
    from public.family_invites i
   where i.token = trim(coalesce(p_token, ''))
   for update;

  if not found then
    raise exception 'La invitación no existe o no es válida';
  end if;
  if v_inv.revoked_at is not null then
    raise exception 'Esta invitación ha sido revocada';
  end if;
  if v_inv.accepted_at is not null then
    if v_inv.accepted_by = v_uid then
      return v_inv.family_id; -- ya la acepté yo: idempotente
    end if;
    raise exception 'Esta invitación ya se ha utilizado';
  end if;
  if v_inv.expires_at is not null and v_inv.expires_at <= now() then
    raise exception 'Esta invitación ha caducado';
  end if;

  if v_inv.email is not null then
    select lower(coalesce(p.email, '')) into v_email from public.profiles p where p.id = v_uid;
    if v_email is distinct from lower(v_inv.email) then
      raise exception 'Esta invitación es para otro correo electrónico';
    end if;
  end if;

  insert into public.family_members (family_id, user_id, role)
  values (v_inv.family_id, v_uid, v_inv.role)
  on conflict (family_id, user_id) do nothing;

  update public.family_invites
     set accepted_by = v_uid, accepted_at = now()
   where id = v_inv.id;

  return v_inv.family_id;
end;
$$;

revoke all on function public.accept_family_invite(text) from public;
grant execute on function public.accept_family_invite(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2.4) Unirse con código manual (8 caracteres). Se respeta revocación y correo.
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
  v_invite public.family_invites;
  v_family uuid;
  v_role public.family_role := 'member';
  v_email text;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión';
  end if;
  if v_code = '' then
    raise exception 'Introduce un código de invitación';
  end if;

  select * into v_invite
    from public.family_invites i
   where i.code = v_code
     and i.accepted_at is null
     and i.revoked_at is null
     and (i.expires_at is null or i.expires_at > now())
   limit 1;

  if found then
    if v_invite.email is not null then
      select lower(coalesce(p.email, '')) into v_email from public.profiles p where p.id = v_uid;
      if v_email is distinct from lower(v_invite.email) then
        raise exception 'Esta invitación es para otro correo electrónico';
      end if;
    end if;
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
-- 2.5) Regenerar el código manual de la familia (lo invalida para siempre)
-- ---------------------------------------------------------------------------
create or replace function public.regenerate_family_code(p_family uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión';
  end if;
  if not public.is_family_admin(p_family) then
    raise exception 'Solo un administrador puede cambiar el código';
  end if;
  loop
    v_code := public.generate_invite_code();
    exit when not exists (select 1 from public.families where invite_code = v_code)
          and not exists (select 1 from public.family_invites where code = v_code);
  end loop;
  update public.families set invite_code = v_code where id = p_family;
  return v_code;
end;
$$;

revoke all on function public.regenerate_family_code(uuid) from public;
grant execute on function public.regenerate_family_code(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3) Políticas de relaciones: la persona implicada también puede corregir su parentesco
--    (además de quien creó la relación y de los administradores de la familia)
-- ---------------------------------------------------------------------------
drop policy if exists "relationships_update_creator_or_admin" on public.relationships;
create policy "relationships_update_creator_or_admin" on public.relationships
  for update to authenticated
  using (
    public.is_family_member(family_id)
    and (
      created_by = auth.uid()
      or public.is_family_admin(family_id)
      or exists (
        select 1 from public.people p
        where p.user_id = auth.uid() and (p.id = relationships.from_person or p.id = relationships.to_person)
      )
    )
  )
  with check (
    public.is_family_member(family_id)
    and (
      created_by = auth.uid()
      or public.is_family_admin(family_id)
      or exists (
        select 1 from public.people p
        where p.user_id = auth.uid() and (p.id = relationships.from_person or p.id = relationships.to_person)
      )
    )
  );

drop policy if exists "relationships_delete_creator_or_admin" on public.relationships;
create policy "relationships_delete_creator_or_admin" on public.relationships
  for delete to authenticated
  using (
    public.is_family_member(family_id)
    and (
      created_by = auth.uid()
      or public.is_family_admin(family_id)
      or exists (
        select 1 from public.people p
        where p.user_id = auth.uid() and (p.id = relationships.from_person or p.id = relationships.to_person)
      )
    )
  );
