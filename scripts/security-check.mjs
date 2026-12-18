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
  let outsider = null;
  let outsiderReady = false;
  const carmen = await signIn("carmen@raices.app");
  const carlos = await signIn("carlos@raices.app");
  const lucia = await signIn("demo@raices.app");
  const maria = await signIn("maria@raices.app");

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

  // 2b) Avatares ilustrados: la ilustración elegida se enmascara igual que la fotografía
  const { data: luciaSelfAvatar } = await lucia.from("people_visible").select("avatar_illustration, avatar_path").eq("id", luciaId).maybeSingle();
  check("La propia persona ve su ilustración elegida", luciaSelfAvatar?.avatar_illustration === "lucia", String(luciaSelfAvatar?.avatar_illustration ?? "null"));
  const { data: antonioVisible } = await lucia.from("people_visible").select("avatar_illustration, avatar_path, first_name").eq("first_name", "Antonio").maybeSingle();
  check(
    "Para el resto, la ilustración de una ficha 'solo nombre' queda enmascarada en la vista",
    antonioVisible?.avatar_illustration === null && antonioVisible?.avatar_path === null,
    JSON.stringify(antonioVisible),
  );
  const { data: antonioReal } = await lucia.from("people").select("avatar_illustration").eq("first_name", "Antonio").maybeSingle();
  check("La ficha sigue conservando su ilustración en base de datos (solo la oculta la vista)", !!antonioReal?.avatar_illustration, String(antonioReal?.avatar_illustration ?? "null"));
  const mariaUid = (await maria.auth.getUser()).data.user.id;
  const { data: mariaSelfAvatar } = await maria.from("people_visible").select("avatar_illustration").eq("user_id", mariaUid).maybeSingle();
  check("María ve su propia ilustración (participa como 'foto y nombre')", mariaSelfAvatar?.avatar_illustration === "maria", String(mariaSelfAvatar?.avatar_illustration ?? "null"));
  const { data: carmenSeesMariaAvatar } = await carmen.from("people_visible").select("avatar_illustration").eq("user_id", mariaUid).maybeSingle();
  check("Carmen ve la ilustración de María porque su privacidad lo permite", carmenSeesMariaAvatar?.avatar_illustration === "maria", String(carmenSeesMariaAvatar?.avatar_illustration ?? "null"));
  const { error: badAvatar } = await lucia.from("people").update({ avatar_illustration: "no válido!" }).eq("id", luciaId).select("id");
  check("La base de datos rechaza claves de ilustración no válidas", !!badAvatar, badAvatar?.message?.slice(0, 70));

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
  outsider = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: signedUp, error: signErr } = await outsider.auth.signUp({ email: outsiderEmail, password: "raices-demo-2", options: { data: { display_name: "Ajeno" } } });
  if (!signErr && signedUp.session) {
    outsiderReady = true;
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
  } else {
    console.log("(omitido) no se pudo crear el usuario externo de prueba:", signErr?.message ?? "sin sesión (confirmación de correo activada)");
  }

  // 8) Grupo con persona que no acepta mensajes
  const { error: blockedGroup } = await lucia.rpc("create_group_conversation", { p_title: "Prueba", p_members: [] });
  check("Grupo vacío rechazado", !!blockedGroup);

  // 9) Roles de parentesco: solo quien puede editar la relación, y sin efectos colaterales
  const { data: famRow } = await lucia.from("families").select("id, invite_code").eq("name", "Familia Herrera").maybeSingle();
  const famId = famRow.id;
  const { data: relsBefore } = await lucia.from("relationships").select("id, kind, role, from_person, to_person").eq("family_id", famId);
  const motherRel = (relsBefore ?? []).find((r) => r.kind === "parent" && r.to_person === luciaId && r.role === "mother");
  check("Lucía tiene una relación con rol explícito 'mother' (Carmen)", !!motherRel);
  if (motherRel) {
    const { data: carlosUpd } = await carlos.from("relationships").update({ role: "father" }).eq("id", motherRel.id).select("id");
    const { data: afterCarlos } = await lucia.from("relationships").select("role").eq("id", motherRel.id).single();
    check("Un miembro ajeno a la relación NO puede cambiar su parentesco", (carlosUpd ?? []).length === 0 && afterCarlos?.role === "mother", `filas: ${(carlosUpd ?? []).length}`);

    const { data: luciaUpd, error: luciaErr } = await lucia.from("relationships").update({ role: "father" }).eq("id", motherRel.id).select("id");
    check("Un administrador SÍ puede corregir el parentesco", !luciaErr && (luciaUpd ?? []).length === 1, luciaErr?.message ?? "");
    const { data: relsAfter } = await lucia.from("relationships").select("id, role").eq("family_id", famId);
    const othersUnchanged = (relsBefore ?? []).filter((r) => r.id !== motherRel.id).every((r) => (relsAfter ?? []).find((x) => x.id === r.id)?.role === r.role);
    const countSame = (relsAfter ?? []).length === (relsBefore ?? []).length;
    check("Cambiar un parentesco no altera las demás relaciones", othersUnchanged && countSame, `${(relsAfter ?? []).length} relaciones`);
    await lucia.from("relationships").update({ role: "mother" }).eq("id", motherRel.id);
  }

  // 10) Invitaciones por enlace: tokens en servidor, sin acceso público y con caducidad/revocación
  const { data: anonInv } = await anonClient.from("family_invites").select("*").limit(1);
  check("Anónimo no puede leer family_invites", (anonInv ?? []).length === 0);
  const { error: anonCreateInv } = await anonClient.rpc("create_family_invite", { p_family: famId });
  check("Anónimo NO puede crear invitaciones", !!anonCreateInv, anonCreateInv?.message?.slice(0, 60));
  const { error: memberCreateInv } = await carlos.rpc("create_family_invite", { p_family: famId });
  check("Un miembro (no administrador) NO puede crear invitaciones", !!memberCreateInv, memberCreateInv?.message?.slice(0, 60));
  const { data: memberInv } = await carlos.from("family_invites").select("*").limit(1);
  check("Un miembro (no administrador) no puede listar invitaciones", (memberInv ?? []).length === 0);

  const { data: inv1, error: invErr } = await lucia.rpc("create_family_invite", { p_family: famId, p_email: null, p_expires_days: 7, p_label: "prueba-seguridad" });
  const token1 = inv1?.[0]?.invite_token;
  check("Administradora crea una invitación con token largo", !invErr && (token1 ?? "").length >= 40, invErr?.message ?? `${(token1 ?? "").length} caracteres`);
  const { data: inv2 } = await lucia.rpc("create_family_invite", { p_family: famId, p_email: null, p_expires_days: 7, p_label: "prueba-seguridad" });
  check("Pedir otra invitación abierta devuelve la misma (sin duplicados)", inv2?.[0]?.invite_token === token1);

  const { data: preview, error: previewErr } = await anonClient.rpc("get_invite_preview", { p_token: token1 });
  const p0 = preview?.[0];
  const previewKeys = p0 ? Object.keys(p0).sort().join(",") : "";
  check(
    "La vista previa anónima muestra solo lo imprescindible",
    !previewErr && p0?.family_name === "Familia Herrera" && p0?.status === "valid" && previewKeys === "expires_at,family_name,inviter_name,role,status",
    previewKeys,
  );
  const { data: previewBad } = await anonClient.rpc("get_invite_preview", { p_token: "0".repeat(64) });
  check("La vista previa con token inventado no devuelve datos", (previewBad ?? []).length === 0);

  const { data: memberRevoke } = await carlos.from("family_invites").update({ revoked_at: new Date().toISOString() }).eq("token", token1).select("id");
  const { data: invStill } = await lucia.from("family_invites").select("revoked_at").eq("token", token1).single();
  check("Un miembro NO puede revocar invitaciones", (memberRevoke ?? []).length === 0 && invStill?.revoked_at === null);

  // Invitación atada a un correo concreto
  const emailTarget = `solo-${Date.now()}@raices.test`;
  const { data: invEmail } = await lucia.rpc("create_family_invite", { p_family: famId, p_email: emailTarget, p_expires_days: 3, p_label: null });
  const emailToken = invEmail?.[0]?.invite_token;
  check("Invitación con correo asociado creada", !!emailToken);
  if (outsiderReady && emailToken) {
    const { error: wrongEmail } = await outsider.rpc("accept_family_invite", { p_token: emailToken });
    check("Invitación por correo: otra cuenta NO puede aceptarla", !!wrongEmail, wrongEmail?.message?.slice(0, 60));
  }

  // Caducidad
  await lucia.from("family_invites").update({ expires_at: new Date(Date.now() - 3600_000).toISOString() }).eq("token", token1);
  if (outsiderReady) {
    const { error: expiredErr } = await outsider.rpc("accept_family_invite", { p_token: token1 });
    check("Invitación caducada: el servidor rechaza aceptarla", !!expiredErr && /caducad/i.test(expiredErr.message), expiredErr?.message?.slice(0, 60));
  }
  // Revocación
  await lucia.from("family_invites").update({ revoked_at: new Date().toISOString() }).eq("token", token1);
  if (outsiderReady) {
    const { error: revokedErr } = await outsider.rpc("accept_family_invite", { p_token: token1 });
    check("Invitación revocada: el servidor rechaza aceptarla", !!revokedErr && /revocad/i.test(revokedErr.message), revokedErr?.message?.slice(0, 60));
  }
  const { error: bogusErr } = await (outsiderReady ? outsider : anonClient).rpc("accept_family_invite", { p_token: "0".repeat(64) });
  check("Token inventado rechazado al aceptar", !!bogusErr);

  // Aceptación válida por un usuario real
  const { data: invOpen } = await lucia.rpc("create_family_invite", { p_family: famId, p_email: null, p_expires_days: 7, p_label: "aceptacion-prueba" });
  const token2 = invOpen?.[0]?.invite_token;
  check("Tras revocar/caducar se puede crear un enlace nuevo", !!token2 && token2 !== token1);
  if (outsiderReady && token2) {
    const { data: joinedFam, error: joinErr } = await outsider.rpc("accept_family_invite", { p_token: token2 });
    check("Token válido: el servidor une al usuario a la familia correcta", !joinErr && joinedFam === famId, joinErr?.message ?? "");
    const { data: memRows } = await outsider.from("family_members").select("family_id").eq("user_id", signedUp.user.id);
    check("Tras aceptar, el usuario pertenece a esa familia", (memRows ?? []).length === 1 && memRows[0].family_id === famId);
    const { data: invRow } = await lucia.from("family_invites").select("accepted_at, accepted_by").eq("token", token2).single();
    check("La invitación queda marcada como aceptada", !!invRow?.accepted_at && invRow.accepted_by === signedUp.user.id);
    const { error: reuseErr } = await carlos.rpc("accept_family_invite", { p_token: token2 });
    check("Un enlace ya utilizado no lo puede usar otra persona", !!reuseErr, reuseErr?.message?.slice(0, 60));
    const { data: previewUsed } = await anonClient.rpc("get_invite_preview", { p_token: token2 });
    check("Vista previa de enlace usado: estado 'accepted' y sin nombre de familia", previewUsed?.[0]?.status === "accepted" && previewUsed?.[0]?.family_name === null);
  }
  // Limpieza: revocar la invitación por correo y borrar la cuenta externa de prueba
  if (emailToken) await lucia.from("family_invites").update({ revoked_at: new Date().toISOString() }).eq("token", emailToken);
  if (outsiderReady) await outsider.rpc("delete_my_account");

  // 11) Código familiar manual: solo administradores y se puede invalidar
  const { error: carlosRegen } = await carlos.rpc("regenerate_family_code", { p_family: famId });
  const { data: famNow } = await lucia.from("families").select("invite_code").eq("id", famId).single();
  check("Un miembro NO puede renovar el código familiar", !!carlosRegen && famNow?.invite_code === famRow.invite_code, carlosRegen?.message?.slice(0, 60) ?? "");
  {
    const tmpEmail = `tmp-${Date.now()}@raices.test`;
    const tmp = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: up } = await tmp.auth.signUp({ email: tmpEmail, password: "raices-demo-2", options: { data: { display_name: "Tmp" } } });
    if (up?.session) {
      const { data: tmpFam, error: tmpErr } = await tmp.rpc("create_family", { p_name: "Familia Temporal" });
      const { data: oldCode } = await tmp.from("families").select("invite_code").eq("id", tmpFam).maybeSingle();
      const { data: newCode, error: regenErr } = await tmp.rpc("regenerate_family_code", { p_family: tmpFam });
      const { data: afterCode } = await tmp.from("families").select("invite_code").eq("id", tmpFam).maybeSingle();
      check("La administradora puede renovar el código: el anterior deja de valer", !tmpErr && !regenErr && !!newCode && newCode !== oldCode?.invite_code && afterCode?.invite_code === newCode, `${oldCode?.invite_code ?? "?"} → ${newCode ?? "?"}`);
      await tmp.rpc("delete_my_account");
    } else {
      console.log("(omitido) no se pudo crear el usuario temporal:", up?.user ? "sin sesión" : "");
    }
  }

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
