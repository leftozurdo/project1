/**
 * Recorrido visual y de errores por todas las secciones de RAÍCES.
 * Uso: node scripts/tour.mjs [baseUrl]
 * Guarda capturas en /tmp/raices-shots (o en SHOTS_DIR).
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = process.env.SHOTS_DIR ?? "/Users/david/.hermes/cache/scratch/tour";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const problems = [];
page.on("console", (m) => { if (m.type() === "error") problems.push(`[console] ${m.text().slice(0, 240)}`); });
page.on("pageerror", (e) => problems.push(`[pageerror] ${String(e).slice(0, 300)}`));
page.on("response", (r) => { if (r.status() >= 400 && !r.url().includes("favicon")) problems.push(`[http ${r.status()}] ${r.url().slice(0, 140)}`); });

await page.goto(`${BASE}/entrar`, { waitUntil: "domcontentloaded" });
await page.fill("#email", "demo@raices.app");
await page.fill("#password", "raices-demo");
await page.click("button[type=submit]");
await page.waitForURL("**/app", { timeout: 20000 });
console.log("✓ sesión iniciada");

const routes = [
  ["inicio", "/app"],
  ["arbol", "/app/arbol"],
  ["familia", "/app/familia"],
  ["muro", "/app/muro"],
  ["mensajes", "/app/mensajes"],
  ["voz", "/app/voz"],
  ["album", "/app/album"],
  ["perfil", "/app/perfil"],
  ["privacidad", "/app/privacidad"],
];

for (const [name, route] of routes) {
  problems.length = 0;
  const resp = await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1800);
  const title = await page.title();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`${resp?.status()} ${route} — ${title} | overflow=${overflow} | problemas=${problems.length}`);
  for (const p of problems.slice(0, 4)) console.log("   ", p);
}

// Subpáginas: ficha de persona y conversación y grabación
try {
  await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const personHref = await page.evaluate(() => {
    const el = [...document.querySelectorAll("a")].find((a) => a.getAttribute("href")?.startsWith("/app/arbol/"));
    return el?.getAttribute("href") ?? null;
  });
  if (personHref) {
    const r = await page.goto(`${BASE}${personHref}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/persona.png` });
    console.log(`${r?.status()} ${personHref}`);
  }
  await page.goto(`${BASE}/app/mensajes`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/mensajes-lista.png` });
  const convHref = await page.evaluate(() => {
    const el = [...document.querySelectorAll("a")].find((a) => a.getAttribute("href")?.startsWith("/app/mensajes/"));
    return el?.getAttribute("href") ?? null;
  });
  if (convHref) {
    const r = await page.goto(`${BASE}${convHref}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/mensajes-hilo.png` });
    console.log(`${r?.status()} ${convHref}`);
  }
  await page.goto(`${BASE}/app/voz`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const recHref = await page.evaluate(() => {
    const el = [...document.querySelectorAll("a")].find((a) => a.getAttribute("href")?.match(/^\/app\/voz\/[0-9a-f-]{36}$/));
    return el?.getAttribute("href") ?? null;
  });
  if (recHref) {
    const r = await page.goto(`${BASE}${recHref}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/grabacion.png` });
    console.log(`${r?.status()} ${recHref}`);
  }
} catch (e) {
  console.log("subpáginas: error", String(e).slice(0, 200));
}

problems.length = 0;
await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1200);
await page.screenshot({ path: `${OUT}/landing.png` });
await page.goto(`${BASE}/privacidad`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/privacidad-publica.png` });
await page.goto(`${BASE}/creditos`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/creditos.png` });
console.log("públicas ok, problemas:", problems.length, problems.slice(0, 3));

await browser.close();
