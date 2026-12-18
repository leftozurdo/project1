/**
 * Pruebas de los dos arreglos de RAÍCES:
 *   1) Parentesco explícito en el árbol (madre / padre / sin especificar / pareja) y edición
 *   2) Invitaciones por enlace (token, caducidad, WhatsApp, aceptación, revocación, duplicados)
 *
 * Requisito: servidor en marcha (npm run dev) y semilla cargada (npm run seed).
 * Uso: node scripts/e2e-fixes.mjs [baseUrl]
 */
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";

const BASE = process.argv[2] ?? "http://localhost:3000";
const stamp = Date.now().toString(36);
const results = [];

function ok(name, detail = "") {
  results.push({ name, passed: true, detail });
  console.log(`  ✓ ${name}${detail ? ` — ${detail}` : ""}`);
}
function fail(name, detail = "") {
  results.push({ name, passed: false, detail });
  console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
}
function check(cond, name, detail = "") {
  cond ? ok(name, detail) : fail(name, detail);
  return cond;
}
async function scenario(name, fn) {
  console.log(`\n▶ ${name}`);
  try {
    await fn();
  } catch (e) {
    fail(`${name} (excepción)`, String(e).split("\n")[0].slice(0, 240));
  }
}

/** Consulta directa a la base de datos local para comprobar lo que de verdad se guardó. */
function sql(query) {
  return execFileSync(
    "docker",
    ["exec", "supabase_db_RAICES", "psql", "-U", "postgres", "-d", "postgres", "-Atc", query],
    { encoding: "utf8" },
  ).trim();
}
function sqlJson(query) {
  const raw = sql(`select coalesce(json_agg(t), '[]'::json) from (${query}) t`);
  return JSON.parse(raw || "[]");
}

const browser = await chromium.launch({ channel: "chromium" });

async function newPage(viewport = { width: 1360, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  return { ctx, page, errors };
}

async function signup(page, { name, email, password = "raices-demo-2", next = null }) {
  await page.goto(`${BASE}/registro${next ? `?next=${encodeURIComponent(next)}` : ""}`, { waitUntil: "domcontentloaded" });
  await page.fill("#display_name", name);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.check('input[name="accept"]');
  await page.click('button[type="submit"]');
  if (next) {
    await page.waitForURL((u) => u.pathname.startsWith(next.split("?")[0]), { timeout: 25000 });
  } else {
    await page.waitForURL("**/bienvenida", { timeout: 25000 });
  }
}

async function signIn(page, email, password = "raices-demo", expectUrl = null) {
  await page.goto(`${BASE}/entrar`, { waitUntil: "domcontentloaded" });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');
  if (expectUrl) {
    await page.waitForURL((u) => u.pathname.startsWith(expectUrl), { timeout: 25000 });
  } else {
    await page.waitForURL((u) => u.pathname.startsWith("/app"), { timeout: 25000 });
  }
}

async function waitCards(page, n) {
  await page.waitForFunction((count) => document.querySelectorAll("[data-tree-card]").length === count, n, {
    timeout: 12000,
  });
}

async function openSheet(page, name) {
  await page.locator("[data-tree-card]", { hasText: name }).first().click();
  const sheet = page.locator('[role="dialog"]', { hasText: "Ver ficha completa" }).last();
  await sheet.waitFor({ timeout: 8000 });
  return sheet;
}

/** Añade un familiar desde la cabecera del árbol (ancla = mi propia ficha). */
async function addRelativeFromHeader(page, { choice, first, last, gender }) {
  const dlg = page.locator('[role="dialog"]', { hasText: "Añadir un familiar" }).last();
  // Reintento breve por si el clic llega antes de que React hidrate el botón
  let opened = false;
  for (let attempt = 0; attempt < 4 && !opened; attempt++) {
    await page.waitForTimeout(450);
    await page.getByRole("button", { name: /^Añadir familiar$/i }).click();
    opened = await dlg
      .waitFor({ timeout: 3500 })
      .then(() => true)
      .catch(() => false);
  }
  if (!opened) throw new Error("No se abrió el diálogo de añadir familiar");
  await dlg.getByRole("button", { name: choice, exact: true }).click();
  await page.fill("#p-first", first);
  if (last) await page.fill("#p-last", last);
  if (gender) {
    await dlg.getByRole("combobox").click();
    await page.getByRole("option", { name: gender, exact: true }).click();
  }
  await dlg.getByRole("button", { name: "Añadir al árbol" }).click();
  await page.locator('[role="dialog"]', { hasText: "Añadir un familiar" }).waitFor({ state: "detached", timeout: 10000 });
}

/** Añade un familiar a partir de la ficha abierta de otra persona. */
async function addRelativeFromSheet(page, anchorName, { choice, first, gender, anchorRole }) {
  const sheet = await openSheet(page, anchorName);
  await sheet.getByRole("button", { name: /Añadir un familiar/i }).click();
  const dlg = page.locator('[role="dialog"]', { hasText: "Añadir un familiar" }).last();
  await dlg.waitFor({ timeout: 8000 });
  await dlg.getByRole("button", { name: choice, exact: true }).click();
  if (anchorRole) {
    await dlg.getByRole("group", { name: /Parentesco de la persona ancla/i }).getByRole("button", { name: anchorRole, exact: true }).click();
  }
  await page.fill("#p-first", first);
  if (gender) {
    await dlg.getByRole("combobox").click();
    await page.getByRole("option", { name: gender, exact: true }).click();
  }
  await dlg.getByRole("button", { name: "Añadir al árbol" }).click();
  await page.locator('[role="dialog"]', { hasText: "Añadir un familiar" }).waitFor({ state: "detached", timeout: 10000 });
}

/** Abre el editor de relaciones de una persona desde su ficha en el árbol. */
async function openRelations(page, name) {
  const sheet = await openSheet(page, name);
  await sheet.getByRole("button", { name: /Editar relaciones/i }).click();
  const dlg = page.locator('[role="dialog"]', { hasText: "Relaciones de" }).last();
  await dlg.waitFor({ timeout: 8000 });
  return dlg;
}

// ============================================================================
// PROBLEMA 1 · Parentesco
// ============================================================================
const roles = { email: `roles.${stamp}@raices.test`, family: `Familia Roles ${stamp}`, self: "Elena", mother: `Marta Rol ${stamp}`, father: `Andrés Rol ${stamp}`, partner: `Pablo Rol ${stamp}` };
roles.motherFirst = roles.mother.split(" ").slice(0, 2).join(" ");

await scenario("Parentesco 1: crear madre y padre (sin género), editarlos y comprobar la base de datos", async () => {
  const { ctx, page, errors } = await newPage();
  await signup(page, { name: roles.self, email: roles.email });
  await page.getByRole("button", { name: /Crear una familia nueva/i }).click();
  await page.fill("#family-name", roles.family);
  await page.getByRole("button", { name: /Crear nuestra familia/i }).click();
  await page.getByRole("button", { name: /Quiero un perfil completo/i }).click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: /Entrar en Raíces/i }).click();
  await page.waitForURL("**/app", { timeout: 25000 });

  const familyId = sql(`select id from public.families where name = '${roles.family}'`);
  const selfPerson = sqlJson(`select id, gender from public.people where family_id = '${familyId}' and user_id is not null`)[0];
  check(!!familyId && !!selfPerson?.id, "Familia y ficha propia creadas", `ficha propia sin género (${selfPerson?.gender})`);

  // --- Añadir madre (rol explícito; género sin especificar a propósito) ---
  await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await waitCards(page, 1);
  await page.waitForTimeout(700);
  await addRelativeFromHeader(page, { choice: "Es su madre", first: roles.motherFirst, last: `Rol ${stamp}` });
  await waitCards(page, 2);
  ok("La madre aparece en el árbol al instante (2 tarjetas, sin recargar)");

  const mother = sqlJson(`select id, gender from public.people where family_id = '${familyId}' and first_name = '${roles.motherFirst}'`)[0];
  const motherRel = sqlJson(`select id, kind, role, from_person, to_person, created_at from public.relationships where family_id = '${familyId}' and to_person = '${selfPerson.id}'`)[0];
  check(motherRel?.kind === "parent" && motherRel?.role === "mother", "BD: la relación madre se guarda con role='mother' (from = madre)", JSON.stringify({ kind: motherRel?.kind, role: motherRel?.role }));
  check(motherRel?.from_person === mother?.id && motherRel?.to_person === selfPerson.id, "BD: dirección correcta madre → hija/o");
  check(mother?.gender === null, "La madre tiene género sin especificar (el parentesco no depende del género)");

  // --- Directorio: debe decir «Tu madre», nunca «Tu padre» ---
  await page.goto(`${BASE}/app/familia`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const motherCard = page.locator("a", { hasText: roles.motherFirst }).first();
  const motherCardText = (await motherCard.innerText()).replace(/\n+/g, " · ");
  check(/tu madre/i.test(motherCardText) && !/tu padre/i.test(motherCardText), "Directorio: Marta aparece como «Tu madre» (no «Tu padre»)", motherCardText);
  (await page.getByText(roles.self).count()) > 0 ? ok("La familia muestra a sus miembros") : fail("No aparece la familia");

  // --- Editar ficha: apodo + género, recargar y comprobar persistencia ---
  await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await waitCards(page, 2);
  const mSheet = await openSheet(page, roles.motherFirst);
  await mSheet.getByRole("button", { name: /Editar ficha/i }).click();
  const editDlg = page.locator('[role="dialog"]', { hasText: "Editar ficha" }).last();
  await editDlg.waitFor({ timeout: 8000 });
  await page.fill("#p-nick", "La yaya");
  await editDlg.getByRole("combobox").click();
  await page.getByRole("option", { name: "Mujer", exact: true }).click();
  await editDlg.getByRole("button", { name: "Guardar cambios" }).click();
  await editDlg.waitFor({ state: "detached", timeout: 10000 });
  await page.waitForTimeout(800);
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitCards(page, 2);
  const motherAfterEdit = sqlJson(`select nickname, gender from public.people where id = '${mother.id}'`)[0];
  check(motherAfterEdit?.nickname === "La yaya" && motherAfterEdit?.gender === "female", "Editar ficha: apodo y género guardados y persistidos tras recargar", JSON.stringify(motherAfterEdit));
  const relAfterEdit = sqlJson(`select id, role from public.relationships where id = '${motherRel.id}'`)[0];
  check(relAfterEdit?.role === "mother", "Cambiar el género de la persona no altera su rol en la relación", JSON.stringify(relAfterEdit));

  // --- Corregir el parentesco sin borrar: Madre → Padre desde el editor de relaciones ---
  const relDlg = await openRelations(page, roles.motherFirst);
  let listText = (await relDlg.innerText()).replace(/\n+/g, " · ");
  check(/es su madre/i.test(listText), "El editor de relaciones muestra «es su madre»", listText.slice(0, 120));
  const relSelect = relDlg.getByRole("combobox").first();
  const currentRole = (await relSelect.innerText()).trim();
  check(/madre/i.test(currentRole), "El selector de parentesco muestra «Madre»", currentRole);
  await relSelect.click();
  await page.getByRole("option", { name: "Padre", exact: true }).click();
  await relDlg.getByText(/es su padre/i).first().waitFor({ timeout: 6000 });
  const afterChange = sqlJson(`select id, role, from_person, to_person from public.relationships where id = '${motherRel.id}'`)[0];
  check(afterChange?.role === "father", "BD: el cambio a «Padre» se guarda en la misma relación (sin borrar ni recrear)", JSON.stringify({ role: afterChange?.role }));
  check(afterChange?.from_person === motherRel.from_person && afterChange?.to_person === motherRel.to_person, "BD: la persona y la dirección no cambian al corregir el parentesco");
  check(mother?.id === sql(`select id from public.people where family_id = '${familyId}' and first_name = '${roles.motherFirst}'`), "BD: la ficha de la persona conserva su id (no se ha recreado)");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);

  // El cambio se refleja en el directorio
  await page.goto(`${BASE}/app/familia`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  const motherCardText2 = (await page.locator("a", { hasText: roles.motherFirst }).first().innerText()).replace(/\n+/g, " · ");
  check(/tu padre/i.test(motherCardText2), "El directorio refleja el cambio al instante («Tu padre»)", motherCardText2);

  // Y vuelve a «Madre»; recargar y comprobar
  await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await waitCards(page, 2);
  const relDlg2 = await openRelations(page, roles.motherFirst);
  await relDlg2.getByRole("combobox").first().click();
  await page.getByRole("option", { name: "Madre", exact: true }).click();
  await relDlg2.getByText(/es su madre/i).first().waitFor({ timeout: 6000 });
  await page.waitForTimeout(600);
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitCards(page, 2);
  const relDlg3 = await openRelations(page, roles.motherFirst);
  const persisted = (await relDlg3.getByRole("combobox").first().innerText()).trim();
  check(/madre/i.test(persisted), "Tras recargar la página el parentesco sigue siendo «Madre»", persisted);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  // --- Añadir padre: no debe tocar la relación de la madre ---
  await addRelativeFromHeader(page, { choice: "Es su padre", first: roles.father.split(" ").slice(0, 2).join(" "), last: `Rol ${stamp}` });
  await waitCards(page, 3);
  const fatherFirst = roles.father.split(" ").slice(0, 2).join(" ");
  const father = sqlJson(`select id, gender from public.people where family_id = '${familyId}' and first_name = '${fatherFirst}'`)[0];
  const allRels = sqlJson(`select id, kind, role, from_person, to_person, created_at from public.relationships where family_id = '${familyId}' order by created_at`);
  const mRelNow = allRels.find((r) => r.id === motherRel.id);
  const fRel = allRels.find((r) => r.to_person === selfPerson.id && r.id !== motherRel.id);
  check(allRels.length === 2, "BD: hay exactamente 2 relaciones (madre y padre)", `total=${allRels.length}`);
  check(fRel?.role === "father" && fRel?.from_person === father?.id, "BD: la relación padre se guarda con role='father'");
  check(mRelNow?.role === "mother" && mRelNow?.from_person === motherRel.from_person && mRelNow?.created_at === motherRel.created_at, "BD: añadir el padre no modifica la relación de la madre");

  await page.goto(`${BASE}/app/familia`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  const fCardText = (await page.locator("a", { hasText: fatherFirst }).first().innerText()).replace(/\n+/g, " · ");
  check(/tu padre/i.test(fCardText), "Directorio: el padre aparece como «Tu padre»", fCardText);

  // --- Ficha de la hija/o: etiquetas Madre / Padre en «Padres» ---
  await page.goto(`${BASE}/app/arbol/${selfPerson.id}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  const fichaBody = await page.locator("body").innerText();
  check(/padres/i.test(fichaBody) && /madre/i.test(fichaBody) && /padre/i.test(fichaBody), "Ficha: sección «Padres» con etiquetas «Madre» y «Padre»");
  const fatherFicha = (await page.locator("a", { hasText: fatherFirst }).first().innerText()).replace(/\n+/g, " · ");
  check(/tu padre/i.test(fatherFicha), "Ficha: el padre se muestra como «Tu padre»", fatherFicha);

  // --- Pareja + hijo/a: roles correctos y género independiente ---
  await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await waitCards(page, 3);
  await addRelativeFromHeader(page, { choice: "Es su pareja", first: "Pablo", last: `Rol ${stamp}`, gender: "Hombre" });
  await waitCards(page, 4);
  const partner = sqlJson(`select id from public.people where family_id = '${familyId}' and first_name = 'Pablo'`)[0];
  const partnerRel = sqlJson(`select id, kind, role from public.relationships where family_id = '${familyId}' and kind = 'partner'`)[0];
  check(partnerRel?.role === "partner" && partnerRel?.kind === "partner", "BD: la pareja se guarda con kind='partner' y role='partner'");

  await page.waitForTimeout(500);
  await addRelativeFromSheet(page, "Pablo", { choice: "Es su hijo/a", first: "Lucía", last: `Rol ${stamp}`, gender: "Mujer", anchorRole: "Padre" });
  await waitCards(page, 5);
  const child = sqlJson(`select id from public.people where family_id = '${familyId}' and first_name = 'Lucía'`)[0];
  const childRel = sqlJson(`select id, kind, role, from_person, to_person from public.relationships where family_id = '${familyId}' and from_person = '${partner.id}' and to_person = '${child.id}'`)[0];
  check(childRel?.role === "father", "BD: al añadir una hija con el rol explícito «Padre», la relación se guarda con role='father' (sin depender del género)", JSON.stringify(childRel?.role));

  // Editar una ficha con privacidad mínima no debe borrar sus datos enmascarados en la vista
  const pSheet = await openSheet(page, "Pablo");
  await pSheet.getByRole("button", { name: /Editar ficha/i }).click();
  const pEdit = page.locator('[role="dialog"]', { hasText: "Editar ficha" }).last();
  await pEdit.waitFor({ timeout: 8000 });
  await page.waitForTimeout(900);
  const editGenderShown = (await pEdit.getByRole("combobox").innerText()).trim();
  check(/hombre/i.test(editGenderShown), "Editar ficha: el formulario carga los datos reales aunque la vista los enmascare", editGenderShown);
  await page.fill("#p-nick", "Papi");
  await pEdit.getByRole("button", { name: "Guardar cambios" }).click();
  await pEdit.waitFor({ state: "detached", timeout: 10000 });
  await page.waitForTimeout(700);
  const pAfter = sqlJson(`select nickname, gender from public.people where id = '${partner.id}'`)[0];
  check(pAfter?.nickname === "Papi" && pAfter?.gender === "male", "Editar ficha: guardar no borra el género enmascarado (sigue siendo male)", JSON.stringify(pAfter));

  // Etiqueta dinámica en el diálogo según el género del hijo/a
  const sheetPablo = await openSheet(page, "Pablo");
  await sheetPablo.getByRole("button", { name: /Añadir un familiar/i }).click();
  const addDlg = page.locator('[role="dialog"]', { hasText: "Añadir un familiar" }).last();
  await addDlg.waitFor({ timeout: 8000 });
  await addDlg.getByRole("combobox").click();
  await page.getByRole("option", { name: "Mujer", exact: true }).click();
  const childBtnLabel = (await addDlg.getByRole("button", { name: /Es su hij/i }).first().innerText()).trim();
  check(childBtnLabel === "Es su hija", "El diálogo adapta la etiqueta al género («Es su hija»)", childBtnLabel);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");

  // Ficha de la hija: Lucía debe tener Madre (Marta) y Padre (Andrés y Pablo)
  await page.goto(`${BASE}/app/familia`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);
  const partnerCard = (await page.locator("a", { hasText: "Pablo" }).first().innerText()).replace(/\n+/g, " · ");
  check(/tu pareja/i.test(partnerCard), "Directorio: la pareja aparece como «Tu pareja»", partnerCard);

  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
  await ctx.close();
});

// ============================================================================
// PROBLEMA 2 · Invitaciones
// ============================================================================
const invites = { token1: null, link1: null, tokenExpired: null, tokenRevoked: null, tokenEmail: null, inviteeEmail: `sofia.${stamp}@raices.test`, loginEmail: `login.${stamp}@raices.test` };

await scenario("Invitaciones 1: generar enlace con caducidad, WhatsApp, copiar y sin duplicados", async () => {
  const { ctx, page, errors } = await newPage();
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signIn(page, "demo@raices.app");
  await page.goto(`${BASE}/app/familia`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const familyId = sql(`select id from public.families where invite_code = 'HERRERA1'`);

  // Antes: no debe haber enlaces abiertos activos en la familia recién sembrada
  const initial = Number(sql(`select count(*) from public.family_invites where family_id = '${familyId}' and email is null and accepted_at is null and revoked_at is null and (expires_at is null or expires_at > now())`));
  check(initial === 0, "Estado inicial: sin enlaces abiertos activos");

  // Caducidad: 7 días
  await page.getByRole("combobox", { name: "Caducidad del enlace" }).click();
  await page.getByRole("option", { name: "Caduca en 7 días", exact: true }).click();
  await page.getByRole("button", { name: "Crear enlace de invitación" }).click();
  const linkEl = page.getByTestId("invite-link");
  await linkEl.waitFor({ timeout: 10000 });
  await page.waitForFunction(() => /\/invitacion\/[a-f0-9]{24,}/.test(document.querySelector('[data-testid="invite-link"]')?.textContent ?? ""));
  const link = (await linkEl.innerText()).trim();
  const token = link.split("/invitacion/")[1];
  invites.token1 = token;
  invites.link1 = link;
  check(/^http:\/\/localhost:3000\/invitacion\/[a-f0-9]{40,}$/.test(link), "Enlace único generado con token largo", link);
  check(token.length >= 40, "El token tiene longitud segura", `${token.length} caracteres`);

  const row = sqlJson(`select token, email, expires_at, accepted_at, revoked_at, (expires_at - now()) as remaining from public.family_invites where token = '${token}'`)[0];
  const days = row ? Number(sql(`select extract(day from (expires_at - now()))::int from public.family_invites where token = '${token}'`)) : -1;
  check(row && row.email === null && row.accepted_at === null && row.revoked_at === null, "BD: invitación guardada (abierta, sin aceptar ni revocar)");
  check(days === 6, "BD: caducidad de 7 días aplicada", `quedan ~${days} días`);

  // WhatsApp
  const wa = page.locator('[data-testid="invite-featured"] a', { hasText: "Compartir por WhatsApp" });
  const waHref = await wa.getAttribute("href");
  const waText = decodeURIComponent((waHref ?? "").replace("https://wa.me/?text=", ""));
  check(waHref?.startsWith("https://wa.me/?text=") && waText.includes(link) && waText.includes("Familia Herrera"), "Botón WhatsApp con enlace completo y nombre de la familia", waText.replace(/\n/g, " | ").slice(0, 110));
  check((await wa.getAttribute("target")) === "_blank", "WhatsApp se abre en pestaña nueva");

  // Copiar enlace (portapapeles real)
  await page.getByTestId("invite-featured").getByRole("button", { name: "Copiar enlace de invitación", exact: true }).click();
  await page.locator("[data-sonner-toast]", { hasText: "Enlace copiado" }).first().waitFor({ timeout: 6000 });
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(clip === link, "Copiar enlace funciona (portapapeles)", clip);

  // Sin duplicados: pedir otro enlace abierto devuelve el mismo
  await page.getByRole("button", { name: "Crear enlace de invitación" }).click();
  await page.waitForTimeout(1500);
  const linkAfter = (await page.getByTestId("invite-link").innerText()).trim();
  const openCount = Number(sql(`select count(*) from public.family_invites where family_id = '${familyId}' and email is null and accepted_at is null and revoked_at is null and (expires_at is null or expires_at > now())`));
  check(linkAfter === link && openCount === 1, "Sin duplicados: volver a pedirlo reutiliza el mismo enlace", `activos=${openCount}`);

  // Invitación asociada a un correo
  await page.getByRole("textbox", { name: /Correo de la persona invitada/i }).fill(invites.inviteeEmail);
  await page.getByRole("button", { name: "Crear enlace de invitación" }).click();
  await page.waitForTimeout(1500);
  const emailLink = (await page.getByTestId("invite-link").innerText()).trim();
  check(emailLink !== link && emailLink.includes("/invitacion/"), "Se puede crear una invitación para un correo concreto", emailLink);
  const emailRow = sqlJson(`select token, email, expires_at from public.family_invites where email = '${invites.inviteeEmail}'`)[0];
  check(emailRow?.email === invites.inviteeEmail && !!emailRow?.token, "BD: invitación por correo guardada");
  invites.tokenEmail = emailRow?.token;

  (await page.getByTestId("invite-list").innerText()).includes("Activa") ? ok("La lista de invitaciones muestra el estado «Activa»") : fail("La lista no muestra invitaciones activas");
  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
  await ctx.close();
});

await scenario("Invitaciones 2: abrir el enlace desde otro móvil, registrarse, aceptar y quedar en la familia", async () => {
  check(!!invites.link1, "Hay un enlace que abrir (generado en el escenario anterior)");
  const familyId = sql(`select id from public.families where invite_code = 'HERRERA1'`);
  const membersBefore = Number(sql(`select count(*) from public.family_members where family_id = '${familyId}'`));

  // Contexto 2: usuario nuevo, sin sesión (otro dispositivo/móvil)
  const { ctx, page, errors } = await newPage({ width: 390, height: 844 });
  await page.goto(invites.link1, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
  const welcome = (await page.locator("body").innerText()).replace(/\n+/g, " | ");
  check(/Te invitan a Familia Herrera/.test(welcome), "Pantalla de bienvenida: «Te invitan a Familia Herrera»");
  check(/Lucía/.test(welcome), "La bienvenida muestra quién invita (Lucía)");
  check(/Enlace válido hasta el/.test(welcome), "La bienvenida muestra la caducidad del enlace");
  check((await page.getByRole("link", { name: "Crear mi cuenta y unirme" }).count()) === 1 && (await page.getByRole("link", { name: /Ya tengo cuenta: entrar/ }).count()) === 1, "Ofrece registrarse o iniciar sesión");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(!overflow, "La pantalla de invitación no desborda en móvil (390 px)");
  await page.screenshot({ path: "/Users/david/.hermes/cache/scratch/shots/invitacion-movil.png" });

  // Registro desde la invitación (conserva next)
  await page.getByRole("link", { name: "Crear mi cuenta y unirme" }).click();
  await page.waitForURL((u) => u.pathname === "/registro" && u.searchParams.get("next") === `/invitacion/${invites.token1}`, { timeout: 10000 });
  ok("El registro conserva el destino de la invitación");
  await page.fill("#display_name", "Sofía Invitada");
  await page.fill("#email", invites.inviteeEmail);
  await page.fill("#password", "raices-demo-2");
  await page.check('input[name="accept"]');
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => u.pathname === `/invitacion/${invites.token1}`, { timeout: 25000 });
  ok("Tras registrarse vuelve a la invitación (no se pierde el enlace)");

  await page.getByRole("button", { name: /Unirme a Familia Herrera/i }).click();
  await page.waitForURL((u) => u.pathname === "/bienvenida" && u.searchParams.get("recien") === "1", { timeout: 25000 });
  await page.getByText(/Ya formas parte de «Familia Herrera»/).waitFor({ timeout: 8000 });
  ok("Aceptar la invitación lleva a elegir ficha en la familia correcta");

  await page.getByRole("button", { name: /No soy ninguna de estas personas/i }).click();
  await page.getByRole("button", { name: /Quiero un perfil completo/i }).waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: /Quiero un perfil completo/i }).click();
  await page.getByRole("button", { name: /Entrar en Raíces/i }).click();
  await page.waitForURL((u) => u.pathname === "/app", { timeout: 25000 });
  await page.waitForTimeout(1200);

  const home = await page.locator("body").innerText();
  check(/Familia Herrera/.test(home), "El nuevo usuario entra en «Familia Herrera»");
  await page.goto(`${BASE}/app/familia`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const fam = await page.locator("body").innerText();
  check(fam.includes(invites.inviteeEmail) && fam.includes("Sofía"), "Aparece en «Mi familia» de los Herrera con su cuenta");
  check((await page.getByText("Invitar a la familia").count()) === 0, "El nuevo miembro no ve el panel de administración de invitaciones");

  // Base de datos
  const inviteRow = sqlJson(`select accepted_at, accepted_by, revoked_at from public.family_invites where token = '${invites.token1}'`)[0];
  const userId = sql(`select id from auth.users where email = '${invites.inviteeEmail}'`);
  const membership = sqlJson(`select family_id, role from public.family_members where user_id = '${userId}'`);
  const person = sqlJson(`select id, family_id, user_id from public.people where family_id = '${familyId}' and user_id = '${userId}'`);
  check(!!inviteRow?.accepted_at && inviteRow?.accepted_by === userId, "BD: la invitación queda marcada como aceptada por este usuario");
  check(membership.length === 1 && membership[0].family_id === familyId && membership[0].role === "member", "BD: el usuario pertenece exactamente a la familia Herrera", JSON.stringify(membership));
  check(person.length === 1 && person[0].user_id === userId, "BD: tiene ficha propia vinculada en la familia correcta");
  check(Number(sql(`select count(*) from public.family_members where family_id = '${familyId}'`)) === membersBefore + 1, "BD: la familia tiene un miembro más");

  // Reutilizar el enlace: ya no vale
  await ctx.close();
  const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page3 = await ctx3.newPage();
  await page3.goto(invites.link1, { waitUntil: "domcontentloaded" });
  await page3.waitForTimeout(500);
  check(/Esta invitación ya se ha utilizado/.test(await page3.locator("body").innerText()), "El mismo enlace no se puede reutilizar («ya se ha utilizado»)");
  check((await page3.getByRole("link", { name: "Crear mi cuenta y unirme" }).count()) === 0, "Enlace usado: no ofrece registrarse");

  // Token inexistente
  await page3.goto(`${BASE}/invitacion/${"0".repeat(64)}`, { waitUntil: "domcontentloaded" });
  await page3.waitForTimeout(400);
  check(/No encontramos esta invitación/.test(await page3.locator("body").innerText()), "Token inventado: «No encontramos esta invitación»");
  await ctx3.close();
  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
});

await scenario("Invitaciones 3: invitación para otro correo, caducada y revocada", async () => {
  const familyId = sql(`select id from public.families where invite_code = 'HERRERA1'`);
  const emailToken = invites.tokenEmail;

  // a) Invitación atada a un correo: otro usuario inicia sesión y no puede aceptarla
  const { ctx, page, errors } = await newPage();
  await signIn(page, "carlos@raices.app");
  await page.goto(`${BASE}/invitacion/${emailToken}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
  const acceptBtn = page.getByRole("button", { name: /Unirme a/i });
  check((await acceptBtn.count()) === 1, "Usuario con sesión ve el botón de unirse");
  await acceptBtn.click();
  const alertBox = page.locator('main div[role="alert"]').first();
  await alertBox.waitFor({ timeout: 8000 });
  const alert = await alertBox.innerText();
  check(/para otro correo/i.test(alert), "Invitación por correo: otra cuenta no puede aceptarla", alert);
  const carlosRows = sqlJson(`select family_id from public.family_members where user_id = (select id from auth.users where email = 'carlos@raices.app')`);
  check(carlosRows.length === 1, "BD: Carlos no ha ganado ninguna pertenencia nueva", `pertenencias=${carlosRows.length}`);
  check(sql(`select coalesce(accepted_at::text, '') from public.family_invites where token = '${emailToken}'`) === "", "BD: la invitación por correo sigue sin aceptar");
  await ctx.close();

  // b) Preparar enlaces nuevos como administradora: uno que caducará y otro que se revocará
  const { ctx: ctxA, page: pageA } = await newPage();
  await signIn(pageA, "demo@raices.app");
  await pageA.goto(`${BASE}/app/familia`, { waitUntil: "domcontentloaded" });
  await pageA.waitForTimeout(1200);

  // Al existir aún la invitación por correo (activa), para crear otro enlace abierto usamos el formulario sin correo
  await pageA.getByRole("button", { name: "Crear enlace de invitación" }).click();
  await pageA.waitForTimeout(1500);
  const tokenA = (await pageA.getByTestId("invite-link").innerText()).trim().split("/invitacion/")[1];
  invites.tokenExpired = tokenA;
  check(!!tokenA && tokenA !== invites.token1, "Nuevo enlace generado tras aceptar el primero");

  // Simular el paso del tiempo: caducar ese enlace en la BD
  sql(`update public.family_invites set expires_at = now() - interval '1 hour' where token = '${tokenA}'`);

  {
    const c = await browser.newContext();
    const p = await c.newPage();
    await p.goto(`${BASE}/invitacion/${tokenA}`, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(400);
    check(/Esta invitación ha caducado/.test(await p.locator("body").innerText()), "Enlace caducado: «Esta invitación ha caducado»");
    check((await p.getByRole("button", { name: /Unirme a/i }).count()) === 0, "Enlace caducado: no permite unirse");
    await c.close();
  }

  // c) Revocar desde la interfaz
  await pageA.reload({ waitUntil: "domcontentloaded" });
  const createBtn = pageA.getByRole("button", { name: "Crear enlace de invitación" });
  await createBtn.waitFor({ timeout: 15000 });
  await pageA.waitForTimeout(1500);
  if (await pageA.getByTestId("invite-link").count()) {
    // Si aún quedara un enlace activo, se revoca antes de crear el siguiente
    await pageA.getByTestId("invite-link").waitFor({ state: "detached", timeout: 1000 }).catch(() => undefined);
  }
  await createBtn.click();
  const linkB = pageA.getByTestId("invite-link");
  await linkB.waitFor({ timeout: 20000 });
  const tokenB = (await linkB.innerText()).trim().split("/invitacion/")[1];
  invites.tokenRevoked = tokenB;
  check(!!tokenB && tokenB !== tokenA, "Se puede crear un enlace nuevo cuando el anterior ha caducado");
  await pageA.getByRole("button", { name: "Revocar enlace de invitación" }).click();
  await pageA.getByRole("button", { name: "Revocar", exact: true }).click();
  await pageA.locator("[data-sonner-toast]", { hasText: "Invitación revocada" }).first().waitFor({ timeout: 8000 });
  const revokedAt = sql(`select coalesce(revoked_at::text, '') from public.family_invites where token = '${tokenB}'`);
  check(!!revokedAt, "BD: la invitación revocada tiene revoked_at", revokedAt);
  {
    const c = await browser.newContext();
    const p = await c.newPage();
    await p.goto(`${BASE}/invitacion/${tokenB}`, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(400);
    check(/Esta invitación ha sido revocada/.test(await p.locator("body").innerText()), "Enlace revocado: «Esta invitación ha sido revocada»");
    await c.close();
  }
  await ctxA.close();
});

await scenario("Invitaciones 4: un usuario con cuenta existente inicia sesión desde el enlace y se une", async () => {
  // Cuenta creada antes, sin familia (se registra y abandona el onboarding)
  {
    const { ctx, page } = await newPage();
    await signup(page, { name: `Luis Login`, email: invites.loginEmail });
    await ctx.close();
  }
  // La administradora crea un enlace nuevo
  const { ctx: ctxA, page: pageA } = await newPage();
  await signIn(pageA, "demo@raices.app");
  await pageA.goto(`${BASE}/app/familia`, { waitUntil: "domcontentloaded" });
  await pageA.waitForTimeout(1200);
  await pageA.getByRole("button", { name: "Crear enlace de invitación" }).waitFor({ timeout: 15000 });
  await pageA.waitForTimeout(1500);
  await pageA.getByRole("button", { name: "Crear enlace de invitación" }).click();
  const linkC = pageA.getByTestId("invite-link");
  await linkC.waitFor({ timeout: 20000 });
  const tokenC = (await linkC.innerText()).trim().split("/invitacion/")[1];
  await ctxA.close();

  const { ctx: ctxL, page: pageL, errors: errorsL } = await newPage({ width: 390, height: 844 });
  await pageL.goto(`${BASE}/invitacion/${tokenC}`, { waitUntil: "domcontentloaded" });
  await pageL.waitForTimeout(500);
  await pageL.getByRole("link", { name: /Ya tengo cuenta: entrar/ }).click();
  await pageL.waitForURL((u) => u.pathname === "/entrar" && u.searchParams.get("next") === `/invitacion/${tokenC}`, { timeout: 10000 });
  await pageL.fill("#email", invites.loginEmail);
  await pageL.fill("#password", "raices-demo-2");
  await pageL.click('button[type="submit"]');
  await pageL.waitForURL((u) => u.pathname === `/invitacion/${tokenC}`, { timeout: 25000 });
  ok("Iniciar sesión desde la invitación devuelve a la invitación");
  await pageL.getByRole("button", { name: /Unirme a Familia Herrera/i }).click();
  await pageL.waitForURL((u) => u.pathname === "/bienvenida" && u.searchParams.get("recien") === "1", { timeout: 25000 });
  await pageL.getByRole("button", { name: /No soy ninguna de estas personas/i }).click();
  await pageL.getByRole("button", { name: /Quiero un perfil completo/i }).waitFor({ timeout: 10000 });
  await pageL.getByRole("button", { name: /Quiero un perfil completo/i }).click();
  await pageL.getByRole("button", { name: /Entrar en Raíces/i }).click();
  await pageL.waitForURL((u) => u.pathname === "/app", { timeout: 25000 });
  const uid = sql(`select id from auth.users where email = '${invites.loginEmail}'`);
  const famId = sql(`select family_id from public.family_members where user_id = '${uid}'`);
  const herrera = sql(`select id from public.families where invite_code = 'HERRERA1'`);
  check(famId === herrera, "BD: el usuario que inicia sesión queda en la familia Herrera");
  await pageL.goto(`${BASE}/app/familia`, { waitUntil: "domcontentloaded" });
  await pageL.waitForTimeout(1200);
  check((await pageL.locator("body").innerText()).includes(invites.loginEmail), "Aparece en «Mi familia» tras unirse");
  errorsL.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errorsL.slice(0, 2).join(" | "));
  await ctxL.close();
});

await browser.close();

const passed = results.filter((r) => r.passed).length;
console.log(`\n${passed}/${results.length} comprobaciones superadas.`);
if (passed < results.length) {
  console.log("\nFallos:");
  for (const r of results.filter((x) => !x.passed)) console.log(`  - ${r.name}${r.detail ? ` — ${r.detail}` : ""}`);
  process.exit(1);
}
