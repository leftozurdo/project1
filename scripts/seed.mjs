#!/usr/bin/env node
/**
 * Semilla de demostración de RAÍCES.
 *
 * Crea la «Familia Herrera» con cuatro generaciones, cinco cuentas de ejemplo,
 * publicaciones, álbum, grabaciones de voz, mensajes y notificaciones.
 *
 * Uso:  npm run seed       (necesita SUPABASE_SERVICE_ROLE_KEY en .env.local)
 *
 * Es idempotente: si vuelves a ejecutarlo, elimina la familia anterior y la recrea.
 * Las cuentas demo tienen la contraseña «raices-demo».
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = join(ROOT, "seed-assets");
const STATE_FILE = join(ROOT, "scripts", ".seed-state.json");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY. Ejecuta con: node --env-file=.env.local scripts/seed.mjs");
  process.exit(1);
}
const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const DEMO_PASSWORD = "raices-demo";
const now = Date.now();
const daysAgo = (d, h = 0) => new Date(now - d * 86400000 - h * 3600000).toISOString();

async function main() {
  console.log("→ Preparando familia de demostración…");

  // 1) Limpieza de ejecuciones anteriores
  const state = existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, "utf8")) : null;
  if (state?.storagePaths?.length) {
    await db.storage.from("raices").remove(state.storagePaths);
  }
  if (state?.familyId) {
    await db.from("families").delete().eq("id", state.familyId);
  }
  const { data: oldFamilies } = await db.from("families").select("id").eq("name", "Familia Herrera");
  for (const f of oldFamilies ?? []) await db.from("families").delete().eq("id", f.id);

  // 2) Usuarios demo
  const userSpecs = {
    lucia: { email: "demo@raices.app", name: "Lucía Herrera" },
    carlos: { email: "carlos@raices.app", name: "Carlos Herrera" },
    carmen: { email: "carmen@raices.app", name: "Carmen Navarro" },
    rosa: { email: "rosa@raices.app", name: "Rosa Herrera" },
    maria: { email: "maria@raices.app", name: "María Herrera" },
  };
  const users = {};
  const { data: listed } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  for (const [key, spec] of Object.entries(userSpecs)) {
    const existing = listed?.users?.find((u) => u.email === spec.email);
    if (existing) {
      users[key] = { id: existing.id, email: spec.email, name: spec.name };
      await db.auth.admin.updateUserById(existing.id, { password: DEMO_PASSWORD, user_metadata: { display_name: spec.name } });
    } else {
      const { data, error } = await db.auth.admin.createUser({
        email: spec.email,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: { display_name: spec.name },
      });
      if (error) throw error;
      users[key] = { id: data.user.id, email: spec.email, name: spec.name };
    }
  }
  for (const u of Object.values(users)) {
    await db.from("notifications").delete().eq("user_id", u.id);
    await db.from("privacy_requests").delete().eq("user_id", u.id);
  }
  console.log("  ✓ cuentas demo listas");

  // 3) Familia
  const { data: family, error: famError } = await db
    .from("families")
    .insert({
      name: "Familia Herrera",
      description: "Cuatro generaciones de los Herrera Navarro, entre Sevilla y Buenos Aires.",
      created_by: users.lucia.id,
      invite_code: "HERRERA1",
    })
    .select("*")
    .single();
  if (famError) throw famError;
  const fid = family.id;

  const memberships = [
    { family_id: fid, user_id: users.lucia.id, role: "admin" },
    { family_id: fid, user_id: users.carlos.id, role: "member" },
    { family_id: fid, user_id: users.carmen.id, role: "member" },
    { family_id: fid, user_id: users.rosa.id, role: "member" },
    { family_id: fid, user_id: users.maria.id, role: "member" },
  ];
  // El trigger `on_family_created` ya añadió a la creadora como admin: upsert idempotente
  const { error: memError } = await db.from("family_members").upsert(memberships, { onConflict: "family_id,user_id", ignoreDuplicates: true });
  if (memError) throw memError;

  const uploaded = [];
  async function upload(localRel, category, ext = "jpg", contentType = "image/jpeg") {
    const buf = readFileSync(join(ASSETS, localRel));
    const base = localRel.split("/").pop().replace(/\.(jpg|m4a)$/i, "");
    const path = `${fid}/${category}/${base}.${ext}`;
    const { error } = await db.storage.from("raices").upload(path, buf, { contentType, upsert: true });
    if (error) throw new Error(`Storage ${path}: ${error.message}`);
    uploaded.push(path);
    return { path, size: statSync(join(ASSETS, localRel)).size };
  }

  // 4) Avatares: las fichas de ejemplo usan la biblioteca de ilustraciones de Raíces.
  //    (Las antiguas fotos de relleno de seed-assets/avatars ya no se usan como avatar;
  //    no se borra ningún archivo y las fotografías personales de usuarios reales no se tocan.)
  const AVATAR_BY_KEY = {
    antonio: "antonio", remedios: "remedios", manuel: "manuel", carmen: "carmen", rosa: "rosa", jorge: "jorge",
    lucia: "lucia", carlos: "carlos", maria: "maria", valentina: "valentina", diego: "diego",
    olivia: "olivia", mateo: "mateo", martin: "martin", emma: "emma",
  };

  // 5) Personas
  const peopleSpecs = {
    antonio: {
      first_name: "Antonio", last_name: "Herrera Gil", gender: "male", birth_date: "1912-03-05", death_date: "1998-11-20",
      city: "Sevilla", country: "España", participation: "name_only",
      bio: "Albañil y aficionado a la guitarra. Construyó con sus manos la casa de la calle Olivos.",
      created_by: null,
    },
    remedios: {
      first_name: "Remedios", last_name: "Gil Mora", gender: "female", birth_date: "1915-08-15", death_date: "2004-02-02",
      city: "Sevilla", country: "España", participation: "name_only",
      nickname: "Reme", bio: "Cocinera incansable y la memoria de la familia. Guardaba cartas y fotografías en una caja de hojalata.",
      created_by: null,
    },
    manuel: {
      first_name: "Manuel", last_name: "Herrera Gil", gender: "male", birth_date: "1941-07-07", death_date: "2019-03-15",
      city: "Sevilla", country: "España", participation: "name_only", created_by: null,
      nickname: "El abuelo",
    },
    carmen: {
      first_name: "Carmen", last_name: "Ruiz", gender: "female", birth_date: "1946-12-22",
      city: "Sevilla", country: "España", phone: "+34 600 123 456",
      participation: "full", show_avatar: true, show_last_name: true, show_phone: false, show_location: true,
      show_social: true, allow_messages: true, allow_profile_edits: false, user_id: users.carmen.id, created_by: users.carmen.id,
      nickname: "La yaya", bio: "Maestra jubilada. Me enseñó a mi madre a hacer torrijas, y a mí me enseñó que las historias se cuentan en la cocina, con tiempo. Ahora grabo las mías para mis nietos.",
      social_links: [{ label: "Facebook", url: "https://facebook.com" }],
    },
    rosa: {
      first_name: "Rosa", last_name: "Herrera Gil", gender: "female", birth_date: "1944-01-30",
      city: "Buenos Aires", country: "Argentina",
      participation: "full", show_avatar: true, show_last_name: true, show_location: true, show_social: false, show_phone: false,
      allow_messages: true, user_id: users.rosa.id, created_by: users.rosa.id,
      nickname: "Tía Rosa", bio: "Me fui a Buenos Aires con 27 años y una maleta de cartón. Aquí formé mi vida, pero mi pueblo sigue estando en cada guiso de los domingos.",
      social_links: [],
    },
    jorge: {
      first_name: "Jorge", last_name: "Herrera Gil", gender: "male", birth_date: "1948-09-12",
      city: "Sevilla", country: "España", participation: "none", allow_messages: false, created_by: null,
      show_avatar: false, show_last_name: false,
    },
    lucia: {
      first_name: "Lucía", last_name: "Herrera Navarro", nickname: "Lu", gender: "female", birth_date: "1987-04-09",
      city: "Madrid", country: "España", phone: "+34 600 987 654",
      participation: "full", show_avatar: true, show_last_name: true, show_phone: true, show_location: true, show_social: true,
      allow_messages: true, allow_profile_edits: true, user_id: users.lucia.id, created_by: users.lucia.id,
      bio: "La pequeña de los Herrera Navarro. Arquitecta en Madrid, madre de Olivia y Mateo. Guardiana oficial de las fotos del cajón de la abuela.",
      social_links: [{ label: "LinkedIn", url: "https://linkedin.com" }, { label: "Instagram", url: "https://instagram.com" }],
    },
    carlos: {
      first_name: "Carlos", last_name: "Herrera Navarro", gender: "male", birth_date: "1984-02-14",
      city: "Buenos Aires", country: "Argentina", participation: "full", show_avatar: true, show_last_name: true, show_phone: false,
      show_location: true, show_social: false, allow_messages: true, user_id: users.carlos.id, created_by: users.carlos.id,
      nickname: "Charly", bio: "Viví unos años con la tía Rosa en Buenos Aires y allí conocí a Valentina. Ahora somos cuatro. (Y sí, hablo con acento argentino.)",
      social_links: [],
    },
    maria: {
      first_name: "María", last_name: "Herrera Navarro", gender: "female", birth_date: "1990-06-03",
      city: "Sevilla", country: "España", participation: "photo_name",
      show_avatar: true, show_last_name: false, show_location: false, allow_messages: true, user_id: users.maria.id, created_by: users.maria.id,
      nickname: "Mari", bio: "Solo quiero que me reconocáis en las fotos.", social_links: [],
    },
    valentina: {
      first_name: "Valentina", last_name: "Ruiz", gender: "female", birth_date: "1986-05-21", city: "Buenos Aires",
      country: "Argentina", participation: "name_only", allow_messages: false, created_by: users.carlos.id, show_avatar: false,
    },
    diego: {
      first_name: "Diego", last_name: "Sanz", gender: "male", birth_date: "1985-10-11", city: "Madrid", country: "España",
      participation: "name_only", allow_messages: false, created_by: users.lucia.id, show_avatar: false,
    },
    olivia: {
      first_name: "Olivia", last_name: "Sanz Herrera", gender: "female", birth_date: "2015-09-02", city: "Madrid", country: "España",
      participation: "name_only", allow_messages: false, created_by: users.lucia.id, show_avatar: false,
    },
    mateo: {
      first_name: "Mateo", last_name: "Sanz Herrera", gender: "male", birth_date: "2019-05-18", city: "Madrid", country: "España",
      participation: "name_only", allow_messages: false, created_by: users.lucia.id, show_avatar: false,
    },
    martin: {
      first_name: "Martín", last_name: "Herrera Ruiz", gender: "male", birth_date: "2016-03-27", city: "Buenos Aires",
      country: "Argentina", participation: "name_only", allow_messages: false, created_by: users.carlos.id, show_avatar: false,
    },
    emma: {
      first_name: "Emma", last_name: "Herrera Ruiz", gender: "female", birth_date: "2019-11-04", city: "Buenos Aires",
      country: "Argentina", participation: "name_only", allow_messages: false, created_by: users.carlos.id, show_avatar: false,
    },
  };

  const P = {};
  for (const [key, spec] of Object.entries(peopleSpecs)) {
    const row = {
      family_id: fid,
      social_links: [],
      show_avatar: true, show_last_name: true, show_phone: false, show_location: false, show_social: false,
      allow_messages: false, allow_profile_edits: false,
      ...spec,
      avatar_illustration: AVATAR_BY_KEY[key] ?? null,
    };
    const { data, error } = await db.from("people").insert(row).select("id").single();
    if (error) throw new Error(`people ${key}: ${error.message}`);
    P[key] = data.id;
  }
  console.log(`  ✓ ${Object.keys(P).length} personas`);

  // 6) Relaciones
  const rels = [
    ["partner", "antonio", "remedios"],
    ["parent", "antonio", "manuel"], ["parent", "remedios", "manuel"],
    ["parent", "antonio", "rosa"], ["parent", "remedios", "rosa"],
    ["parent", "antonio", "jorge"], ["parent", "remedios", "jorge"],
    ["partner", "manuel", "carmen"],
    ["parent", "manuel", "lucia"], ["parent", "carmen", "lucia"],
    ["parent", "manuel", "carlos"], ["parent", "carmen", "carlos"],
    ["parent", "manuel", "maria"], ["parent", "carmen", "maria"],
    ["partner", "carlos", "valentina"],
    ["parent", "carlos", "martin"], ["parent", "valentina", "martin"],
    ["parent", "carlos", "emma"], ["parent", "valentina", "emma"],
    ["partner", "lucia", "diego"],
    ["parent", "lucia", "olivia"], ["parent", "diego", "olivia"],
    ["parent", "lucia", "mateo"], ["parent", "diego", "mateo"],
  ];
  // El rol de la relación (madre / padre / pareja) se guarda explícitamente
  const roleOf = (kind, a) =>
    kind === "partner" ? "partner" : peopleSpecs[a]?.gender === "female" ? "mother" : peopleSpecs[a]?.gender === "male" ? "father" : "parent";
  const { error: relError } = await db.from("relationships").insert(
    rels.map(([kind, a, b]) => ({ family_id: fid, kind, role: roleOf(kind, a), from_person: P[a], to_person: P[b], created_by: users.lucia.id })),
  );
  if (relError) throw relError;
  console.log("  ✓ relaciones");

  // 7) Álbum
  const albumFiles = {
    grupo: "familia-antigua-grupo.jpg",
    boda: "boda-antigua.jpg",
    remedios: "madre-bebe-1900.jpg",
    carmenBebe: "madre-con-bebe.jpg",
    molino: "madre-e-hijo.jpg",
    mateo: "madre-recien-nacido.jpg",
    pies: "pies-bebe.jpg",
    rosaNieta: "abuela-con-nieta.jpg",
    dosHijos: "madre-dos-hijos.jpg",
    bnMadre: "madre-bebe-bn.jpg",
  };
  const albumUp = {};
  for (const [key, file] of Object.entries(albumFiles)) {
    albumUp[key] = await upload(`images/${file}`, "album");
  }
  // Ilustraciones editoriales propias: la interfaz las muestra en lugar de las
  // fotos de relleno; las fotos originales siguen subidas a Storage, intactas.
  const albumIllustrationByFile = {
    "familia-antigua-grupo.jpg": "grupo",
    "boda-antigua.jpg": "boda",
    "madre-bebe-1900.jpg": "remedios",
    "madre-con-bebe.jpg": "carmen-bebe",
    "madre-e-hijo.jpg": "molino",
    "madre-recien-nacido.jpg": "mateo",
    "pies-bebe.jpg": "pies",
    "abuela-con-nieta.jpg": "rosa-nieta",
    "madre-dos-hijos.jpg": "dos-hijos",
    "madre-bebe-bn.jpg": "madre-bebe",
  };
  const illustrationForPath = (path) => {
    if (!path) return null;
    const file = Object.keys(albumIllustrationByFile).find((name) => path.endsWith(`/${name}`) || path.endsWith(name));
    return file ? albumIllustrationByFile[file] : null;
  };

  const albumRows = [
    {
      title: "La familia al completo, 1952", kind: "image", storage_path: albumUp.grupo.path, owner_person: P.lucia, owner_user: users.lucia.id,
      occurred_on: "1952-06-15", audience: "family", created_at: daysAgo(12),
      description: "Encontrada en el cajón de la abuela. Salen mis bisabuelos Antonio y Remedios con sus tres hijos: Manuel, Rosa y Jorge. Creo que fue en la puerta de la casa del pueblo.",
    },
    {
      title: "La boda de Antonio y Remedios, 1938", kind: "image", storage_path: albumUp.boda.path, owner_person: P.carmen, owner_user: users.carmen.id,
      occurred_on: "1938-05-02", audience: "family", created_at: daysAgo(10),
      description: "El marco sigue presidiendo el salón de casa. Se casaron en la iglesia de Santa Ana; ella tenía 23 años y él 26.",
    },
    {
      title: "Remedios con su madre, 1916", kind: "image", storage_path: albumUp.remedios.path, owner_person: P.rosa, owner_user: users.rosa.id,
      occurred_on: "1916-10-01", audience: "family", created_at: daysAgo(9),
      description: "Esta foto viajó en el barco conmigo desde España. Es la única que conservo de mi abuela.",
    },
    {
      title: "Carmen con su primera nieta, 2015", kind: "image", storage_path: albumUp.carmenBebe.path, owner_person: P.carmen, owner_user: users.carmen.id,
      occurred_on: "2015-09-20", audience: "family", created_at: daysAgo(8),
      description: "El día que Olivia llegó a casa. La foto la hizo mi hija Lucía en la cocina, entre torrijas y pañales.",
    },
    {
      title: "Verano en Galicia, 2023", kind: "image", storage_path: albumUp.molino.path, owner_person: P.lucia, owner_user: users.lucia.id,
      occurred_on: "2023-08-12", audience: "family", created_at: daysAgo(6),
      description: "Un paseo junto al molino. Olivia no quería bajar de los hombros de su madre en todo el camino.",
    },
    {
      title: "Los primeros días de Mateo, 2019", kind: "image", storage_path: albumUp.mateo.path, owner_person: P.lucia, owner_user: users.lucia.id,
      occurred_on: "2019-05-20", audience: "family", created_at: daysAgo(5),
      description: "Mateo llegó al mundo el 18 de mayo de 2019. Esta foto la hizo Diego en la habitación del hospital.",
    },
    {
      title: "Los pies de Olivia, 2015", kind: "image", storage_path: albumUp.pies.path, owner_person: P.lucia, owner_user: users.lucia.id,
      occurred_on: "2015-09-03", audience: "selected", created_at: daysAgo(4),
      description: "Solo para la abuela Carmen: sus piececitos el día que llegamos a casa.",
    },
    {
      title: "Rosa con Olivia en Buenos Aires, 2024", kind: "image", storage_path: albumUp.rosaNieta.path, owner_person: P.rosa, owner_user: users.rosa.id,
      occurred_on: "2024-01-05", audience: "family", created_at: daysAgo(3),
      description: "Vinieron a visitarme en enero. Hacía diez años que no veía a nadie de la familia con tan buen color.",
    },
    {
      title: "La radio del abuelo Antonio", kind: "note", occurred_on: "1965-01-01", owner_person: P.carmen, owner_user: users.carmen.id,
      audience: "family", created_at: daysAgo(2),
      description: "No tengo foto, pero quiero dejar escrito que en casa de mis padres había una radio marrón que solo se encendía para las noticias del mediodía y para los partidos. Mi padre la llamaba «la caja de las mentiras» y aun así no se perdía ni una. Cuando se estropeó, siguió en la cocina durante años como si fuera un mueble más.",
    },
    {
      title: "Una tarde cualquiera en la cocina, 2014", kind: "image", storage_path: albumUp.dosHijos.path, owner_person: P.carmen, owner_user: users.carmen.id,
      occurred_on: "2014-04-10", audience: "selected", created_at: daysAgo(1),
      description: "Solo para las chicas de casa. Olivia no quería soltar el bol de la masa y acabó con harina hasta en las cejas.",
    },
  ];
  const albumIds = [];
  for (const row of albumRows) {
    const { data, error } = await db.from("album_items").insert({ family_id: fid, mime: row.kind === "image" ? "image/jpeg" : null, size_bytes: 100000, ...row, illustration_key: illustrationForPath(row.storage_path) }).select("id").single();
    if (error) throw new Error(`album: ${error.message}`);
    albumIds.push(data.id);
  }
  // Personas relacionadas con cada recuerdo
  const albumPeople = [
    [0, ["antonio", "remedios", "manuel", "rosa", "jorge"]],
    [1, ["antonio", "remedios"]],
    [2, ["remedios"]],
    [3, ["carmen", "lucia", "olivia"]],
    [4, ["lucia", "olivia"]],
    [5, ["lucia", "diego", "mateo"]],
    [6, ["olivia"]],
    [7, ["rosa", "olivia"]],
    [8, ["antonio"]],
    [9, ["carmen", "lucia", "olivia"]],
  ];
  await db.from("album_people").insert(
    albumPeople.flatMap(([idx, keys]) => keys.map((k) => ({ album_item_id: albumIds[idx], person_id: P[k], family_id: fid }))),
  );

  // Audiencias seleccionadas del álbum
  await db.from("audience_members").insert([
    { family_id: fid, resource_type: "album_item", resource_id: albumIds[6], person_id: P.carmen },
    { family_id: fid, resource_type: "album_item", resource_id: albumIds[9], person_id: P.lucia },
    { family_id: fid, resource_type: "album_item", resource_id: albumIds[9], person_id: P.rosa },
  ]);
  console.log("  ✓ álbum");

  // 8) Grabaciones de voz
  const audioMeta = JSON.parse(readFileSync(join(ASSETS, "audio", "meta.json"), "utf8"));
  const audioFiles = {
    carmenAmor: "carmen-amor",
    carmenInfancia: "carmen-infancia",
    rosaViaje: "rosa-viaje",
    luciaCarta: "lucia-carta",
    luciaPrivado: "lucia-privado",
  };
  const recs = {};
  for (const [key, file] of Object.entries(audioFiles)) {
    recs[key] = await upload(`audio/${file}.m4a`, "voice", "m4a", "audio/mp4");
  }
  const recordingRows = [
    {
      key: "carmenAmor", owner: "carmen", title: "El día que conocí a vuestro abuelo", chapter: "Mi historia de amor", audience: "family",
      description: "La verbena de San Joaquín, verano de 1968. Lo grabé para mis nietos.", recorded_on: "2026-12-02", created_at: daysAgo(6, 3),
      photos: ["grupo", "boda"],
    },
    {
      key: "carmenInfancia", owner: "carmen", title: "El patio y el limonero", chapter: "Mi infancia", audience: "family",
      description: "Cómo era la casa del pueblo y los veranos durmiendo al raso.", recorded_on: "2026-11-28", created_at: daysAgo(9, 1),
      photos: ["remedios"],
    },
    {
      key: "rosaViaje", owner: "rosa", title: "El barco a Buenos Aires", chapter: "Mis viajes", audience: "family",
      description: "Dejé España en 1971 con una maleta de cartón y una dirección escrita en un papel.", recorded_on: "2026-12-05", created_at: daysAgo(4, 4),
      photos: ["rosaNieta"],
    },
    {
      key: "luciaCarta", owner: "lucia", title: "Para Olivia y Mateo", chapter: "Lo que quiero transmitir a mis hijos y nietos", audience: "selected",
      description: "Una carta en voz alta para mis hijos. Solo la abuela y Carlos pueden escucharla por ahora.", recorded_on: "2026-12-10", created_at: daysAgo(2, 2),
      photos: [],
    },
    {
      key: "luciaPrivado", owner: "lucia", title: "Un día cualquiera de diciembre", chapter: "Mis mejores recuerdos", audience: "only_me",
      description: "Nota de voz solo para mí.", recorded_on: "2026-12-14", created_at: daysAgo(1, 5),
      photos: [],
    },
  ];
  const recIds = {};
  for (const r of recordingRows) {
    const up = recs[r.key];
    const { data, error } = await db
      .from("recordings")
      .insert({
        family_id: fid,
        owner_user: users[r.owner].id,
        owner_person: P[r.owner],
        title: r.title,
        description: r.description,
        chapter: r.chapter,
        storage_path: up.path,
        mime: "audio/mp4",
        size_bytes: up.size,
        duration_seconds: audioMeta[audioFiles[r.key]],
        recorded_on: r.recorded_on,
        audience: r.audience,
        created_at: r.created_at,
      })
      .select("id")
      .single();
    if (error) throw new Error(`recording: ${error.message}`);
    recIds[r.key] = data.id;
    if (r.photos?.length) {
      await db.from("recording_photos").insert(
        r.photos.map((pk, i) => ({ recording_id: data.id, family_id: fid, storage_path: albumUp[pk].path, illustration_key: illustrationForPath(albumUp[pk].path), sort: i })),
      );
    }
  }
  await db.from("audience_members").insert([
    { family_id: fid, resource_type: "recording", resource_id: recIds.luciaCarta, person_id: P.carmen },
    { family_id: fid, resource_type: "recording", resource_id: recIds.luciaCarta, person_id: P.carlos },
  ]);
  console.log("  ✓ grabaciones de voz");

  // 9) Publicaciones
  const postSpecs = [
    {
      author: "carmen", kind: "memory", audience: "family", created_at: daysAgo(4, 2),
      body: "Hoy hace 58 años que Manuel y yo nos conocimos en la verbena de San Joaquín. Él decía que había venido a comprar churros, pero llevaba el mismo jersey recién planchado tres tardes seguidas. 😊 Lo he contado todo en una grabación nueva, por si algún día queréis escucharlo de mi voz.",
      reactions: { lucia: "❤️", carlos: "🥰", rosa: "🤗" },
      comments: [
        { author: "lucia", body: "¡No me lo habías contado nunca, abuela! 😂 Acabo de escucharlo y me he emocionado.", at: daysAgo(4, 1) },
        { author: "carmen", body: "Cosas que una no les cuenta a sus hijos…", at: daysAgo(4, 0.5) },
        { author: "rosa", body: "Manuel siempre fue un caballero. Y muy testarudo, como tú.", at: daysAgo(3, 20) },
      ],
    },
    {
      author: "lucia", kind: "memory", audience: "family", created_at: daysAgo(3, 4),
      body: "Encontramos esta foto en el cajón de la abuela Carmen. ¿Sabéis quién puede ser? Por la ropa y el peinado, diría que de los años veinte o treinta. 😍",
      media: [{ key: "bnMadre", kind: "image", mime: "image/jpeg", size: 100000 }],
      reactions: { carmen: "❤️", maria: "🥰", rosa: "👏" },
      comments: [
        { author: "rosa", body: "Creo que es mi madre de bebé con la abuela Remedios, aunque no estoy segura del todo. ¡Qué bonitas! ❤️", at: daysAgo(3, 2) },
        { author: "maria", body: "Sea quien sea, merece estar en el álbum. ¿La subimos con el resto de fotos antiguas?", at: daysAgo(2, 22) },
      ],
    },
    {
      author: "carlos", kind: "post", audience: "family", created_at: daysAgo(2, 3),
      body: "Día de paseo por Buenos Aires con los peques. Os escribimos desde la otra punta del mundo. 🇦🇷",
      media: [{ key: "molino", kind: "image", mime: "image/jpeg", size: 100000 }],
      reactions: { carmen: "🥰", lucia: "🤗", rosa: "❤️", maria: "👏" },
      comments: [
        { author: "carmen", body: "¡Qué grandes están Martín y Emma! Cuándo os venís a pasar una temporada.", at: daysAgo(2, 1) },
        { author: "carlos", body: "En cuanto podamos, mamá. Este verano lo intentamos.", at: daysAgo(1, 23) },
      ],
    },
    {
      author: "lucia", kind: "birthday", audience: "family", related: "carmen", created_at: daysAgo(1, 2),
      body: "¡Feliz cumpleaños, mamá! 80 años de abrazos, de torrijas y de historias que nos han enseñado a querernos. Te queremos ❤️🎂",
      reactions: { carmen: "❤️", carlos: "🎂", rosa: "🥰", maria: "🎂" },
      comments: [{ author: "carmen", body: "Gracias, hija. Ya habéis tenido bastante con aguantarme. ❤️", at: daysAgo(1, 1) }],
    },
    {
      author: "maria", kind: "post", audience: "selected", created_at: daysAgo(0, 6),
      body: "Me ha llegado esto del concurso de fotos antiguas del pueblo. ¿Lo presentamos? La de la boda de los bisabuelos es preciosa.",
      audienceSelected: ["lucia", "carmen"],
    },
  ];

  for (const spec of postSpecs) {
    const { data: post, error } = await db
      .from("posts")
      .insert({
        family_id: fid,
        author_user: users[spec.author].id,
        author_person: P[spec.author],
        kind: spec.kind,
        body: spec.body,
        audience: spec.audience,
        related_person: spec.related ? P[spec.related] : null,
        created_at: spec.created_at,
      })
      .select("id")
      .single();
    if (error) throw new Error(`post: ${error.message}`);

    if (spec.media?.length) {
      await db.from("post_media").insert(
        spec.media.map((m, i) => ({
          post_id: post.id, family_id: fid, storage_path: albumUp[m.key].path, illustration_key: illustrationForPath(albumUp[m.key].path), kind: m.kind, mime: m.mime, size_bytes: m.size, sort: i,
        })),
      );
    }
    if (spec.audienceSelected?.length) {
      await db.from("audience_members").insert(
        spec.audienceSelected.map((k) => ({ family_id: fid, resource_type: "post", resource_id: post.id, person_id: P[k] })),
      );
    }
    if (spec.reactions) {
      const rows = Object.entries(spec.reactions).map(([k, emoji]) => ({ post_id: post.id, user_id: users[k].id, emoji, created_at: spec.created_at }));
      await db.from("reactions").insert(rows);
    }
    if (spec.comments?.length) {
      for (const c of spec.comments) {
        await db.from("comments").insert({
          post_id: post.id, family_id: fid, author_user: users[c.author].id, author_person: P[c.author], body: c.body, created_at: c.at,
        });
      }
    }
  }
  console.log("  ✓ publicaciones, comentarios y reacciones");

  // 10) Conversaciones y mensajes
  const convDirect = await db.from("conversations").insert({ family_id: fid, kind: "direct", created_by: users.lucia.id }).select("id").single();
  const convGroup = await db.from("conversations").insert({ family_id: fid, kind: "group", title: "Cumpleaños de la abuela", created_by: users.lucia.id }).select("id").single();
  if (convDirect.error || convGroup.error) throw convDirect.error ?? convGroup.error;

  await db.from("conversation_participants").insert([
    { conversation_id: convDirect.data.id, user_id: users.lucia.id, last_read_at: daysAgo(0, 1) },
    { conversation_id: convDirect.data.id, user_id: users.carmen.id, last_read_at: daysAgo(0, 3) },
    { conversation_id: convGroup.data.id, user_id: users.lucia.id, last_read_at: daysAgo(0, 2) },
    { conversation_id: convGroup.data.id, user_id: users.carlos.id, last_read_at: daysAgo(0, 5) },
    { conversation_id: convGroup.data.id, user_id: users.rosa.id, last_read_at: daysAgo(1, 2) },
    { conversation_id: convGroup.data.id, user_id: users.maria.id, last_read_at: daysAgo(0, 4) },
  ]);

  const messages = [
    [convDirect.data.id, "carmen", "Hija, ¿cómo se hace para grabar en la página esa? Quiero contar lo de la verbena.", daysAgo(1, 6)],
    [convDirect.data.id, "lucia", "Pues dándole al botón rojo de «Mi voz, mi historia», mamá. Te lo explico por teléfono si quieres.", daysAgo(1, 5)],
    [convDirect.data.id, "carmen", "Ya he grabado una. ¡Qué cosas, oírme con voz de vieja! 😂 Escúchala cuando puedas.", daysAgo(1, 4)],
    [convDirect.data.id, "lucia", "¡Me encanta! Luego te llamo ❤️", daysAgo(0, 3)],
    [convDirect.data.id, "carmen", "¿Y lo del cumpleaños? No quiero que me hagáis fiesta, ¿eh?", daysAgo(0, 1)],
    [convGroup.data.id, "lucia", "Chicos, el cumple de la abuela es el 22. Quiero que todos le grabemos un audio corto saludándola. ¿Os apuntáis?", daysAgo(2, 6)],
    [convGroup.data.id, "carlos", "¡Claro! Esta noche lo grabo con Martín y Emma, que tienen preparada una pancarta.", daysAgo(2, 5)],
    [convGroup.data.id, "rosa", "Yo he encontrado una canción que le gustaba a su madre. La canto fatal, pero le va a hacer ilusión. 😊", daysAgo(1, 3)],
    [convGroup.data.id, "maria", "Cuenta conmigo. ¿Le hacemos también un álbum con las fotos del cajón?", daysAgo(0, 5)],
    [convGroup.data.id, "lucia", "Sí, y que cada uno suba la suya. Gracias familia ❤️", daysAgo(0, 2)],
  ];
  for (const [cid, sender, body, at] of messages) {
    await db.from("messages").insert({ conversation_id: cid, family_id: fid, sender_id: users[sender].id, body, created_at: at });
  }
  console.log("  ✓ mensajes");

  // 11) Guardar estado para poder limpiar en la próxima ejecución
  writeFileSync(STATE_FILE, JSON.stringify({ familyId: fid, inviteCode: "HERRERA1", users: Object.fromEntries(Object.entries(users).map(([k, v]) => [k, v.email])), storagePaths: uploaded }, null, 2));

  console.log("\nFamilia Herrera lista para explorar:");
  console.log("  · Acceso principal: demo@raices.app  ·  contraseña: raices-demo");
  console.log("  · Otras cuentas: carlos@, carmen@, rosa@, maria@ (misma contraseña)");
  console.log("  · Código de invitación: HERRERA1");
}

main().catch((err) => {
  console.error("✗ Error durante la semilla:", err.message ?? err);
  process.exit(1);
});
