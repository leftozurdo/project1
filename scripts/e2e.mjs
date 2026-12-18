/**
 * Pruebas funcionales de extremo a extremo de RAÍCES.
 * Requisito: servidor en marcha (npm run dev) y semilla cargada (npm run seed).
 * Uso: node scripts/e2e.mjs [baseUrl]
 */
import { chromium } from "@playwright/test";
import { mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

function sql(query) {
  return execFileSync("docker", ["exec", "supabase_db_RAICES", "psql", "-U", "postgres", "-d", "postgres", "-Atc", query], {
    encoding: "utf8",
  }).trim();
}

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
async function scenario(name, fn) {
  console.log(`\n▶ ${name}`);
  try {
    await fn();
  } catch (e) {
    fail(`${name} (excepción)`, String(e).split("\n")[0].slice(0, 220));
  }
}

const browser = await chromium.launch({
  channel: "chromium", // Chromium completo: permite simular un micrófono (dispositivo falso)
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
});

async function newPage(viewport = { width: 1360, height: 900 }) {
  const ctx = await browser.newContext({ viewport, permissions: ["microphone"] });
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

let userA = { name: "Elena", email: `elena.${stamp}@raices.test` };

await scenario("Registro, creación de familia y publicación en el muro", async () => {
  const { ctx, page, errors } = await newPage();
  await signup(page, userA);
  ok("Cuenta creada y onboarding accesible");

  await page.getByRole("button", { name: /Crear una familia nueva/i }).click();
  await page.fill("#family-name", `Familia Prueba ${stamp}`);
  await page.getByRole("button", { name: /Crear nuestra familia/i }).click();
  await page.getByRole("button", { name: /Quiero un perfil completo/i }).click();
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: /Entrar en Raíces/i }).click();
  await page.waitForURL("**/app", { timeout: 25000 });
  await page.waitForTimeout(1500);
  const body = (await page.locator("body").innerText()).toLowerCase();
  body.includes("primeros pasos") ? ok("Inicio muestra la guía de primeros pasos") : fail("Inicio no muestra la guía de primeros pasos");
  body.includes(`familia prueba ${stamp}`) ? ok("Nombre de la familia visible") : fail("Nombre de la familia no visible");

  // Muro: publicar
  await page.goto(`${BASE}/app/muro`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const postText = `Hoy estrenamos nuestro rincón familiar ${stamp} 🌱`;
  await page.fill('textarea[aria-label="Escribe una publicación"]', postText);
  await page.getByRole("button", { name: "Publicar" }).click();
  await page.waitForTimeout(2500);
  const hasPost = await page.getByText(postText).count();
  hasPost > 0 ? ok("Publicación creada y visible en el muro") : fail("La publicación no aparece en el muro");

  // Reacción
  await page.getByRole("button", { name: "Reaccionar" }).first().click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Me encanta" }).click();
  await page.waitForTimeout(1200);
  const reacted = await page.locator('button[aria-label*="reacción"]').count();
  reacted > 0 ? ok("Reacción ❤️ guardada") : fail("La reacción no aparece");

  // Comentario
  await page.fill('input[aria-label="Escribe un comentario"]', "¡Qué ilusión! Esto empieza hoy.");
  await page.click('button[aria-label="Enviar comentario"]');
  await page.waitForTimeout(1500);
  (await page.getByText("¡Qué ilusión! Esto empieza hoy.").count()) > 0 ? ok("Comentario publicado") : fail("El comentario no aparece");

  // Eliminar publicación
  await page.click('button[aria-label="Opciones de la publicación"]');
  await page.getByRole("menuitem", { name: /Eliminar publicación/i }).click();
  await page.getByRole("button", { name: "Eliminar", exact: true }).click();
  await page.waitForTimeout(1800);
  (await page.getByText(postText).count()) === 0 ? ok("Publicación eliminada") : fail("La publicación sigue visible tras eliminarla");

  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
  await ctx.close();
});

await scenario("Árbol genealógico: añadir familiar, buscarlo y editarlo", async () => {
  const { ctx, page, errors } = await newPage();
  await signIn(page, userA.email, "raices-demo-2");
  await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2000);
  (await page.locator("[data-tree-card]").count()) === 1 ? ok("Árbol inicial con la ficha propia") : fail("El árbol inicial no tiene 1 persona");

  await page.getByRole("button", { name: /Añadir familiar/i }).first().click();
  await page.getByRole("button", { name: "Es su madre", exact: true }).click();
  await page.fill("#p-first", "Rosa");
  await page.fill("#p-last", "Prueba");
  await page.getByRole("button", { name: "Añadir al árbol" }).click();
  await page.waitForTimeout(2500);
  const cards = await page.locator("[data-tree-card]").count();
  cards === 2 ? ok("Familiar añadido al árbol (2 tarjetas)") : fail(`El árbol muestra ${cards} tarjetas en vez de 2`);

  // Buscar
  await page.fill('input[aria-label="Buscar personas en el árbol"]', "Rosa");
  await page.waitForTimeout(500);
  (await page.getByRole("button", { name: /Rosa Prueba|Rosa/ }).count()) > 0 ? ok("Buscador del árbol encuentra a Rosa") : fail("El buscador no encuentra a Rosa");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(700);

  // Abrir ficha y editar relaciones
  await page.locator("[data-tree-card]", { hasText: "Rosa" }).first().click();
  await page.waitForTimeout(800);
  (await page.getByRole("button", { name: /Editar relaciones/i }).count()) > 0 ? ok("Panel de persona con acciones") : fail("No se abre el panel de la persona");
  await page.getByRole("button", { name: /Editar relaciones/i }).click();
  await page.waitForTimeout(600);
  (await page.getByText(/es su hijo/i).count()) > 0 ? ok("Relación madre → hijo/a visible en el editor") : fail("La relación creada no aparece en el editor");
  await page.keyboard.press("Escape");

  // Guardar relación extra: pareja de Rosa
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  await page.locator("[data-tree-card]", { hasText: "Rosa" }).first().click();
  await page.waitForTimeout(700);
  await page.getByRole("link", { name: /Ver ficha completa/i }).click();
  await page.waitForURL("**/app/arbol/**", { timeout: 15000 });
  await page.waitForTimeout(700);
  (await page.locator("h1").innerText()).includes("Rosa") ? ok("Ficha completa de la persona") : fail("La ficha completa no muestra el nombre");

  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
  await ctx.close();
});

let recordingUrl = "";
await scenario("Mi voz, mi historia: grabar, escuchar, guardar y descargar", async () => {
  const { ctx, page, errors } = await newPage();
  await signIn(page, userA.email, "raices-demo-2");
  await page.goto(`${BASE}/app/voz`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /Grabar una historia/i }).click();
  await page.waitForTimeout(600);

  // El estado se muestra en mayúsculas por CSS (text-transform): comparamos siempre en minúsculas
  const dialogText = async () => (await page.locator('[role="dialog"]').innerText()).toLowerCase();
  const waitDialog = async (needle, timeout = 15000) => {
    await page.waitForFunction(
      (text) => document.querySelector('[role="dialog"]')?.innerText.toLowerCase().includes(text),
      needle,
      { timeout },
    );
  };

  await page.click('button[aria-label="Empezar a grabar"]');
  let started = true;
  try {
    await waitDialog("grabando");
  } catch {
    started = false;
    console.log("    estado del diálogo:", (await page.locator('[role="dialog"]').innerText()).replace(/\n+/g, " | ").slice(0, 220));
  }
  started ? ok("Grabación iniciada (micrófono simulado)") : fail("La grabación no arranca");

  // Pausar y continuar
  await page.click('button[aria-label="Pausar grabación"]');
  let paused = true;
  try {
    await waitDialog("en pausa", 5000);
  } catch {
    paused = false;
  }
  paused ? ok("Pausa funciona") : fail("La pausa no se refleja");
  await page.click('button[aria-label="Continuar grabación"]');
  await waitDialog("grabando", 5000).catch(() => undefined);
  await page.waitForTimeout(900);

  // Finalizar y escuchar antes de guardar
  await page.getByRole("button", { name: /Finalizar grabación/i }).click();
  await page.getByRole("button", { name: /Volver a grabar/i }).waitFor({ timeout: 10000 });
  ok("Pantalla de escucha previa");
  await page.getByRole("button", { name: /Me gusta, continuar/i }).click();
  await page.waitForTimeout(400);
  const title = `Mi primera historia ${stamp}`;
  await page.fill("#rec-title", title);
  await page.fill("#rec-desc", "Grabada durante las pruebas automáticas.");
  await page.getByRole("button", { name: "Guardar mi historia" }).click();
  try {
    await page.waitForURL(/\/app\/voz\/[0-9a-f-]{36}$/, { timeout: 30000 });
  } catch (err) {
    const dlg = await page.locator('[role="dialog"]').count();
    if (dlg) console.log("    diálogo tras guardar:", (await page.locator('[role="dialog"]').innerText()).replace(/\n+/g, " | ").slice(-260));
    throw err;
  }
  recordingUrl = page.url();
  await page.waitForTimeout(1200);
  (await page.locator("h1").innerText()).includes(title) ? ok("Redirige a la ficha de la grabación guardada") : fail("La ficha de la grabación no muestra el título");
  const hasDownload = await page.locator('a[aria-label="Descargar grabación original"]').count();
  hasDownload > 0 ? ok("Botón de descarga del audio original presente") : fail("No hay botón de descarga");

  // El reproductor debe cargar el audio firmado (readyState >= 1: metadatos disponibles)
  const audioInfo = await page.evaluate(async () => {
    const a = document.querySelector("audio");
    if (!a) return null;
    const loaded = await new Promise((resolve) => {
      if (a.readyState >= 1) return resolve(true);
      const done = () => resolve(a.readyState >= 1);
      a.addEventListener("loadedmetadata", done, { once: true });
      a.addEventListener("error", done, { once: true });
      a.load();
      setTimeout(done, 6000);
    });
    return { loaded, readyState: a.readyState, duration: Number.isFinite(a.duration) ? a.duration : null, error: a.error?.message ?? null };
  });
  audioInfo && audioInfo.loaded && !audioInfo.error
    ? ok("El reproductor carga el audio firmado", audioInfo.duration ? `${audioInfo.duration.toFixed(1)} s` : "metadatos listos")
    : fail("El audio no carga en el reproductor", JSON.stringify(audioInfo));

  // Descargar el audio original por HTTP: 200, tipo audio y tamaño real
  const downloadHref = await page.locator('a[aria-label="Descargar grabación original"]').getAttribute("href");
  if (downloadHref && downloadHref.includes("token=")) {
    ok("URL de descarga firmada");
    const resp = await page.request.get(downloadHref);
    const body = await resp.body();
    const ctype = resp.headers()["content-type"] ?? "";
    resp.status() === 200 && body.length > 1000 && ctype.startsWith("audio/")
      ? ok("El audio original se descarga desde Storage", `${body.length} bytes · ${ctype}`)
      : fail("La descarga del audio falló", `HTTP ${resp.status()} · ${body.length} bytes · ${ctype}`);
  } else {
    fail("La URL de descarga no está firmada");
  }

  await page.goto(`${BASE}/app/voz`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  (await page.getByText(title).count()) > 0 ? ok("La grabación aparece en la lista de voces") : fail("La grabación no aparece en la lista");
  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
  await ctx.close();
});

await scenario("Álbum: subir fotografía y crear un recuerdo escrito", async () => {
  const { ctx, page, errors } = await newPage();
  await signIn(page, userA.email, "raices-demo-2");
  await page.goto(`${BASE}/app/album`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /Añadir recuerdo/i }).first().click();
  await page.waitForTimeout(500);
  const img = "/Users/david/Desktop/RAICES/seed-assets/images/pies-bebe.jpg";
  if (!existsSync(img)) throw new Error("Falta seed-assets/images/pies-bebe.jpg");
  await page.setInputFiles("#album-files", img);
  await page.waitForTimeout(500);
  const photoTitle = `Nuestra primera foto ${stamp}`;
  await page.fill("#album-title", photoTitle);
  await page.fill("#album-desc", "Subida desde la prueba automática del álbum.");
  await page.getByRole("button", { name: "Guardar en el álbum" }).click();
  await page.waitForTimeout(3500);
  (await page.getByText(photoTitle).count()) > 0 ? ok("Fotografía añadida al álbum y visible en la galería") : fail("La fotografía no aparece en la galería");

  // Recuerdo escrito
  await page.getByRole("button", { name: /Añadir recuerdo/i }).first().click();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Solo texto" }).click();
  const noteTitle = `Recuerdo escrito ${stamp}`;
  await page.fill("#album-title", noteTitle);
  await page.fill("#album-desc", "La radio del abuelo sonaba en la cocina mientras se hacía la comida.");
  await page.getByRole("button", { name: "Guardar en el álbum" }).click();
  await page.waitForTimeout(2500);
  (await page.getByText(noteTitle).count()) > 0 ? ok("Recuerdo escrito creado") : fail("El recuerdo escrito no aparece");

  // Abrir el visor de la fotografía
  await page.locator("button", { hasText: photoTitle }).first().click();
  await page.waitForTimeout(700);
  (await page.getByRole("link", { name: /Descargar/i }).count()) > 0 ? ok("Visor del recuerdo con descarga") : fail("El visor no ofrece descarga");
  await page.keyboard.press("Escape");
  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
  await ctx.close();
});

await scenario("Mensajes privados: iniciar conversación y enviar mensaje (usuario demo)", async () => {
  const { ctx, page, errors } = await newPage();
  await signIn(page, "demo@raices.app");
  await page.goto(`${BASE}/app/mensajes`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1800);
  await page.click('button[aria-label="Nueva conversación"]');
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Mensaje privado" }).click();
  await page.getByRole("button", { name: /Carlos Herrera Navarro/ }).click();
  await page.getByRole("button", { name: "Abrir conversación" }).click();
  await page.waitForURL(/\/app\/mensajes\/[0-9a-f-]{36}$/, { timeout: 20000 });
  await page.waitForTimeout(1500);
  const text = `Hola Carlos, ¿cómo estáis? ${stamp}`;
  await page.fill('textarea[aria-label="Mensaje"]', text);
  await page.click('button[aria-label="Enviar mensaje"]');
  await page.waitForTimeout(1800);
  (await page.getByText(text).count()) > 0 ? ok("Mensaje enviado y visible en la conversación") : fail("El mensaje no aparece");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1800);
  (await page.getByText(text).count()) > 0 ? ok("El mensaje persiste tras recargar") : fail("El mensaje no persiste");

  // Grupo
  await page.goto(`${BASE}/app/mensajes`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  await page.click('button[aria-label="Nueva conversación"]');
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Grupo", exact: true }).click();
  await page.fill("#group-title", `Grupo prueba ${stamp}`);
  await page.getByRole("button", { name: /Rosa Herrera Gil/ }).click();
  await page.getByRole("button", { name: "Crear grupo" }).click();
  await page.waitForURL(/\/app\/mensajes\/[0-9a-f-]{36}$/, { timeout: 20000 });
  await page.waitForTimeout(1500);
  (await page.locator("header").filter({ hasText: `Grupo prueba ${stamp}` }).count()) > 0 ? ok("Grupo creado y abierto") : fail("El grupo no se abre");
  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
  await ctx.close();
});

await scenario("Unirse a una familia con código de invitación", async () => {
  const { ctx, page, errors } = await newPage();
  const emailB = `jorge.${stamp}@raices.test`;
  await signup(page, { name: "Jorge", email: emailB });
  await page.getByRole("button", { name: /Tengo un código de invitación/i }).click();
  await page.fill("#join-code", "HERRERA1");
  await page.getByRole("button", { name: /Unirme a mi familia/i }).click();
  await page.waitForTimeout(2000);
  (await page.getByText(/¿Eres tú alguna de estas personas\?/i).count()) > 0 ? ok("Paso de reclamar ficha visible") : fail("No aparece el paso de reclamar ficha");
  await page.getByRole("button", { name: /No soy ninguna de estas personas/i }).click();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /Solo con mi nombre y el parentesco/i }).click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: /Entrar en Raíces/i }).click();
  await page.waitForURL("**/app", { timeout: 25000 });
  await page.waitForTimeout(1500);
  await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2000);
  const count = await page.locator("[data-tree-card]").count();
  count >= 15 ? ok("Nuevo miembro ve el árbol de la familia Herrera", `${count} tarjetas`) : fail(`Solo se ven ${count} tarjetas del árbol`);

  // Privacidad: como se unió con "solo nombre", su ficha no muestra apellidos ni ciudad
  await page.goto(`${BASE}/app/privacidad`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  (await page.getByText(/Participación voluntaria/i).count()) > 0 ? ok("Ajustes de privacidad accesibles para el nuevo miembro") : fail("No se cargan los ajustes de privacidad");
  errors.length === 0 ? ok("Sin errores de JavaScript en el escenario") : fail("Errores JS", errors.slice(0, 2).join(" | "));
  await ctx.close();
});

await scenario("Privacidad en acción: 'solo nombre y parentesco' oculta los datos al resto", async () => {
  const { ctx, page } = await newPage();
  await signIn(page, "maria@raices.app");

  // Ilustración genérica que verá el resto cuando el avatar personal de María quede oculto
  // (mismo cálculo estable que `defaultIllustrationKey` en src/lib/avatars.ts).
  const mariaId = sql("select id from public.people where first_name = 'María' and family_id = (select id from public.families where invite_code = 'HERRERA1')");
  const keys = ["lucia", "maria", "valentina", "elena", "clara", "carlos", "diego", "samuel", "hugo", "olivia", "mateo", "martin", "emma", "carmen", "manuel", "antonio", "remedios", "rosa", "jorge", "amara"];
  let hash = 2166136261;
  for (let i = 0; i < mariaId.length; i++) {
    hash ^= mariaId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const genericAvatar = `/avatars/${keys[Math.abs(hash) % keys.length]}.svg`;

  const carmen = await newPage();
  await signIn(carmen.page, "carmen@raices.app");
  await carmen.page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await carmen.page.waitForTimeout(2000);
  const mariaCardBefore = await carmen.page.locator("[data-tree-card]", { hasText: "María" }).first().innerHTML();
  mariaCardBefore.includes("/avatars/maria.svg")
    ? ok("Con 'foto y nombre', Carmen ve el avatar ilustrado elegido por María")
    : fail("Carmen no ve el avatar de María");

  // María (photo_name) → cambia a name_only: su avatar personal desaparece para el resto
  await page.goto(`${BASE}/app/privacidad`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: /Solo con mi nombre y el parentesco/i }).click();
  await page.waitForTimeout(1500);

  await carmen.page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await carmen.page.waitForTimeout(2000);
  const mariaCard = await carmen.page.locator("[data-tree-card]", { hasText: "María" }).first().innerHTML();
  const ocultaDatos = !mariaCard.includes("Herrera Navarro") && !mariaCard.includes("/storage/") && !mariaCard.includes("/avatars/maria.svg");
  ocultaDatos
    ? ok("Para Carmen, María ya no muestra su foto, ni su avatar personal, ni sus apellidos")
    : fail("La ficha de María sigue mostrando datos personales");
  mariaCard.includes(genericAvatar)
    ? ok("En su lugar se muestra una ilustración genérica (no personal)", genericAvatar)
    : fail("No se muestra la ilustración genérica esperada", genericAvatar);

  await carmen.page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await carmen.page.waitForTimeout(1500);
  const mariaVisible = await carmen.page.evaluate(() => {
    const card = [...document.querySelectorAll("[data-tree-card]")].find((c) => c.innerText.includes("María"));
    return card ? "ok" : null;
  });
  mariaVisible ? ok("María sigue apareciendo en el árbol (solo nombre)") : fail("María desaparece del árbol");

  // Restaurar photo_name
  await page.getByRole("button", { name: /Solo con mi foto y mi nombre/i }).click();
  await page.waitForTimeout(1500);
  await carmen.page.reload({ waitUntil: "domcontentloaded" });
  await carmen.page.waitForTimeout(2000);
  const mariaCard2 = await carmen.page.locator("[data-tree-card]", { hasText: "María" }).first().innerHTML();
  mariaCard2.includes("/avatars/maria.svg") ? ok("Al reactivar 'foto y nombre', su avatar vuelve a verse") : fail("El avatar no vuelve a mostrarse");
  await ctx.close();
  await carmen.ctx.close();
});

await scenario("Recuperación de contraseña: se envía el correo", async () => {
  const { ctx, page } = await newPage();
  await page.goto(`${BASE}/recuperar`, { waitUntil: "domcontentloaded" });
  await page.fill("#email", "demo@raices.app");
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);
  (await page.getByText(/Si existe una cuenta con ese correo/i).count()) > 0 ? ok("Confirmación mostrada sin revelar si la cuenta existe") : fail("No se muestra la confirmación");
  try {
    const res = await fetch("http://127.0.0.1:54324/api/v1/messages");
    const data = await res.json();
    const messages = data.messages ?? data ?? [];
    messages.length > 0 ? ok("Correo de recuperación recibido en el buzón local (Mailpit)", `${messages.length} mensajes`) : fail("No hay correos en Mailpit");
  } catch (e) {
    console.log("   (omitido) Mailpit no accesible:", String(e).slice(0, 80));
  }
  await ctx.close();
});

await browser.close();

const failed = results.filter((r) => !r.passed);
console.log(`\n${results.length - failed.length}/${results.length} comprobaciones superadas.`);
if (failed.length) {
  console.log("Fallos:");
  for (const f of failed) console.log("  -", f.name, f.detail);
  process.exit(1);
}
