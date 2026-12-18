/** Prueba centrada en la grabación de voz (micrófono simulado). Uso: node scripts/e2e-voice.mjs */
import { chromium } from "@playwright/test";

const BASE = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
});
const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, permissions: ["microphone"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
await page.goto(`${BASE}/entrar`, { waitUntil: "domcontentloaded" });
await page.fill("#email", "demo@raices.app");
await page.fill("#password", "raices-demo");
await page.click('button[type="submit"]');
await page.waitForURL("**/app", { timeout: 25000 });
await page.goto(`${BASE}/app/voz`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1500);
await page.getByRole("button", { name: /Grabar una historia/i }).click();
await page.waitForTimeout(600);
await page.click('button[aria-label="Empezar a grabar"]');
await page.waitForTimeout(1800);
console.log("diálogo a los 1.8s:", (await page.locator('[role="dialog"]').innerText()).replace(/\n+/g, " | ").slice(0, 300));
console.log("grabando:", (await page.locator('[role="dialog"]').innerText()).toLowerCase().includes("grabando"));
await page.click('button[aria-label="Pausar grabación"]');
await page.waitForTimeout(500);
console.log("pausa:", (await page.locator('[role="dialog"]').innerText()).toLowerCase().includes("en pausa"));
await page.click('button[aria-label="Continuar grabación"]');
await page.waitForTimeout(900);
await page.getByRole("button", { name: /Finalizar grabación/i }).click();
await page.waitForTimeout(1200);
await page.getByRole("button", { name: /Me gusta, continuar/i }).click();
await page.waitForTimeout(400);
const title = `Prueba de voz ${Date.now().toString(36)}`;
await page.fill("#rec-title", title);
await page.fill("#rec-desc", "Grabada durante la prueba automática.");
await page.getByRole("button", { name: "Guardar mi historia" }).click();
try {
  await page.waitForURL(/\/app\/voz\/[0-9a-f-]{36}$/, { timeout: 30000 });
  await page.waitForTimeout(1500);
  console.log("guardada:", page.url());
  console.log("título:", await page.locator("h1").innerText());
  const audio = await page.evaluate(async () => {
    const a = document.querySelector("audio");
    a.load();
    await new Promise((r) => setTimeout(r, 1500));
    return { duration: a.duration, error: a.error?.message ?? null, src: a.currentSrc.slice(0, 60) };
  });
  console.log("audio:", JSON.stringify(audio));
  console.log("descarga:", (await page.locator('a[aria-label="Descargar grabación original"]').getAttribute("href"))?.slice(0, 70));
  await page.screenshot({ path: "/Users/david/.hermes/cache/scratch/shots/voz-guardada.png" });
} catch (e) {
  console.log("FALLO:", String(e).split("\n")[0], "| URL actual:", page.url());
  console.log("toasts:", await page.locator("[data-sonner-toast]").allInnerTexts());
  console.log("cuerpo:", (await page.locator("main").innerText()).slice(0, 200).replace(/\n+/g, " | "));
  const dlg = await page.locator('[role="dialog"]').count();
  if (dlg) console.log("diálogo:", (await page.locator('[role="dialog"]').innerText()).replace(/\n+/g, " | ").slice(-300));
}
console.log("errores JS:", errors.length, errors.slice(0, 2));
await browser.close();
