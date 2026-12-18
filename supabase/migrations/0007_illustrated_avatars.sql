-- ============================================================================
-- RAÍCES · 0007 · Avatares ilustrados
-- ----------------------------------------------------------------------------
-- Cada persona puede elegir una ilustración de la biblioteca de RAÍCES como
-- avatar. La fotografía personal (`avatar_path`) no se toca: se conserva para
-- poder alternar entre ilustración y fotografía sin volver a subirla.
--
-- Privacidad: `people_visible` enmascara la ilustración exactamente igual que
-- la fotografía (solo la propia persona o quien tenga permitido mostrar avatar).
-- ============================================================================

alter table public.people add column if not exists avatar_illustration text;

alter table public.people drop constraint if exists people_avatar_illustration_check;
alter table public.people
  add constraint people_avatar_illustration_check
  check (avatar_illustration is null or avatar_illustration ~ '^[a-z0-9-]{2,40}$');

create or replace view public.people_visible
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
  p.created_by,
  -- Nuevas columnas al final (CREATE OR REPLACE VIEW solo admite añadir al final)
  case
    when public.is_person_self(p.id) then p.avatar_illustration
    when p.show_avatar and p.participation in ('full', 'photo_name') then p.avatar_illustration
    else null
  end as avatar_illustration
from public.people p;
