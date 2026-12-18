#!/usr/bin/env node
/**
 * Comprobaciones de seguridad y privacidad contra la base de datos real.
 * Usa la clave anónima + sesiones de las cuentas demo (no usa service_role),
 * por lo que verifica de verdad las políticas RLS y de Storage.
 *
 * Requisitos: semilla cargada (npm run seed) y .env.local con las claves.
 * Uso: npm run security:check
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !anon) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY (ejecuta con node --env-file=.env.local)");
  process.exit(1);
}

const anonClient = createClient(url, anon, { auth: { persistSession: false } });
const results = [];
function check(name, passed, detail = "") {
  results.push({ name, passed, detail });
  console.log(`${passed ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function signIn(email, password = "raices-demo") {
  const c = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`login ${email}: ${error.message}`);
  return c;
}

async function main() {
  const carmen = await signIn("carmen@raices.app");
  const carlos = await signIn("carlos@raices.app");
  const lucia = await signIn("demo@raices.app");

  // 1) Anónimo: no puede leer nada
  for (const table of ["families", "people", "people_visible", "posts", "recordings", "messages", "album_items"]) {
    const { data, error } = await anonClient.from(table).select("*").limit(1);
    check(`Anónimo no puede leer ${table}`, (error || (data ?? []).length === 0), error ? "bloqueado por permisos" : `filas: ${(data ?? []).length}`);
  }

  // 2) Miembro de la familia: no puede modificar la privacidad de otra persona
  const { data: luciaPeople } = await carmen.from("people").select("id, first_name, participation, show_phone, allow_profile_edits").eq("first_name", "Lucía");
  const luciaId = luciaPeople?.[0]?.id;
  check("Carmen ve a Lucía dentro de su familia", !!luciaId);

  const { error: privError } = await carmen.from("people").update({ participation: "none" }).eq("id", luciaId).select("id");
  check("Carmen NO puede cambiar la participación de Lucía", !!privError, privError?.message?.slice(0, 80));
  // Intento de cambiar un ajuste de privacidad distinto del actual (la RLS lo deja pasar por allow_profile_edits,
  // pero el trigger de base de datos debe bloquearlo)
  const { data: luciaBefore } = await lucia.from("people").select("show_phone").eq("id", luciaId).single();
  const { error: phoneError } = await carmen.from("people").update({ show_phone: !luciaBefore.show_phone }).eq("id", luciaId).select("id");
  const { data: luciaAfter } = await lucia.from("people").select("show_phone").eq("id", luciaId).single();
  check(
    "Carmen NO puede cambiar el ajuste de teléfono de Lucía",
    !!phoneError || luciaAfter?.show_phone === luciaBefore?.show_phone,
    phoneError?.message?.slice(0, 80) ?? "sin cambios en la fila",
  );
  const { error: msgError } = await carmen.from("people").update({ allow_messages: false }).eq("id", luciaId).select("id");
  check("Carmen NO puede desactivar los mensajes de Lucía", !!msgError, msgError?.message?.slice(0, 80));
  const { error: accountError } = await carmen.from("people").update({ user_id: null }).eq("id", luciaId).select("id");
  check("Carmen NO puede desvincular la cuenta de Lucía", !!accountError, accountError?.message?.slice(0, 80));

  // Lucía tiene permitido que editen su perfil: Carmen sí puede corregir un dato biográfico
  const { error: bioError } = await carmen.from("people").update({ city: "Madrid" }).eq("id", luciaId).select("id");
  check("Carmen SÍ puede editar datos de perfil permitidos (allow_profile_edits)", !bioError, bioError?.message ?? "");

  // 3) Carmen no puede apropiarse de una ficha sin cuenta
  const { data: unclaimed } = await carmen.from("people").select("id").is("user_id", null).limit(1);
  if (unclaimed?.[0]?.id) {
    const carmenId = (await carmen.auth.getUser()).data.user.id;
    const { data: stealRows, error: steal } = await carmen.from("people").update({ user_id: carmenId }).eq("id", unclaimed[0].id).select("id");
    const { data: checkRow } = await lucia.from("people").select("user_id").eq("id", unclaimed[0].id).single();
    check("Carmen NO puede vincular a su cuenta una ficha ajena", !!steal || checkRow?.user_id === null, steal?.message?.slice(0, 80) ?? `filas actualizadas: ${(stealRows ?? []).length}`);
  }

  // 4) Audiencias: publicaciones / grabaciones "solo yo" o seleccionadas
  const { data: carlosPosts } = await carlos.from("posts").select("id, body, audience");
  const seesMariaPrivate = (carlosPosts ?? []).some((p) => p.audience === "selected" || p.audience === "only_me");
  check("Carlos NO ve publicaciones 'selected' ajenas", !seesMariaPrivate, `posts visibles: ${(carlosPosts ?? []).length}`);

  const { data: carlosRecordings } = await carlos.from("recordings").select("id, title, audience");
  const seesOnlyMe = (carlosRecordings ?? []).some((r) => r.audience === "only_me");
  const seesLuciaCarta = (carlosRecordings ?? []).some((r) => r.title === "Para Olivia y Mateo");
  check("Carlos NO ve grabaciones 'only_me'", !seesOnlyMe);
  check("Carlos SÍ ve la grabación seleccionada para él", seesLuciaCarta);

  const { data: mariaRecordings } = await carlos.from("recordings").select("title, audience").eq("audience", "only_me");
  const { data: carmenRecordings } = await carmen.from("recordings").select("id, title, audience");
  const carmenSeesCarta = (carmenRecordings ?? []).some((r) => r.title === "Para Olivia y Mateo");
  check("Carmen SÍ ve la grabación seleccionada para ella", carmenSeesCarta);

  // 5) Storage: Carlos no puede firmar el audio privado de Lucía, sí el que le corresponde
  const { data: allRecLucia } = await lucia.from("recordings").select("storage_path, title, audience");
  const priv = allRecLucia?.find((r) => r.audience === "only_me");
  const shared = allRecLucia?.find((r) => r.title === "Para Olivia y Mateo");
  if (priv) {
    const { data: signPriv, error: signPrivErr } = await carlos.storage.from("raices").createSignedUrl(priv.storage_path, 60);
    check("Carlos NO puede firmar URL del audio privado de Lucía", !signPriv?.signedUrl || !!signPrivErr, signPrivErr?.message?.slice(0, 70) ?? "");
  }
  if (shared) {
    const { data: signShared, error: signSharedErr } = await carlos.storage.from("raices").createSignedUrl(shared.storage_path, 60);
    check("Carlos SÍ puede firmar el audio compartido con él", !!signShared?.signedUrl && !signSharedErr, signSharedErr?.message ?? "");
  }

  // 6) Mensajería: Carlos no puede leer una conversación en la que no participa
  const { data: luciaConvs } = await lucia.from("conversation_participants").select("conversation_id");
  const { data: carlosConvs } = await carlos.from("conversation_participants").select("conversation_id");
  const carlosIds = new Set((carlosConvs ?? []).map((c) => c.conversation_id));
  const foreign = (luciaConvs ?? []).map((c) => c.conversation_id).find((id) => !carlosIds.has(id));
  if (foreign) {
    const { data: leak } = await carlos.from("messages").select("id").eq("conversation_id", foreign);
    check("Carlos NO lee mensajes de conversaciones ajenas", (leak ?? []).length === 0, `filas: ${(leak ?? []).length}`);
  }

  // 7) Usuario de otra familia: no ve nada de los Herrera
  const outsiderEmail = `outsider-${Date.now()}@raices.test`;
  const outsider = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: signedUp, error: signErr } = await outsider.auth.signUp({ email: outsiderEmail, password: "raices-demo-2", options: { data: { display_name: "Ajeno" } } });
  if (!signErr && signedUp.session) {
    const fam = (await lucia.from("families").select("id").eq("name", "Familia Herrera").maybeSingle()).data;
    for (const [table, col] of [["people", "family_id"], ["posts", "family_id"], ["recordings", "family_id"], ["album_items", "family_id"], ["families", "id"]]) {
      const { data } = await outsider.from(table).select("*").eq(col, fam.id);
      check(`Otra familia NO ve ${table} de los Herrera`, (data ?? []).length === 0, `filas: ${(data ?? []).length}`);
    }
    // Y no puede unirse sin código válido
    const { error: badJoin } = await outsider.rpc("join_family", { p_code: "NOEXISTE" });
    check("Código de invitación inválido rechazado", !!badJoin, badJoin?.message?.slice(0, 60));
    // Ni insertar en una familia ajena
    const { error: insErr } = await outsider.from("posts").insert({ family_id: fam.id, author_user: signedUp.user.id, body: "intrusión", audience: "family" });
    check("Otra familia NO puede publicar en el muro de los Herrera", !!insErr, insErr?.message?.slice(0, 60));
    // Limpieza de la cuenta de prueba
    await outsider.rpc("delete_my_account");
  } else {
    console.log("(omitido) no se pudo crear el usuario externo de prueba:", signErr?.message ?? "sin sesión (confirmación de correo activada)");
  }

  // 8) Grupo con persona que no acepta mensajes
  const { error: blockedGroup } = await lucia.rpc("create_group_conversation", { p_title: "Prueba", p_members: [] });
  check("Grupo vacío rechazado", !!blockedGroup);

  const failed = results.filter((r) => !r.passed);
  console.log(`\n${results.length - failed.length}/${results.length} comprobaciones superadas.`);
  if (failed.length > 0) {
    console.error("Fallos:", failed.map((f) => f.name).join("; "));
    process.exit(1);
  }
}

main().catch((e) => {
  console.error("Error en las comprobaciones:", e.message ?? e);
  process.exit(1);
});
