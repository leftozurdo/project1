# RAÍCES

**Plataforma digital privada para conectar familias y conservar su historia.**

> «Cada familia tiene una historia. Cada persona decide cómo quiere formar parte de ella.»

RAÍCES no es solo un árbol genealógico: es un espacio privado donde una familia comparte su presente (muro, mensajes, fotos), conserva su pasado (árbol, álbum, fichas) y transmite su historia a las generaciones futuras (grabaciones de voz). La participación es **voluntaria** y cada persona decide, campo a campo, qué se muestra de ella.

Aplicación web real y navegable construida con **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + Supabase (PostgreSQL, Auth, Storage, Realtime)**. La estética (paleta crema/salvia/bosque, tipografía Fraunces + Inter, tarjetas suaves, fotografía grande) está aplicada en toda la interfaz, con especial cuidado en móvil.

---

## 1. Puesta en marcha en local (5 minutos)

### Requisitos

| Herramienta | Versión usada | Notas |
|---|---|---|
| Node.js | 26.15 (sirve ≥ 20.9) | `node -v` |
| npm | 11+ | incluido con Node |
| Supabase CLI | 3.7.0 | `brew install supabase/tap/supabase` |
| Motor de contenedores | Docker Desktop o Colima | En macOS sin Docker Desktop: `brew install colima docker && colima start --cpu 4 --memory 6 --disk 30` |

### Paso a paso

```bash
cd RAICES
npm install

# 1. Motor de contenedores (si no lo tienes ya arrancado)
colima start --cpu 4 --memory 6 --disk 30        # o abre Docker Desktop

# 2. Levantar Supabase local (la primera vez descarga imágenes)
supabase start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor

# 3. Crear .env.local con las claves del stack local
(supabase status -o env 2>/dev/null \
  | grep -E "^(ANON_KEY|SERVICE_ROLE_KEY|API_URL)=" \
  | sed -e 's/^ANON_KEY=/NEXT_PUBLIC_SUPABASE_ANON_KEY=/' \
        -e 's/^API_URL=/NEXT_PUBLIC_SUPABASE_URL=/' \
        -e 's/^SERVICE_ROLE_KEY=/SUPABASE_SERVICE_ROLE_KEY=/' \
  | tr -d '"'
  echo 'NEXT_PUBLIC_SITE_URL=http://localhost:3000'
  echo 'NEXT_PUBLIC_SHOW_DEMO_HINT=true') > .env.local

# 4. Aplicar migraciones y cargar la familia de demostración
supabase db reset      # aplica supabase/migrations/0001…0005 (base limpia)
npm run seed           # carga la «Familia Herrera» con datos y audios reales

# 5. Arrancar
npm run dev            # http://localhost:3000
```

> Si ya tenías Supabase local arrancado de antes y solo quieres aplicar migraciones nuevas sin borrar datos: `supabase migration up`.

### Acceso de demostración

| Cuenta | Correo | Contraseña | Papel |
|---|---|---|---|
| Lucía (principal) | `demo@raices.app` | `raices-demo` | Administradora, perfil completo |
| Carlos | `carlos@raices.app` | `raices-demo` | Vive en Buenos Aires, perfil completo |
| Carmen | `carmen@raices.app` | `raices-demo` | Abuela, graba historias |
| Rosa | `rosa@raices.app` | `raices-demo` | Tía abuela en Argentina |
| María | `maria@raices.app` | `raices-demo` | Solo «foto y nombre» (`photo_name`) |

- Código de invitación de la familia Herrera: **`HERRERA1`**
- Los ajustes de privacidad se prueban bien entrando con dos cuentas en ventanas distintas.
- Buzón de correo local (Mailpit, captura los enlaces de recuperación de contraseña): <http://127.0.0.1:54324>

### Empezar sin datos de demostración

No ejecutes `npm run seed`. Entra en `/registro`, crea tu cuenta y en `/bienvenida` crea una familia nueva o únete con un código. La app funciona igual con datos reales.

### Notas del stack local

- `supabase/config.jsonc` fija `site_url = http://localhost:3000`.
- La confirmación de correo está desactivada en local (`enable_confirmations: false`) para agilizar las pruebas; en producción se recomienda activarla (el flujo ya está implementado en `/auth/callback`).
- La semilla es **idempotente**: `npm run seed` elimina la familia Herrera anterior, sus archivos y la vuelve a crear. Guarda su estado en `scripts/.seed-state.json` (ignorado por git).
- Para ver el panel de Supabase Studio en local: `supabase start` sin excluir `studio` (las demás opciones de exclusión se pueden mantener).

---

## 2. Scripts disponibles

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo en `http://localhost:3000` |
| `npm run build` | Build de producción (incluye comprobación de tipos) |
| `npm start` | Sirve el build de producción en el puerto 3000 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run seed` | Carga/recarga la familia de demostración (necesita `SUPABASE_SERVICE_ROLE_KEY` en `.env.local`) |
| `npm run security:check` | 61 comprobaciones de RLS, privacidad, invitations, parentesco, avatares y Storage con la clave anónima y sesiones reales |
| `npm run e2e` | 42 comprobaciones funcionales de extremo a extremo (Playwright, incluida grabación de voz con micrófono simulado) |
| `npm run e2e:fixes` | 76 comprobaciones de parentesco (madre/padre/edición/BD) e invitaciones por enlace (crear, WhatsApp, aceptar desde otro usuario, caducar, revocar). Verifica también directamente en Postgres |
| `npm run e2e:avatars` | 56 comprobaciones de la biblioteca de avatares ilustrados (SVG, valores por defecto, consistencia en todas las pantallas, alternar ilustración/fotografía sin perder la foto) |
| `npm run e2e:voice` | Prueba aislada de la grabación de voz |
| `npm run e2e:auth` | 17 comprobaciones de autenticación: registro, login, sesión persistente, recuperación de contraseña entre navegadores (token_hash), cambio de contraseña, enlaces inválidos/caducados y login demo con perfil |
| `npm run avatars` | Regenera los 20 SVG de `public/avatars/` y el catálogo `src/lib/avatar-catalog.ts` a partir de `scripts/avatars-library.mjs` |
| `npm run illustrations` | Regenera la biblioteca editorial de `public/ilustraciones/` (portada, bienvenida, familias y álbum) y su hoja de contactos |
| `npm run tour` | Recorrido visual por todas las secciones en escritorio; capturas y errores de consola |
| `npm run tour:mobile` | Igual en viewport móvil 390×844, barra inferior, menú «Más» y ficha del árbol |

**Para las pruebas con navegador** hace falta Chromium de Playwright (una sola vez):

```bash
npx playwright install chromium
```

Las pruebas `e2e` y `tour*` necesitan el servidor en marcha (`npm run dev` o `npm start`) y la semilla cargada. `e2e` crea cuentas y familias de prueba con correos `@raices.test`; si quieres dejar la base como nueva: `supabase db reset && npm run seed`.

---

## 3. Qué incluye la aplicación

### Secciones (rutas)

| Sección | Ruta | Qué permite |
|---|---|---|
| Inicio | `/app` | Resumen de la familia, próximo cumpleaños, últimos recuerdos, voces, atajos y guía de primeros pasos para familias nuevas |
| Árbol genealógico | `/app/arbol` | Árbol interactivo por generaciones con zoom, arrastre, búsqueda, ficha rápida, alta de familiares y edición de relaciones (padres, hijos, parejas), con detección de ciclos |
| Ficha de persona | `/app/arbol/[id]` | Perfil según lo autorizado: foto, datos, biografía, botones de llamar/mensaje/redes solo si están permitidos, familia directa, sus voces y sus fotos |
| Mi familia | `/app/familia` | Directorio de todas las personas del árbol (con o sin cuenta), cuentas activas y gestión de roles; panel de invitación para administradores |
| Nuestro Muro | `/app/muro` | Publicaciones con texto, fotos o vídeos; tipos (compartir, recuerdo, felicitación, álbum); 6 reacciones (❤️ 🥰 😂 👏 🤗 🎂), comentarios con respuestas, audiencias por publicación y tiempo real |
| Mensajes | `/app/mensajes`, `/app/mensajes/[id]` | Conversaciones privadas y grupos, con fotos/vídeos, emojis, no leídos, bloqueo por `allow_messages` y tiempo real |
| Mi voz, mi historia | `/app/voz`, `/app/voz/[id]` | Grabadora real (grabar, pausar, continuar, finalizar, escuchar antes de guardar, volver a grabar), título, descripción, capítulos, fotos asociadas, audiencia, descarga del audio original, «Preguntas para recordar» y capítulos sugeridos |
| Álbum de recuerdos | `/app/album` | Galería masonry con fotos, vídeos, PDF y recuerdos escritos; fechas, descripciones, personas relacionadas, filtros, audiencias y descarga |
| Mi perfil | `/app/perfil` | Edición de la propia ficha (foto, nombre, apodo, fechas, ciudad, biografía, teléfono, enlaces). Si la cuenta no tiene ficha, permite reclamar una existente o crearla |
| Configuración y privacidad | `/app/privacidad` | Participación, qué se muestra, audiencias por defecto, mensajes, edición del perfil, contraseña, exportación JSON, solicitudes de eliminación, eliminación de cuenta y panel de solicitudes para administradores |

Rutas públicas: `/` (landing), `/entrar`, `/registro`, `/recuperar`, `/restablecer`, `/invitacion/[token]` (bienvenida a una invitación familiar), `/privacidad` (política de privacidad), `/creditos` (créditos de las imágenes de ejemplo).
Rutas de onboarding: `/bienvenida` (crear familia, unirse con código, reclamar ficha y elegir grado de participación).

### Parentesco en el árbol

Cada vínculo guarda su propio **rol explícito**, independiente del género de la persona:

- Relaciones de filiación (`kind = 'parent'`, de madre/padre a hijo/a): `role` es `mother`, `father` o `parent` (sin especificar).
- Relaciones de pareja (`kind = 'partner'`): `role = 'partner'`.
- El género (`people.gender`) es un dato de identidad y solo decide palabras como «abuela/abuelo», «hija/hijo»; si no está especificado se usan formas neutras («hijo/a», «abuelo/a»).

Se puede crear un familiar como **madre**, **padre**, **hijo/a** o **pareja** desde el diálogo «Añadir un familiar» (al añadir un hijo/a se elige además qué es la otra persona: madre, padre o sin especificar). El parentesco de cualquier vínculo existente se corrige en **«Editar relaciones»** (desde la ficha en el árbol o desde la ficha completa de la persona) sin borrar ni recrear a nadie; el cambio actualiza solo esa relación y se refleja al instante en el árbol, el directorio y las fichas. Pueden corregirlo quien creó la relación, la persona implicada y los administradores de la familia.

Al editar una ficha, el formulario carga la fila completa de `people` (aunque la vista `people_visible` enmascare datos de fichas con privacidad mínima) para no mostrar valores vacíos ni sobrescribirlos al guardar.

### Invitaciones por enlace

Desde **Mi familia** (solo administradores) se genera un **enlace único** `https://tu-dominio/invitacion/<token>` (token aleatorio de 64 caracteres hexadecimales):

- **Caducidad** configurable (1, 7, 14 o 30 días; por defecto 14).
- **Compartir por WhatsApp** (`wa.me` con el enlace y el nombre de la familia), **compartir** con el menú del sistema y **copiar enlace**.
- **Revocar** en cualquier momento; el enlace deja de funcionar al instante.
- **Sin duplicados**: pedir otro enlace abierto devuelve el mismo mientras siga activo; solo puede haber un enlace abierto activo por familia y uno por correo.
- Invitaciones opcionales **asociadas a un correo**: solo esa cuenta puede aceptarlas.
- Página de bienvenida propia (`/invitacion/[token]`) que muestra la familia y quién invita (solo si el enlace está vigente), y ofrece **crear cuenta** o **iniciar sesión** conservando el destino.
- Al aceptar, el usuario queda **unido a la familia correcta** y continúa eligiendo si ya tenía ficha en el árbol o crea la suya, y su grado de participación.
- Un enlace usado no se puede reutilizar; caducado, revocado o inexistente muestran un mensaje claro sin revelar datos de la familia.
- El **código manual** de 8 caracteres se mantiene como alternativa (para dictarlo por teléfono) y ahora se puede **renovar** desde la interfaz, invalidando el anterior.

La validación vive en el servidor: `get_invite_preview(token)` (llamable sin sesión y solo devuelve nombre de familia, quién invita, rol, caducidad y estado), `create_family_invite(...)` y `accept_family_invite(token)` (security definer, con comprobación de caducidad, revocación, uso previo y correo asociado). La tabla `family_invites` sigue siendo ilegible para anónimos y miembros no administradores.

### Identidad visual: biblioteca de avatares ilustrados

Las fichas familiares ya no usan fotografías de relleno: cada persona sin fotografía (o que prefiere no mostrar la suya) tiene un **retrato ilustrado** de una biblioteca propia de RAÍCES.

**Dirección artística oficial:** ilustración vectorial editorial contemporánea, estilo cómic minimalista, elegante y cálido. 20 retratos SVG de 1000×1000 px, de cintura hacia arriba, con trazo cálido (#43332B), formas geométricas suaves y redondeadas y paleta pastel (terracota, coral suave, mostaza, verde salvia, azul grisáceo, crema y rosa empolvado), fondos planos con formas orgánicas y expresiones amables. Sin fotografías, sin stock, sin 3D ni estética infantil. Todos los personajes comparten el mismo lenguaje visual y cada uno tiene identidad propia: edad, tono de piel, peinado, gafas, barba, ropa y rasgos diferentes.

| Clave | Personaje | Rasgos distintivos |
| --- | --- | --- |
| `lucia` | Melena ondulada | Adulta, piel clara, melena castaña ondulada, pendientes de aro, jersey verde bosque |
| `maria` | Rizos oscuros | Adulta, piel morena, rizos negros recogidos, blusa crema |
| `valentina` | Rubia con pecas | Adulta, piel porcelana, melena rubia lisa, pecas, camisa azul empolvado |
| `elena` | Pelo corto con gafas | Adulta, piel cálida, pixie castaño, gafas rectangulares, cuello alto salvia |
| `clara` | Adolescente con coleta | Adolescente, piel tostada, coleta negra alta, sudadera lila |
| `carlos` | Barba corta | Adulto, piel cálida, pelo castaño con raya al lado, barba corta, jersey pizarra |
| `diego` | Gafas redondas | Adulto, piel clara, rizos cortos, gafas redondas, cárdigan arena |
| `samuel` | Rizos y barba | Adulto, piel profunda, rizos cortos negros, barba completa, camisa oliva |
| `hugo` | Adolescente de pelo claro | Adolescente, piel porcelana, pelo arena despeinado, pecas, camiseta mostaza |
| `olivia` | Niña con trenzas | Niña, piel cálida, dos trenzas con coletas, camiseta rosa |
| `mateo` | Niño de pelo revuelto | Niño, piel clara, pelo castaño revuelto, sudadera menta |
| `martin` | Niño con gafas | Niño, piel tostada, pelo negro con raya, gafas redondas, camiseta verde |
| `emma` | Niña pelirroja | Niña, piel porcelana, coletas pelirrojas, pecas, vestido salvia |
| `carmen` | Abuela con gafas | Mayor, piel porcelana, media melena plateada, gafas redondas, cárdigan terracota |
| `manuel` | Abuelo con bigote | Mayor, piel cálida, pelo corto gris, bigote, camisa azul empolvado |
| `antonio` | Anciano de barba blanca | Mayor, piel clara, pelo corto blanco, barba blanca, cárdigan oliva |
| `remedios` | Anciana con moño | Mayor, piel cálida, moño blanco, perlas, blusa lila |
| `rosa` | Abuela de rizos | Mayor, piel tostada, rizos grises, pendientes de aro, jersey mostaza |
| `jorge` | Abuelo calvo con barba | Mayor, piel tostada, calvo con pelo lateral gris, barba corta, jersey salvia |
| `amara` | Anciana de pelo blanco | Mayor, piel profunda, media melena blanca, gafas rectangulares, camisa rosa empolvado |

Puedes ver la hoja de contactos completa en `public/avatars/contact-sheet.html` (o en `/avatars/contact-sheet.html` con el servidor en marcha).

**Cómo se elige el avatar de cada persona** (`resolveAvatarUrl` en `src/lib/avatars.ts`):
1. Perfil reservado («no participar») → sin avatar (se mantiene el icono de perfil reservado).
2. Ilustración elegida por la persona (y visible según su privacidad) → esa ilustración.
3. Fotografía personal subida (y visible según su privacidad) → esa fotografía.
4. Si no hay fotografía visible → **ilustración genérica por defecto**, estable para cada persona (se calcula a partir de su `id`, repartiendo entre los 20 personajes). Las fichas nuevas la reciben automáticamente, sin escribir nada en la base de datos.

**Privacidad intacta:** la vista `people_visible` enmascara `avatar_illustration` exactamente con la misma regla que `avatar_path` (solo la propia persona o quienes tengan permitido ver su avatar). Cuando la privacidad no permite mostrar la foto ni la ilustración elegida, el resto ve una ilustración genérica, nunca la fotografía ni el avatar personal. No se ha tocado la RLS ni los triggers de privacidad. Las fotografías personales existentes **no se borran**: al subir una foto se guarda en `avatar_path` y se limpia la preferencia de ilustración; al elegir una ilustración se conserva `avatar_path` para poder volver a la foto sin volver a subirla.

**En la interfaz:**
- **Mi perfil**: botones «Subir fotografía» y «Elegir ilustración» (abre la biblioteca de 20 personajes), etiqueta de modo («Ilustración · …», «Tu fotografía», «Ilustración automática»), «Usar mi fotografía» para alternar sin perder la foto y «Volver a la ilustración automática» / «Quitar fotografía».
- **Consistencia**: el avatar resuelto se calcula en el servidor (`getFamilyContext` y `getShellData`) y se usa en árbol genealógico, fichas, directorio de Mi familia, muro y comentarios, mensajes, Mi voz, álbum, inicio, barra lateral y en la bienvenida de invitación (con un grupo decorativo de ilustraciones). Los recortes son circulares (`rounded-full`) y los SVG escalan sin deformarse ni pixelarse.
- **Semilla**: las 15 personas de la familia Herrera usan ilustraciones de la biblioteca; las antiguas fotos de relleno de `seed-assets/avatars/` ya no se usan como avatar (los archivos siguen ahí y las fotos del álbum se mantienen).

**Generador:** `scripts/illustrations-editorial.mjs` es el kit común (personajes, ropa, peinados, gafas, barbas, paleta y trazo). Sobre él, `scripts/avatars-library.mjs` define los 20 retratos y `npm run avatars` escribe `public/avatars/<clave>.svg`, regenera `src/lib/avatar-catalog.ts` y la hoja de contactos. `src/components/avatar-picker.tsx` es el selector reutilizable.

### Ilustraciones editoriales de la interfaz

Toda la interfaz usa ilustraciones vectoriales propias: **no queda ninguna fotografía de stock en la web ni en los datos de demostración**.

- **Portada:** ilustración multigeneracional `public/ilustraciones/hero-familia.svg` (1000×1250, 4:5) en el arco principal; `familias/abuelos-nietos.svg` en la polaroid y `familias/padres-hijos.svg` en la sección del Muro.
- **Bienvenida/entrar:** `public/ilustraciones/bienvenida-familia.svg` en el panel lateral, con la cita en una tarjeta verde.
- **Colección de familias** (`public/ilustraciones/familias/`): retratos individuales, pareja, familia pequeña, familia numerosa, abuelos con nietos, padres e hijos y hermanos. La muestra de validación inicial sigue en `public/ilustraciones/muestra/`.
- **Álbum de demostración** (`public/ilustraciones/album/`): 10 ilustraciones propias que sustituyen a las fotos de relleno en el álbum, el muro, las fotos de grabaciones y las miniaturas del inicio. Se resuelven con la columna opcional `illustration_key` (migración `0008_media_illustrations.sql`) y `src/lib/illustrations.ts`: si `illustration_key` existe se sirve `/ilustraciones/album/<clave>.svg`; si no (fotos personales), se usa la URL firmada de Storage. **Las fotos originales (de ejemplo y personales) siguen intactas en Storage y en `storage_path`; no se borra ningún archivo ni álbum.** Las subidas nuevas de usuarios no llevan `illustration_key` y se muestran como siempre.
- **Hoja de contactos:** `public/ilustraciones/hoja-de-contactos.html` y `public/avatars/contact-sheet.html`.

### Privacidad y participación voluntaria

- Grados de participación por persona: **perfil completo**, **solo foto y nombre**, **solo nombre y parentesco**, **no participar** (el resto ve «Perfil reservado»).
- Controles independientes: mostrar/ocultar foto, apellidos, teléfono, ubicación y redes; quién ve fotos, publicaciones y grabaciones (familia / personas concretas / solo yo); aceptar mensajes; permitir que la familia edite el perfil.
- La privacidad se aplica **en la base de datos**, no solo en la interfaz:
  - La vista `people_visible` enmascara los campos en el servidor según quién consulta.
  - Un trigger (`protect_people_privacy`) impide que cualquier otra persona —incluidos administradores— cambie los ajustes de privacidad o la cuenta vinculada de una ficha.
  - Cada publicación, grabación y recuerdo del álbum tiene su propia audiencia (`family`, `selected`, `only_me`) validada por RLS con `audience_members`.
  - Las políticas de Storage comprueban la audiencia del recurso antes de firmar una URL: un miembro de la familia no puede firmar el audio «solo yo» de otra persona.
  - Una persona puede aparecer en el árbol sin tener cuenta (ficha con privacidad mínima: solo nombre y parentesco); si más adelante se registra, puede reclamar su ficha.
- Derechos: exportación JSON desde la interfaz, solicitud de eliminación de datos sin borrar la cuenta, eliminación inmediata de cuenta y datos (la ficha queda como «Perfil reservado»), y solicitudes de retirada de fichas sin cuenta.

### Arquitectura

```
RAICES/
├── src/
│   ├── app/                      # Rutas Next.js (App Router)
│   │   ├── page.tsx              # Landing pública
│   │   ├── (auth)/               # Entrar, registro, recuperar, restablecer + server actions
│   │   ├── auth/callback/        # Intercambio de código de Supabase Auth (email)
│   │   ├── bienvenida/           # Onboarding (crear/unirse familia, reclamar ficha, participación)
│   │   ├── invitacion/[token]/   # Bienvenida y aceptación de una invitación por enlace
│   │   ├── app/                  # Zona privada (shell + secciones)
│   │   ├── privacidad/           # Política de privacidad pública
│   │   └── creditos/             # Créditos de imágenes de ejemplo
│   ├── components/               # UI reutilizable: ui/ (botones, diálogos, tabs…), tree/, wall/, voice/, album/, messages/, family/, profile/, settings/
│   ├── lib/
│   │   ├── supabase/             # Clientes browser/server, middleware de sesión
│   │   ├── data.ts               # Contexto de familia activa y URLs firmadas
│   │   ├── genealogy.ts          # Layout del árbol, generaciones, etiquetas de parentesco
│   │   ├── social.ts             # Carga del muro (medios firmados, comentarios, reacciones)
│   │   ├── messaging.ts          # Conversaciones y mensajes
│   │   ├── storage.ts            # Subida y descarga a Storage
│   │   ├── constants.ts          # Reacciones, capítulos, preguntas, textos de privacidad
│   │   ├── types.ts              # Tipos de datos
│   │   └── utils.ts              # Fechas, duraciones, cumpleaños…
│   └── middleware.ts             # Refresco de sesión y protección de /app
├── supabase/
│   ├── config.jsonc              # Configuración del stack local
│   └── migrations/
│       ├── 0001_schema.sql       # Tablas, tipos, funciones, vista people_visible, triggers
│       ├── 0002_rls.sql          # Row Level Security en todas las tablas
│       ├── 0003_functions_storage_realtime.sql  # RPCs, bucket privado, Realtime, salvaguardas
│       ├── 0004_album_people.sql # Personas relacionadas con cada recuerdo
│       ├── 0005_storage_audience.sql # Storage sometido a la audiencia de cada recurso
│       ├── 0006_relationship_roles_and_invites.sql # Roles de parentesco e invitaciones por enlace
│       ├── 0007_illustrated_avatars.sql # Avatares ilustrados (avatar_illustration en people_visible)
│       └── 0008_media_illustrations.sql # illustration_key en album_items, post_media y recording_photos
├── scripts/                      # seed, comprobaciones de seguridad, e2e y recorridos visuales
├── supabase/templates/           # plantilla de correo de recuperación (enlace token_hash)
├── seed-assets/                  # Imágenes, audios (voz sintetizada) y créditos de la demo
└── public/images/                # Imágenes de la landing
```

**Tablas principales:** `profiles`, `families`, `family_members`, `family_invites`, `people`, `relationships`, `audience_members`, `posts`, `post_media`, `comments`, `reactions`, `album_items`, `album_people`, `recordings`, `recording_photos`, `conversations`, `conversation_participants`, `messages`, `notifications`, `privacy_requests`.

**RPCs (security definer):** `create_family`, `join_family`, `claim_person`, `start_direct_conversation`, `create_group_conversation`, `mark_conversation_read`, `delete_my_account`, `get_invite_preview`, `create_family_invite`, `accept_family_invite`, `regenerate_family_code`.

**Almacenamiento:** bucket privado `raices` (100 MB, tipos MIME permitidos: imágenes, vídeos, audios y PDF). Rutas `{family_id}/{categoria}/{uuid}.{ext}`; las URLs se sirven firmadas y caducan en 1 hora.

**Tiempo real:** tablas `posts`, `comments`, `reactions`, `messages`, `notifications`, `recordings`, `album_items`, `people` y `relationships` publicadas en `supabase_realtime`; el muro, las notificaciones y las conversaciones se actualizan sin recargar.

---

## 4. Pasar a Supabase Cloud (producción)

La app no necesita cambios de código: solo apuntar a un proyecto de Supabase y aplicar las migraciones.

1. Crea un proyecto en <https://supabase.com> (región cercana a tus usuarios).
2. Enlaza y empuja el esquema (pide la contraseña de la base de datos):
   ```bash
   supabase link --project-ref <TU_PROJECT_REF>
   supabase db push
   ```
   Esto crea tablas, RLS, triggers, funciones, el bucket `raices` con sus políticas y publica las tablas en Realtime.
3. **Authentication → URL Configuration**:
   - *Site URL*: `https://tu-dominio`.
   - *Redirect URLs*: añade `https://tu-dominio/auth/callback`.
   - Recomendado: activar *Confirm email* y configurar **SMTP propio** (Auth → Emails) para confirmaciones y recuperación de contraseña.
4. **Project Settings → API**: copia `Project URL` y `anon public key` a las variables de entorno del hosting:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   NEXT_PUBLIC_SITE_URL=https://tu-dominio
   ```
   `SUPABASE_SERVICE_ROLE_KEY` solo hace falta para ejecutar `npm run seed` contra ese proyecto; **no debe definirse en el hosting ni exponerse nunca en el cliente**. En producción no definas `NEXT_PUBLIC_SHOW_DEMO_HINT`.
5. Despliega el proyecto Next.js (por ejemplo Vercel) con esas variables y ejecuta el build (`npm run build`).

> No apliques la semilla de demostración en un proyecto real salvo que quieras datos de ejemplo: crea cuentas con contraseñas conocidas (`raices-demo`).

---

## 5. Verificación

La última revisión completa (sobre build de producción) arrojó:

- `npm run typecheck`: sin errores.
- `npm run build`: correcto, 22 páginas generadas.
- `npm run security:check`: **61/61** comprobaciones superadas (incluye invitaciones: tokens, preview anónima mínima, caducidad, revocación, correo asociado, no duplicados, roles de administrador; parentesco: solo quien puede editar; y avatares: la ilustración elegida se enmascara igual que la foto y la base de datos rechaza claves inválidas).
- `npm run e2e`: **44/44** comprobaciones superadas (registro y familia nueva, muro con reacciones y comentarios, árbol con alta y relaciones, grabación de voz completa con subida a Storage y descarga, álbum con foto y recuerdo escrito, mensajes directos y grupales, unirse con código, privacidad en acción —incluido que el avatar personal de María deja de verse y se sustituye por una ilustración genérica cuando elige «solo nombre y parentesco»—, recuperación de contraseña).
- `npm run e2e:fixes`: **76/76** comprobaciones superadas (madre/padre con género sin especificar, edición de ficha y de parentesco sin efectos colaterales, persistencia tras recargar, BD verificada; invitación creada, WhatsApp, portapapeles, sin duplicados, abierta en móvil por un segundo usuario, registro e inicio de sesión, aceptación, caducidad, revocación, correo asociado).
- `npm run e2e:avatars`: **56/56** comprobaciones superadas (20 SVG únicos servidos correctamente, ilustración automática en fichas nuevas, consistencia en árbol/ficha/directorio/muro/comentarios/mensajes/voz/álbum/inicio, cambio de ilustración visible para el resto, subida de fotografía real a Storage, alternar ilustración ↔ fotografía conservando la foto y sin borrar archivos, invitación con ilustraciones y sin desbordes en 390 px).
- `npm run e2e:auth`: **17/17** comprobaciones superadas (registro, login, sesión persistente, correo de recuperación en Mailpit con enlace `token_hash`, apertura en otro navegador, nueva contraseña, rechazo de la anterior, avisos de enlace inválido/caducado y login demo con Mi perfil).
- `npm run tour` y `npm run tour:mobile`: todas las secciones responden `200`, sin errores de consola ni desbordamiento horizontal en 1440 px y 390 px.

### Limitaciones conocidas (honestas)

- La interfaz trabaja con **una familia activa por cuenta** (el esquema admite varias pertenencias). Si una cuenta con familia activa acepta una invitación a otra familia, se une a ella pero su espacio activo sigue siendo el primero (se le indica en pantalla).
- En el árbol, una persona con dos parejas simultáneas se agrupa visualmente solo con la primera; el resto de relaciones se conservan y se ven en su ficha y en el editor de relaciones.
- Las notificaciones son **in-app** (campana con tiempo real); no se envían push ni correos desde la aplicación. La única fuente de correo es Supabase Auth (confirmación, recuperación).
- Las invitaciones por correo no se envían automáticamente: se genera un código de un solo uso y se comparte por WhatsApp, correo o enlace.
- La exportación JSON no incluye los archivos binarios (fotos, audios); cada grabación y cada recuerdo se descargan individualmente desde la propia app.
- La eliminación de cuenta es inmediata e irreversible (borra también publicaciones, grabaciones, fotos y mensajes del usuario).
- Si se cambia el tipo de contenido de un archivo (p. ej. HEIC de iPhone no soportado por todos los navegadores), puede requerirse convertirlo antes de subirlo.
- El micrófono exige contexto seguro: `https://` o `localhost`.

---

## 6. Créditos

Las fotografías de la landing y de la familia de demostración proceden de Wikimedia Commons y se usan como ejemplo con sus licencias originales; el detalle está en `/creditos` y en `seed-assets/credits.json`. Las grabaciones de voz de la demo se generaron con la voz sintetizada del sistema (`say`) y `ffmpeg`. Las personas y familias de la demo son ficticias.

© 2026 RAÍCES