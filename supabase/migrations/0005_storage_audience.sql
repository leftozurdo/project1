-- ============================================================================
-- RAÍCES · 0005 · Endurecimiento de Storage: la lectura de archivos respeta
-- la audiencia de cada recurso (no solo la pertenencia a la familia)
-- ============================================================================

drop policy if exists "raices_select_family" on storage.objects;

create policy "raices_select_by_visibility" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'raices'
    and public.is_family_member(public.storage_family_id(name))
    and (
      -- Grabaciones de voz: solo quien puede ver la grabación según su audiencia
      name not like '%/voice/%'
      or exists (
        select 1 from public.recordings r
        where r.storage_path = name and public.can_view_recording(r.id)
      )
    )
    and (
      -- Fotos asociadas a grabaciones: misma regla que la grabación
      name not like '%/voice-photos/%'
      or exists (
        select 1 from public.recording_photos rp
        where rp.storage_path = name and public.can_view_recording(rp.recording_id)
      )
    )
    and (
      -- Álbum: la audiencia del recuerdo decide quién puede firmar la URL
      name not like '%/album/%'
      or exists (
        select 1 from public.album_items a
        where a.storage_path = name
          and public.can_view_audience(a.family_id, a.audience, 'album_item', a.id)
      )
    )
    and (
      -- Muro: solo quien puede ver la publicación
      name not like '%/wall/%'
      or exists (
        select 1 from public.post_media pm
        join public.posts p on p.id = pm.post_id
        where pm.storage_path = name
          and public.can_view_audience(p.family_id, p.audience, 'post', p.id)
      )
    )
    and (
      -- Chat: solo participantes de la conversación
      name not like '%/chat/%'
      or exists (
        select 1 from public.messages m
        where m.attachment_path = name
          and public.is_conversation_participant(m.conversation_id)
      )
    )
  );
