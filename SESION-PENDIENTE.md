# RAÍCES · Sesión pendiente (cierre del 19 de diciembre de 2026)

Documento de traspaso para retomar mañana. Todo lo indicado como verificado se comprobó
realmente al cerrar la sesión (build, Git, copias de seguridad y restauración de prueba).

---

## 1. Estado actual del proyecto

- **Repositorio**: `/Users/david/Desktop/RAICES` — rama `main`.
- **Último commit local**: `943c07e` «Ilustraciones propias, avatares ilustrados, recuperación de contraseña y muestra pop pastel».
  - `origin/main` sigue en `046ced6`: hay **1 commit local sin subir**. **No se ha hecho `git push`** (pendiente de autorización).
- **Árbol de trabajo**: limpio (los respaldos están en `backups/`, ignorados por Git).
- **Build de producción**: `npm run build` correcto (22 páginas). `npm run typecheck` sin errores.
- **Servidor web**: hay un `next start` escuchando en `http://localhost:3000` (también accesible por LAN). Si se reinicia el Mac, arrancarlo con `npx next start -p 3000 -H 0.0.0.0`.
- **Stack local**: Supabase CLI + Docker sobre Colima (`aarch64`), proyecto `RAICES`.

## 2. Cambios realizados hoy

### 2.1 Muestra de la nueva dirección artística (sesión de hoy)
Se preparó una muestra de validación de **6 ilustraciones** con la nueva dirección
«ilustración editorial vectorial · pop suave · colores pastel etéreos», sin tocar la app,
la base de datos, migraciones, fotos ni datos familiares:

- Kit nuevo: `scripts/illustrations-pop.mjs` (paleta pastel: lavanda `#DCD5F4`, rosa empolvado `#F4DCE5`, melocotón `#F5DCCB`, menta `#D6E9DF`, azul cielo `#D8E7F2`, amarillo mantequilla `#F4EDC9`, verde salvia `#CBDACD`, crema `#F6F1E8`; tinta suavizada `#544750`).
- Generador: `scripts/generate-pop-samples.mjs` (`npm run illustrations:pop`).
- Salida en `public/ilustraciones/muestra-pop/`:
  - `pop-01-retrato-mujer.svg`, `pop-02-retrato-mayor.svg`, `pop-03-pareja.svg`,
    `pop-04-hermanos.svg`, `pop-05-padres-hijos.svg`,
    `pop-06-familia-multigeneracional.svg` (portada 4:5, 1000×1250, tres generaciones).
  - `hoja-de-contactos.html` y `hoja-de-contactos.png` (incluye recortes circulares a 72/44/28 px).
- La biblioteca **actual** de la app (`public/ilustraciones/` y `public/avatars/`) sigue siendo la versión anterior: no se sustituyó nada a la espera de validación.

### 2.2 Cambios acumulados de sesiones anteriores (incluidos en el commit de hoy)
- Sustitución de fotografías de stock por ilustraciones vectoriales editoriales propias (portada, bienvenida, familias y álbum de demostración) y eliminación de las 5 fotos de `public/images/`.
- Biblioteca de 20 avatares ilustrados (`public/avatars/`, `src/lib/avatar-catalog.ts`, `src/components/avatar-picker.tsx`), con migración `0007_illustrated_avatars.sql` y helper `src/lib/avatars.ts`.
- Soporte de `illustration_key` para medios de demostración (migración `0008_media_illustrations.sql`, `src/lib/illustrations.ts`).
- Recuperación de contraseña con plantilla propia (`supabase/templates/recovery.html`, `supabase/config.jsonc`) y callback por `token_hash` en `src/app/auth/callback/route.ts`.
- Pruebas y documentación: `scripts/e2e-auth.mjs`, `scripts/e2e-avatars.mjs`, cambios en `scripts/e2e.mjs`, `scripts/e2e-fixes.mjs`, `scripts/security-check.mjs`, `scripts/seed.mjs`, `package.json`, `README.md`.
- `.gitignore`: añadida la carpeta `backups/` para que ningún respaldo pueda entrar en Git.

## 3. Problemas que siguen pendientes

1. **Validación de la nueva dirección artística** «pop suave / pastel etéreo». Falta tu visto bueno (o ajustes) sobre `public/ilustraciones/muestra-pop/`.
2. **Recuperación del árbol genealógico original**: no recuperado (ver sección 6).
3. **Registros de prueba en la base de datos**: las suites E2E y de seguridad crean usuarios y datos de prueba que siguen ahí (no se han borrado sin autorización):
   - `Familia Herrera`: 18 personas (15 de la semilla + altas de pruebas) y vínculos/invitaciones extra.
   - Familias de prueba: `Familia Roles mxtlg9l3`, `Familia Avatares mxtldlai`, `Familia Avatares mxtlewj0`, `Familia Prueba mxtlhng6`, `Familia Avatares mxtljzdw`, `Familia Temporal`.
   - Usuarios de prueba `@raices.test` (unos 11) además de las cuentas demo.
   - Limpieza pendiente y solo con tu autorización.
4. **Cambio de contraseña de `vebaixa@gmail.com`**: la cuenta existe y está confirmada; el flujo de recuperación (Mailpit local) está operativo, pero la contraseña definitiva la fijas tú desde `/recuperar`.
5. **Commit sin subir**: `git push` pendiente de autorización expresa.
6. **Créditos**: la página `/creditos` ya describe las ilustraciones propias; los archivos de `seed-assets/credits.json` (licencias de las antiguas fotos de ejemplo) siguen en el repo como histórico, aunque ya no se muestran en la interfaz.

## 4. Estado de Supabase

- **Stack local en marcha** (contenedores `supabase_*_RAICES` activos; detenidos solo los servicios opcionales: studio, edge_runtime, analytics, vector).
  - API: `http://127.0.0.1:54321` · Postgres: `127.0.0.1:54322` · Mailpit: `http://127.0.0.1:54324`.
- **Migraciones aplicadas**: `0001` a `0008` (incluidas `0007_illustrated_avatars.sql` y `0008_media_illustrations.sql`).
- **Tamaño de la base**: 14 MB.
- **Tablas principales (conteo verificado antes del respaldo)**:
  - `public.people` 33 · `public.families` 8 · `public.family_members` 14 · `public.relationships` 32
  - `public.album_items` 12 · `public.album_people` 23 · `public.recordings` 7 · `public.recording_photos` 4
  - `public.posts` 5 · `public.comments` 8 · `public.messages` 11 · `public.notifications` 57
  - `public.profiles` 17 · `public.family_invites` 11
  - `auth.users` 17 · `auth.identities` 17
  - `storage.objects` 21 · `storage.buckets` 1
- **No se ejecutó** `supabase db reset`, ni migraciones destructivas, ni `npm run seed`. No se borraron volúmenes Docker ni archivos de Storage.

## 5. Estado de la autenticación

- Usuarios en `auth.users`: **17** (5 cuentas demo: `demo@`, `carlos@`, `carmen@`, `rosa@`, `maria@` en `@raices.app`; `vebaixa@gmail.com`; y ~11 usuarios de pruebas `@raices.test`).
- `vebaixa@gmail.com`: existe, correo confirmado, pertenece como **admin** a `Familia Galan` (1 persona, 0 vínculos). Es la cuenta recreada tras el incidente del reset; el árbol original no está en esa familia.
- **Recuperación de contraseña**: plantilla `supabase/templates/recovery.html` con enlace `token_hash` a `/auth/callback` (funciona entre navegadores); en local todos los correos llegan a Mailpit (`http://127.0.0.1:54324`), no se envía SMTP externo. Probado con `npm run e2e:auth` (17/17).
- **Correo**: no hay SMTP externo configurado; cualquier recuperación/confirmación en local se lee en Mailpit.
- El resto de comprobaciones de la sesión de ayer pasaron sobre el build de producción: `security:check` 61/61, `e2e` 44/44, `e2e:fixes` 76/76, `e2e:avatars` 56/56, `e2e:auth` 17/17, `tour` y `tour:mobile`.

## 6. Situación del árbol genealógico original

- **Sigue sin recuperar.** El reset de base de datos del 18/12/2026 destruyó la cuenta original y con ella la familia/árbol que había creado `vebaixa@gmail.com`.
- Hoy la cuenta está recreada y existe `Familia Galan` con 1 persona y 0 vínculos; el árbol original **no está** en la base actual.
- En el proyecto y en el escritorio **no había copias de seguridad anteriores al reset**; las copias creadas hoy son posteriores, así que protegen el estado actual y no permiten recuperar el árbol perdido.
- **Nada de lo hecho hoy dificulta la recuperación**: no se ha reseteado la base, no se ha ejecutado la semilla, no se han borrado usuarios, fotos ni archivos.
- Para recuperarlo hará falta información externa: datos/fotos que conserves, o una copia antigua del volumen Docker / Time Machine / disco de otra máquina. Cuando tengas esa información, se puede reconstruir creando de nuevo las personas y relaciones (o restaurando una copia antigua en una base aparte para comparar), sin tocar la base actual.

## 7. Copias de seguridad disponibles

Creadas al cerrar la sesión, con marca de tiempo y **sin sobrescribir ninguna anterior**
(la carpeta `backups/` está ignorada por Git):

| Archivo | Contenido | Tamaño | SHA-256 |
| --- | --- | --- | --- |
| `backups/db/raices-postgres-20261219-002650.dump` | Volcado completo de PostgreSQL (formato custom, `pg_dump -Fc`) | 644 KB | `92b889408c8419247d0aa3a77316f335088803e4e732bee6c4e0539b24c89640` |
| `backups/storage/raices-storage-20261219-002650.tar.gz` | Volumen Docker de Storage (fotos, audios y archivos de la app) | 97 MB | `80425f7fef244f512f1417eaaf5fed5a8bb392d93b79934ddc322fc0bcafc738` |

Verificación realizada:
- **Restauración real de prueba** del `.dump` en una base temporal `raices_restore_check` dentro del mismo contenedor: se restauraron todas las tablas y conteos coincidentes con el origen (`people` 33, `families` 8, `family_members` 14, `relationships` 32, `album_items` 12, `recordings` 7, `profiles` 17, `auth.users` 17, `storage.objects` 21, etc.), 70 políticas RLS y 36 funciones del esquema `public`. Solo hubo 3 errores esperados en objetos internos de Supabase (`realtime.list_changes` y permisos de `vault.secrets`), ajenos a los datos de la app. La base temporal se eliminó después.
- **Archivo de Storage**: `gzip -t` correcto; 987 archivos bajo `raices/`.
- **No se ha sobrescrito** ninguna copia previa (no existía ninguna).

Restauración futura (nunca sobre la base viva sin parar la app y hacer antes otra copia):
```bash
# Base de datos (primero a una base temporal para comparar)
docker exec -i supabase_db_RAICES createdb -U postgres raices_restore_test
docker exec -i supabase_db_RAICES pg_restore -U postgres -d raices_restore_test \
  --no-owner --no-privileges < backups/db/raices-postgres-20261219-002650.dump
# Storage (descomprimir en un volumen nuevo, no encima del actual)
docker run --rm -v supabase_storage_RAICES:/v -v "$PWD/backups/storage:/b" alpine \
  tar xzf /b/raices-storage-20261219-002650.tar.gz -C /v
```

## 8. Próximos pasos recomendados

1. Revisar `public/ilustraciones/muestra-pop/hoja-de-contactos.png` y validar (o pedir ajustes de) la dirección artística pop pastel.
2. Si se aprueba: extender `scripts/illustrations-pop.mjs` a toda la colección (retratos, pareja, hermanos, padres e hijos, abuelos y nietos, familias multigeneracionales, escenas de álbum, portada y 20 avatares 1000×1000), regenerar y sustituir las ilustraciones de la app; después `npm run build` y suites E2E/seguridad.
3. Retomar el árbol genealógico original: reunir la información/fotos o localizar una copia anterior al reset; nunca usar `supabase db reset` ni `npm run seed` sobre los datos actuales.
4. Fijar la contraseña de `vebaixa@gmail.com` desde `/recuperar` (correo en Mailpit local).
5. Decidir si se limpian los datos/usuarios de prueba de las suites E2E (hoy permanecen; requiere autorización y respaldo previo, ya disponible).
6. Autorizar o no el `git push` del commit `943c07e` a `origin/main`.
7. Al retomar, comprobar que el stack sigue arriba (`docker ps`, `npx supabase status`) y que el servidor de `:3000` responde.
