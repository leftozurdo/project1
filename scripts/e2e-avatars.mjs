/**
 * Pruebas de la biblioteca de avatares ilustrados de RAÍCES:
 *   - Los 20 SVG existen, son únicos y se sirven correctamente.
 *   - Las fichas nuevas reciben una ilustración por defecto (estable por persona).
 *   - Consistencia en árbol, ficha, directorio, muro, comentarios, mensajes, voz e invitación.
 *   - En «Mi perfil» se puede cambiar de ilustración, subir fotografía y alternar
 *     entre ilustración y fotografía sin perder la fotografía.
 *
 * Requisito: servidor en marcha y semilla cargada (npm run seed).
 * Uso: node scripts/e2e-avatars.mjs [baseUrl]
 */
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = process.env.SHOTS_DIR ?? "/Users/david/.hermes/cache/scratch/e2e";
mkdirSync(OUT, { recursive: true });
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

function sql(query) {
  return execFileSync("docker", ["exec", "supabase_db_RAICES", "psql", "-U", "postgres", "-d", "postgres", "-Atc", query], {
    encoding: "utf8",
  }).trim();
}
function sqlJson(query) {
  return JSON.parse(sql(`select coalesce(json_agg(t), '[]'::json) from (${query}) t`) || "[]");
}

// Catálogo generado por scripts/generate-avatars.mjs
const catalogSrc = readFileSync(join(process.cwd(), "src/lib/avatar-catalog.ts"), "utf8");
const CATALOG = [...catalogSrc.matchAll(/\{\s*key: "([a-z0-9-]+)",\s*label: "([^"]+)"\s*\}/g)].map((m) => ({ key: m[1], label: m[2] }));
const KEYS = CATALOG.map((c) => c.key);

/** Mismo cálculo que defaultIllustrationKey() en src/lib/avatars.ts */
function defaultKeyFor(id) {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return KEYS[Math.abs(hash) % KEYS.length];
}

const browser = await chromium.launch({ channel: "chromium" });

async function newPage(viewport = { width: 1360, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  return { ctx, page, errors };
}

async function signup(page, { name, email, password = "raices-demo-2" }) {
  await page.goto(`${BASE}/registro`, { waitUntil: "domcontentloaded" });
  await page.fill("#display_name", name);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.check('input[name="accept"]');
  await page.click('button[type="submit"]');
  await page.waitForURL("**/bienvenida", { timeout: 25000 });
}

async function signIn(page, email, password = "raices-demo") {
  await page.goto(`${BASE}/entrar`, { waitUntil: "domcontentloaded" });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => u.pathname.startsWith("/app"), { timeout: 25000 });
}

async function waitCards(page, n) {
  await page.waitForFunction((count) => document.querySelectorAll("[data-tree-card]").length === count, n, { timeout: 12000 });
}

/** Espera a que las ilustraciones visibles terminen de cargar (son SVG ligeros). */
async function waitAvatarsLoaded(page) {
  await page
    .waitForFunction(
      () => {
        const imgs = [...document.querySelectorAll('img[src^="/avatars/"]')];
        return (
          imgs.length > 0 &&
          imgs.every((i) => {
            if (i.complete) return i.naturalWidth > 0; // cargada: debe ser válida
            const r = i.getBoundingClientRect();
            const visible = r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
            return !visible; // las de fuera de pantalla pueden estar en carga diferida (lazy)
          })
        );
      },
      null,
      { timeout: 6000 },
    )
    .catch(() => {});
}

/** Cuenta imágenes de avatar ilustradas y comprueba que ninguna esté rota. */
async function avatarStats(page) {
  return page.evaluate(() => {
    const imgs = [...document.querySelectorAll('img[src^="/avatars/"]')];
    return {
      count: imgs.length,
      broken: imgs.filter((i) => i.complete && i.naturalWidth === 0).length,
      srcs: [...new Set(imgs.map((i) => i.getAttribute("src")))],
    };
  });
}

const selfEmail = `iris.${stamp}@raices.test`;
const familyName = `Familia Avatares ${stamp}`;

// ============================================================================
await scenario("Biblioteca de avatares: 20 ilustraciones SVG únicas y válidas", async () => {
  check(CATALOG.length === 20, "El catálogo contiene 20 personajes", `${CATALOG.length}`);
  const hashes = new Set();
  let allOk = true;
  for (const c of CATALOG) {
    const res = await fetch(`${BASE}/avatars/${c.key}.svg`);
    const body = await res.text();
    const type = res.headers.get("content-type") ?? "";
    if (res.status !== 200 || !type.includes("image/svg+xml") || !body.includes("<svg") || !body.includes('viewBox=\"0 0 1000 1000\"')) {
      allOk = false;
      fail(`SVG inválido: ${c.key}`, `HTTP ${res.status} · ${type}`);
    }
    hashes.add(createHash("sha1").update(body).digest("hex"));
  }
  check(allOk, "Los 20 SVG responden 200 con contenido SVG 1000×1000");
  check(hashes.size === 20, "Cada personaje es una ilustración distinta", `${hashes.size} únicas`);
  check(
    CATALOG.every((c) => c.label.length > 2),
    "Todos los personajes tienen etiqueta descriptiva",
  );
});

// ============================================================================
await scenario("Fichas nuevas: ilustración ilustrada por defecto y elección en Mi perfil", async () => {
  const { ctx, page, errors } = await newPage();
  await signup(page, { name: "Iris", email: selfEmail });
  await page.getByRole("button", { name: /Crear una familia nueva/i }).click();
  await page.fill("#family-name", familyName);
  await page.getByRole("button", { name: /Crear nuestra familia/i }).click();
  await page.getByRole("button", { name: /Quiero un perfil completo/i }).click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: /Entrar en Raíces/i }).click();
  await page.waitForURL(/\/app(\/|$)/, { timeout: 25000 });

  const userId = sql(`select id from auth.users where email = '${selfEmail}'`);
  const selfPerson = sqlJson(`select id, avatar_path, avatar_illustration from public.people where user_id = '${userId}'`)[0];

  // Árbol: la ficha propia sin foto muestra la ilustración por defecto
  await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await waitCards(page, 1);
  const card = await page.locator("[data-tree-card]").first().innerHTML();
  const expectedDefault = `/avatars/${defaultKeyFor(selfPerson.id)}.svg`;
  check(card.includes(`src="${expectedDefault}"`), "Ficha nueva sin foto: ilustración por defecto en el árbol", expectedDefault);
  await waitAvatarsLoaded(page);
  const stats0 = await avatarStats(page);
  check(stats0.count >= 1 && stats0.broken === 0, "La ilustración por defecto carga correctamente", `${stats0.count} imágenes`);
  check(selfPerson.avatar_path === null && selfPerson.avatar_illustration === null, "BD: la ficha nace sin foto y sin ilustración elegida (se asigna automáticamente)");

  // Añadir familiar: también recibe ilustración por defecto
  await page.waitForTimeout(900); // hidratación del cliente antes de abrir el diálogo
  await page.getByRole("button", { name: /^Añadir familiar$/i }).click();
  const dlg = page.locator('[role="dialog"]', { hasText: "Añadir un familiar" }).last();
  await dlg.waitFor({ timeout: 8000 });
  await dlg.getByRole("button", { name: "Es su madre", exact: true }).click();
  await page.fill("#p-first", "Nora");
  await page.fill("#p-last", `Avatar ${stamp}`);
  await dlg.getByRole("button", { name: "Añadir al árbol" }).click();
  await page.locator('[role="dialog"]', { hasText: "Añadir un familiar" }).waitFor({ state: "detached", timeout: 10000 });
  await waitCards(page, 2);
  const cards = await page.locator("[data-tree-card]").evaluateAll((els) => els.map((e) => e.innerHTML));
  check(cards.every((c) => c.includes('src="/avatars/')), "Familiar nuevo: también tiene ilustración (2 tarjetas con avatar ilustrado)");
  const newPerson = sqlJson(`select id, avatar_path, avatar_illustration from public.people where first_name = 'Nora' and family_id = (select id from public.families where name = '${familyName}')`)[0];
  check(newPerson && newPerson.avatar_path === null && newPerson.avatar_illustration === null, "BD: la ficha nueva no necesita escritura extra (ilustración automática)");
  await waitAvatarsLoaded(page);
  const stats1 = await avatarStats(page);
  check(stats1.broken === 0 && stats1.count >= 2, "Las dos ilustraciones cargan (sin imágenes rotas)", `${stats1.count} imágenes`);

  // Directorio
  await page.goto(`${BASE}/app/familia`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const statsDir = await avatarStats(page);
  check(statsDir.count >= 2 && statsDir.broken === 0, "Directorio: avatares ilustrados en las fichas", `${statsDir.count} imágenes`);

  // Mi perfil: etiqueta de modo, biblioteca y elección
  await page.goto(`${BASE}/app/perfil`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const mode0 = (await page.getByTestId("avatar-mode").innerText()).trim();
  check(/Ilustración automática/i.test(mode0), "Mi perfil: indica «Ilustración automática»", mode0);
  await page.getByRole("button", { name: /Elegir ilustración/i }).click();
  const pickerButtons = page.getByRole("group", { name: "Biblioteca de avatares ilustrados" }).getByRole("button");
  await pickerButtons.first().waitFor({ timeout: 6000 });
  check((await pickerButtons.count()) === 20, "La biblioteca muestra los 20 avatares", `${await pickerButtons.count()}`);
  await page.getByRole("button", { name: "Ilustración: Rizos oscuros", exact: true }).click();
  await page.locator("[data-sonner-toast]", { hasText: "Ilustración elegida" }).first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(700);
  const afterPick = sqlJson(`select avatar_illustration, avatar_path from public.people where id = '${selfPerson.id}'`)[0];
  check(afterPick.avatar_illustration === "maria" && afterPick.avatar_path === null, "BD: la ilustración elegida se guarda en la ficha", JSON.stringify(afterPick));
  const mode1 = (await page.getByTestId("avatar-mode").innerText()).trim();
  check(/Ilustración · Rizos oscuros/i.test(mode1), "Mi perfil muestra «Ilustración · Rizos oscuros»", mode1);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  const treeAfterReload = async () => {
    await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
    await waitCards(page, 2);
    return page.locator("[data-tree-card]").evaluateAll((els) => els.map((e) => e.innerHTML));
  };
  const cardsAfter = await treeAfterReload();
  check(cardsAfter.some((c) => c.includes('src="/avatars/maria.svg"')), "El árbol refleja la ilustración elegida");
  await page.goto(`${BASE}/app/perfil`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);
  const selfAsImg = await page.locator("aside").first().locator("img").first().getAttribute("src");
  check(selfAsImg === "/avatars/maria.svg", "Tras recargar, el avatar del perfil conserva la ilustración elegida", selfAsImg);

  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
  await ctx.close();
});

// ============================================================================
await scenario("Demo: consistencia de avatares en árbol, fichas, muro, comentarios, mensajes y voz", async () => {
  const { ctx, page, errors } = await newPage();
  await signIn(page, "demo@raices.app");

  const pages = [
    { path: "/app/arbol", min: 10, name: "Árbol genealógico" },
    { path: "/app/familia", min: 10, name: "Mi familia / directorio" },
    { path: "/app/muro", min: 2, name: "Muro" },
    { path: "/app/mensajes", min: 1, name: "Mensajes" },
    { path: "/app/voz", min: 1, name: "Mi voz" },
    { path: "/app/album", min: 1, name: "Álbum" },
    { path: "/app", min: 1, name: "Inicio" },
  ];
  for (const p of pages) {
    await page.goto(`${BASE}${p.path}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1900);
    await waitAvatarsLoaded(page);
    const st = await avatarStats(page);
    check(st.count >= p.min && st.broken === 0, `${p.name}: avatares ilustrados y ninguno roto`, `${st.count} imágenes, ${st.broken} rotas`);
  }

  // Tarjetas concretas del árbol con su ilustración asignada en la semilla
  await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2000);
  for (const [name, key] of [["Lucía", "lucia"], ["Carmen", "carmen"], ["Rosa", "rosa"], ["Carlos", "carlos"], ["María", "maria"]]) {
    const html = await page.locator("[data-tree-card]", { hasText: name }).first().innerHTML();
    check(html.includes(`src="/avatars/${key}.svg"`), `Árbol: ${name} usa su ilustración «${key}»`);
  }

  // Ficha completa
  const luciaId = sql(`select id from public.people where first_name = 'Lucía' and family_id = (select id from families where invite_code = 'HERRERA1')`);
  await page.goto(`${BASE}/app/arbol/${luciaId}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const fichaHtml = await page.locator("section").first().innerHTML();
  check(fichaHtml.includes("/avatars/lucia.svg"), "Ficha de persona: muestra la ilustración en grande");
  await waitAvatarsLoaded(page);
  const stFicha = await avatarStats(page);
  check(stFicha.count >= 2 && stFicha.broken === 0, "Ficha: ilustraciones de la familia cargan correctamente", `${stFicha.count} imágenes`);

  // Comentarios del muro: el avatar del comentarista es ilustrado
  await page.goto(`${BASE}/app/muro`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2200);
  const commentAvatars = await page.evaluate(() => {
    const commentImgs = [...document.querySelectorAll("img[src^='/avatars/']")];
    return commentImgs.length;
  });
  check(commentAvatars >= 3, "Muro y comentarios: avatares ilustrados en publicaciones y comentarios", `${commentAvatars} imágenes`);

  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
  await ctx.close();
});

// ============================================================================
await scenario("Mi perfil: alternar ilustración y fotografía sin perder la fotografía personal", async () => {
  const { ctx, page, errors } = await newPage();
  await signIn(page, "demo@raices.app");
  const luciaId = sql(`select id from public.people where first_name = 'Lucía' and family_id = (select id from families where invite_code = 'HERRERA1')`);

  // Segundo contexto (Carmen) para comprobar lo que ve el resto de la familia
  const other = await newPage();
  await signIn(other.page, "carmen@raices.app");
  const luciaCardAsCarmen = async () => {
    await other.page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
    await other.page.waitForTimeout(1600);
    return other.page.locator("[data-tree-card]", { hasText: "Lucía" }).first().innerHTML();
  };

  await page.goto(`${BASE}/app/perfil`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1300);
  const mode0 = (await page.getByTestId("avatar-mode").innerText()).trim();
  check(/Ilustración · Melena ondulada/i.test(mode0), "Lucía parte de su ilustración de la biblioteca", mode0);

  // 1) Cambiar a otra ilustración
  await page.getByRole("button", { name: /Elegir ilustración/i }).click();
  await page.getByRole("button", { name: "Ilustración: Abuelo con bigote", exact: true }).click();
  await page.locator("[data-sonner-toast]", { hasText: "Ilustración elegida" }).first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(600);
  let row = sqlJson(`select avatar_path, avatar_illustration from public.people where id = '${luciaId}'`)[0];
  check(row.avatar_illustration === "manuel" && row.avatar_path === null, "BD: Lucía cambia a la ilustración «Abuelo con bigote»");
  check((await luciaCardAsCarmen()).includes("/avatars/manuel.svg"), "Carmen ve la nueva ilustración de Lucía en el árbol");

  // 2) Subir una fotografía personal (se genera un PNG real)
  const photoPath = join(OUT, `foto-prueba-${stamp}.png`);
  writeFileSync(photoPath, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
  await page.locator("#avatar-input").setInputFiles(photoPath);
  await page.locator("[data-sonner-toast]", { hasText: "Fotografía actualizada" }).first().waitFor({ timeout: 12000 });
  await page.waitForTimeout(900);
  row = sqlJson(`select avatar_path, avatar_illustration from public.people where id = '${luciaId}'`)[0];
  const storedPhoto = row.avatar_path;
  check(!!storedPhoto && row.avatar_illustration === null, "BD: la fotografía se sube a Storage y pasa a mostrarse", storedPhoto ?? "sin ruta");
  const modePhoto = (await page.getByTestId("avatar-mode").innerText()).trim();
  check(/Tu fotografía/i.test(modePhoto), "Mi perfil indica «Tu fotografía»", modePhoto);
  const photoSrc = await page.locator("aside").first().locator("img").first().getAttribute("src");
  check(!!photoSrc && (photoSrc.includes("/storage/") || photoSrc.includes("token=")) && !photoSrc.startsWith("/avatars/"), "El avatar muestra la fotografía personal (URL firmada)", photoSrc?.slice(0, 60));
  const carmenPhotoCard = await luciaCardAsCarmen();
  check(carmenPhotoCard.includes("/storage/") || carmenPhotoCard.includes("token="), "El resto de la familia ve la fotografía personal de Lucía");

  // 3) Cambiar a ilustración conservando la fotografía
  await page.goto(`${BASE}/app/perfil`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: /Elegir ilustración/i }).click();
  await page.getByRole("button", { name: "Ilustración: Abuela con gafas", exact: true }).click();
  await page.locator("[data-sonner-toast]", { hasText: "Ilustración elegida" }).first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(700);
  row = sqlJson(`select avatar_path, avatar_illustration from public.people where id = '${luciaId}'`)[0];
  check(row.avatar_illustration === "carmen" && row.avatar_path === storedPhoto, "BD: al elegir ilustración se conserva la fotografía guardada", JSON.stringify({ illustration: row.avatar_illustration, photo: !!row.avatar_path }));
  const storedOk = Number(sql(`select count(*) from storage.objects where bucket_id = 'raices' and name = '${storedPhoto}'`));
  check(storedOk === 1, "El archivo de la fotografía sigue en Storage (no se borra)", storedPhoto);
  check((await luciaCardAsCarmen()).includes("/avatars/carmen.svg"), "Con ilustración elegida, el árbol muestra la ilustración");

  // 4) Volver a la fotografía sin volver a subirla
  await page.goto(`${BASE}/app/perfil`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1100);
  const photoBtn = page.getByRole("button", { name: "Usar mi fotografía", exact: true });
  check((await photoBtn.count()) === 1, "Mi perfil ofrece «Usar mi fotografía»");
  await photoBtn.click();
  await page.locator("[data-sonner-toast]", { hasText: "Mostrando tu fotografía" }).first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(700);
  row = sqlJson(`select avatar_path, avatar_illustration from public.people where id = '${luciaId}'`)[0];
  check(row.avatar_illustration === null && row.avatar_path === storedPhoto, "BD: vuelve a mostrarse la fotografía (misma ruta, sin re-subir)");
  const backSrc = await page.locator("aside").first().locator("img").first().getAttribute("src");
  check(!!backSrc && !backSrc.startsWith("/avatars/"), "El avatar vuelve a ser la fotografía personal");
  check((await luciaCardAsCarmen()).includes("/storage/") || (await luciaCardAsCarmen()).includes("token="), "El resto de la familia vuelve a ver la fotografía");

  // Limpieza: quitar la fotografía de prueba y dejar a Lucía con su ilustración original
  await page.goto(`${BASE}/app/perfil`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: /Quitar fotografía/i }).click();
  await page.locator("[data-sonner-toast]", { hasText: "Fotografía quitada" }).first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Elegir ilustración/i }).click();
  await page.getByRole("button", { name: "Ilustración: Melena ondulada", exact: true }).click();
  await page.locator("[data-sonner-toast]", { hasText: "Ilustración elegida" }).first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(600);
  row = sqlJson(`select avatar_path, avatar_illustration from public.people where id = '${luciaId}'`)[0];
  check(row.avatar_path === null && row.avatar_illustration === "lucia", "Limpieza: Lucía queda como al principio (ilustración «lucia», sin foto)");
  check(Number(sql(`select count(*) from storage.objects where bucket_id = 'raices' and name = '${storedPhoto}'`)) === 1, "La fotografía de prueba tampoco se borra de Storage");

  errors.length === 0 && other.errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", [...errors, ...other.errors].slice(0, 2).join(" | "));
  await ctx.close();
  await other.ctx.close();
});

// ============================================================================
await scenario("Invitación: la bienvenida también usa los avatares ilustrados", async () => {
  const { ctx, page, errors } = await newPage();
  await signIn(page, "demo@raices.app");
  await page.goto(`${BASE}/app/familia`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1600);
  let link = "";
  if ((await page.getByTestId("invite-link").count()) > 0) {
    link = (await page.getByTestId("invite-link").innerText()).trim();
  } else {
    await page.getByRole("button", { name: "Crear enlace de invitación" }).click();
    await page.getByTestId("invite-link").waitFor({ timeout: 15000 });
    link = (await page.getByTestId("invite-link").innerText()).trim();
  }
  check(/\/invitacion\/[a-f0-9]{40,}$/.test(link), "Enlace de invitación disponible para la prueba", link.slice(-16));

  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const m = await mctx.newPage();
  await m.goto(link, { waitUntil: "domcontentloaded" });
  await m.waitForTimeout(1000);
  await waitAvatarsLoaded(m);
  const st = await avatarStats(m);
  check(st.count >= 4 && st.broken === 0, "La bienvenida de invitación muestra avatares ilustrados (móvil)", `${st.count} imágenes`);
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(!overflow, "Sin desbordes en la invitación a 390 px");
  await mctx.close();

  // Limpieza: revocar el enlace abierto creado para la prueba
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const revokeBtn = page.getByRole("button", { name: "Revocar enlace de invitación" });
  if ((await revokeBtn.count()) > 0) {
    await revokeBtn.click();
    await page.getByRole("button", { name: "Revocar", exact: true }).click();
    await page.locator("[data-sonner-toast]", { hasText: "Invitación revocada" }).first().waitFor({ timeout: 8000 });
  }
  const active = Number(sql(`select count(*) from public.family_invites where family_id = (select id from families where invite_code = 'HERRERA1') and email is null and accepted_at is null and revoked_at is null and (expires_at is null or expires_at > now())`));
  check(active === 0, "Limpieza: sin enlaces abiertos activos tras la prueba");

  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
  await ctx.close();
});

await browser.close();

const passed = results.filter((r) => r.passed).length;
console.log(`\n${passed}/${results.length} comprobaciones superadas.`);
if (passed < results.length) {
  console.log("\nFallos:");
  for (const r of results.filter((x) => !x.passed)) console.log(`  - ${r.name}${r.detail ? ` — ${r.detail}` : ""}`);
  process.exit(1);
}
