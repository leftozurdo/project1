
import { chromium, devices } from "@playwright/test";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = process.env.SHOTS_DIR ?? "/Users/david/.hermes/cache/scratch/tour-mobile";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
});
const page = await ctx.newPage();
const problems = [];
page.on("console", (m) => { if (m.type() === "error") problems.push(`[console] ${m.text().slice(0, 200)}`); });
page.on("pageerror", (e) => problems.push(`[pageerror] ${String(e).slice(0, 250)}`));
await page.goto(`${BASE}/entrar`, { waitUntil: "domcontentloaded" });
await page.fill("#email", "demo@raices.app");
await page.fill("#password", "raices-demo");
await page.click("button[type=submit]");
await page.waitForURL("**/app", { timeout: 20000 });
console.log("✓ sesión móvil iniciada");
const routes = [
  ["m-inicio", "/app"], ["m-arbol", "/app/arbol"], ["m-familia", "/app/familia"], ["m-muro", "/app/muro"],
  ["m-voz", "/app/voz"], ["m-album", "/app/album"], ["m-perfil", "/app/perfil"], ["m-privacidad", "/app/privacidad"],
];
for (const [name, route] of routes) {
  problems.length = 0;
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  const bottomNav = await page.evaluate(() => !!document.querySelector('nav[aria-label="Navegación principal"]'));
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`${route} overflow=${overflow} bottomNav=${bottomNav} problemas=${problems.length}`, problems.slice(0, 2));
}
// menú "Más"
await page.goto(`${BASE}/app`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1200);
await page.click('button[aria-label="Ver todas las secciones"]');
await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT}/m-mas.png` });
console.log("menú más abierto:", await page.evaluate(() => !!document.querySelector('[role="dialog"]')));
// personas: abrir panel en el árbol
await page.goto(`${BASE}/app/arbol`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2200);
try {
  await page.locator('[data-tree-card]').filter({ hasText: "Lucía" }).first().click({ timeout: 5000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/m-arbol-ficha.png` });
  console.log("ficha del árbol abierta:", await page.evaluate(() => !!document.querySelector('[role="dialog"]')));
} catch (e) {
  console.log("no se pudo abrir la ficha:", String(e).slice(0, 160));
  await page.screenshot({ path: `${OUT}/m-arbol-ficha.png` });
}
await browser.close();
