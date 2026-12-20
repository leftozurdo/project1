-- ============================================================================
-- RAÍCES · 0009 · Publicaciones solo con multimedia
-- ----------------------------------------------------------------------------
-- La restricción `char_length(body) > 0 or kind = 'album'` impedía guardar
-- publicaciones con foto/vídeo y sin texto (kind 'post', 'memory' o 'birthday').
-- La regla «cuerpo o al menos un archivo» ya la valida la interfaz
-- (src/components/wall/wall-feed.tsx). Se elimina solo esa restricción; el
-- límite de longitud del cuerpo (posts_body_check) se mantiene.
-- ============================================================================

alter table public.posts drop constraint if exists posts_check;
