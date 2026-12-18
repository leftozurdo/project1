-- Ilustraciones editoriales propias para los recuerdos de ejemplo.
--
-- Columnas opcionales: si illustration_key está presente, la interfaz muestra
-- la ilustración vectorial servida desde /ilustraciones/album/<key>.svg.
-- Si está vacía, se sigue mostrando la fotografía firmada de Storage.
--
-- No se borra ningún archivo de Storage ni ninguna fila: las fotografías
-- originales de ejemplo (y por supuesto las personales) se conservan intactas
-- en storage_path. Solo cambia qué se muestra por defecto en la interfaz.

alter table public.album_items add column if not exists illustration_key text;
alter table public.post_media add column if not exists illustration_key text;
alter table public.recording_photos add column if not exists illustration_key text;

alter table public.album_items drop constraint if exists album_items_illustration_key_check;
alter table public.album_items add constraint album_items_illustration_key_check
  check (illustration_key is null or illustration_key ~ '^[a-z0-9-]+$');

alter table public.post_media drop constraint if exists post_media_illustration_key_check;
alter table public.post_media add constraint post_media_illustration_key_check
  check (illustration_key is null or illustration_key ~ '^[a-z0-9-]+$');

alter table public.recording_photos drop constraint if exists recording_photos_illustration_key_check;
alter table public.recording_photos add constraint recording_photos_illustration_key_check
  check (illustration_key is null or illustration_key ~ '^[a-z0-9-]+$');

-- Asignación de las ilustraciones a los recuerdos de la familia de demostración.
-- Solo coincide con rutas de la semilla: <uuid>/album/<archivo>.jpg.
update public.album_items
set illustration_key = case
  when storage_path ~ '^[0-9a-f-]{36}/album/familia-antigua-grupo\.jpg$' then 'grupo'
  when storage_path ~ '^[0-9a-f-]{36}/album/boda-antigua\.jpg$' then 'boda'
  when storage_path ~ '^[0-9a-f-]{36}/album/madre-bebe-1900\.jpg$' then 'remedios'
  when storage_path ~ '^[0-9a-f-]{36}/album/madre-con-bebe\.jpg$' then 'carmen-bebe'
  when storage_path ~ '^[0-9a-f-]{36}/album/madre-e-hijo\.jpg$' then 'molino'
  when storage_path ~ '^[0-9a-f-]{36}/album/madre-recien-nacido\.jpg$' then 'mateo'
  when storage_path ~ '^[0-9a-f-]{36}/album/pies-bebe\.jpg$' then 'pies'
  when storage_path ~ '^[0-9a-f-]{36}/album/abuela-con-nieta\.jpg$' then 'rosa-nieta'
  when storage_path ~ '^[0-9a-f-]{36}/album/madre-dos-hijos\.jpg$' then 'dos-hijos'
  else illustration_key
end
where illustration_key is null and storage_path is not null;

update public.post_media
set illustration_key = case
  when storage_path ~ '^[0-9a-f-]{36}/album/madre-bebe-bn\.jpg$' then 'madre-bebe'
  when storage_path ~ '^[0-9a-f-]{36}/album/madre-e-hijo\.jpg$' then 'molino'
  else illustration_key
end
where illustration_key is null;

update public.recording_photos
set illustration_key = case
  when storage_path ~ '^[0-9a-f-]{36}/album/familia-antigua-grupo\.jpg$' then 'grupo'
  when storage_path ~ '^[0-9a-f-]{36}/album/boda-antigua\.jpg$' then 'boda'
  when storage_path ~ '^[0-9a-f-]{36}/album/madre-bebe-1900\.jpg$' then 'remedios'
  when storage_path ~ '^[0-9a-f-]{36}/album/abuela-con-nieta\.jpg$' then 'rosa-nieta'
  else illustration_key
end
where illustration_key is null;
