/**
 * e2e de autenticación de RAÍCES (registro, login, sesión, recuperación de
 * contraseña entre navegadores, cambio de contraseña y mensajes de error).
 *
 * Usa el buzón local de Supabase (Mailpit en 127.0.0.1:54324) para leer el
 * correo real de recuperación. Crea una cuenta de prueba nueva en cada pasada
 * (no toca ni la contraseña ni los datos de las cuentas existentes).
 *
 * Uso: node scripts/e2e-auth.mjs
 */
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
const stamp = Date.now().toString(36);
const email = `auth.${stamp}@raices.test`;
const pwInicial = `inicial-${stamp}`;
const pwNueva = `renovada-${stamp}`;

const results = [];
function check(cond, name, extra = "") {
  results.push({ ok: !!cond, name, extra });
  console.log(`${cond ? "  ✓" : "  ✗"} ${name}${extra && !cond ? ` — ${extra}` : ""}`);
}

async function latestMailFor(addr) {
  const res = await fetch(`${MAILPIT}/api/v1/messages`);
  const data = await res.json();
  const msgs = (data.messages ?? [])
    .filter((m) => (m.To ?? []).some((t) => t.Address?.toLowerCase() === addr.toLowerCase()))
    .sort((a, b) => new Date(a.Created) - new Date(b.Created));
  if (!msgs.length) return null;
  const last = msgs[msgs.length - 1];
  const det = await (await fetch(`${MAILPIT}/api/v1/message/${last.ID}`)).json();
  const txt = det.Text || det.HTML || "";
  const match = txt.match(/https?:\/\/[^\s)"<]+/);
  return { id: last.ID, subject: last.Subject, link: match ? match[0].replace(/&amp;/g, "&") : null };
}

const browser = await chromium.launch({ channel: "chromium" });

try {
  // 1) Registro por la UI
  const ctxReg = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const reg = await ctxReg.newPage();
  await reg.goto(`${BASE}/registro`, { waitUntil: "domcontentloaded" });
  await reg.fill("#display_name", "Cuenta Prueba");
  await reg.fill("#email", email);
  await reg.fill("#password", pwInicial);
  await reg.check('input[name="accept"]');
  await reg.click('button[type="submit"]');
  await reg.waitForTimeout(3500);
  check(/\/bienvenida|\/app/.test(reg.url()), "Registro de cuenta nueva crea sesión y entra", reg.url());
  await ctxReg.close();

  // 2) Login correcto
  const ctxLogin = await browser.newContext();
  const login = await ctxLogin.newPage();
  await login.goto(`${BASE}/entrar`, { waitUntil: "domcontentloaded" });
  await login.fill("#email", email);
  await login.fill("#password", pwInicial);
  await login.click('button[type="submit"]');
  await login.waitForTimeout(3200);
  check(/\/bienvenida|\/app/.test(login.url()), "Login con contraseña correcta funciona", login.url());

  // 3) Sesión persistente tras recargar
  await login.reload({ waitUntil: "domcontentloaded" });
  await login.waitForTimeout(1200);
  check(!login.url().includes("/entrar"), "La sesión se mantiene al recargar", login.url());
  await ctxLogin.close();

  // 4) Contraseña incorrecta: mensaje claro y sin iniciar sesión
  const ctxBad = await browser.newContext();
  const bad = await ctxBad.newPage();
  await bad.goto(`${BASE}/entrar`, { waitUntil: "domcontentloaded" });
  await bad.fill("#email", email);
  await bad.fill("#password", "contraseña-que-no-es");
  await bad.click('button[type="submit"]');
  await bad.waitForTimeout(2000);
  const badText = await bad.locator("body").innerText();
  check(bad.url().includes("/entrar") && badText.includes("El correo o la contraseña no coinciden"), "Contraseña incorrecta: error claro y sigue en /entrar");
  await ctxBad.close();

  // 5) Pedir recuperación desde un navegador A
  const ctxA = await browser.newContext();
  const pA = await ctxA.newPage();
  const before = await latestMailFor(email);
  await pA.goto(`${BASE}/recuperar`, { waitUntil: "domcontentloaded" });
  await pA.fill("#email", email);
  await pA.click('button[type="submit"]');
  await pA.waitForTimeout(2500);
  let mail = await latestMailFor(email);
  for (let i = 0; i < 12 && (!mail || mail.id === before?.id); i++) {
    await pA.waitForTimeout(700);
    mail = await latestMailFor(email);
  }
  check(!!mail && mail.id !== before?.id, "Se envía el correo de recuperación al buzón local");
  check(!!mail?.link?.includes("token_hash=") && !!mail?.link?.includes("/auth/callback"), "El enlace usa token_hash y apunta al callback de la app", mail?.link ?? "");
  await ctxA.close();

  // 6) Abrir el enlace en un navegador DISTINTO (sin cookies del que lo pidió)
  const ctxB = await browser.newContext();
  const pB = await ctxB.newPage();
  if (mail?.link) {
    await pB.goto(mail.link, { waitUntil: "domcontentloaded" });
    await pB.waitForTimeout(3000);
    check(pB.url().includes("/restablecer"), "El enlace funciona en otro navegador/dispositivo", pB.url());
    const textB = await pB.locator("body").innerText();
    check(textB.includes("Elige una contraseña nueva"), "Se muestra el formulario de nueva contraseña");
    if (textB.includes("Elige una contraseña nueva")) {
      await pB.fill("#password", pwNueva);
      await pB.fill("#confirm", pwNueva);
      await pB.click('button[type="submit"]');
      await pB.waitForTimeout(3500);
      check(/\/app|\/bienvenida/.test(pB.url()), "Guardar la nueva contraseña inicia sesión", pB.url());
      const cookies = await ctxB.cookies();
      check(cookies.some((c) => c.name.includes("auth-token")), "Cookie de sesión creada tras el cambio");
    }
  } else {
    check(false, "Enlace de recuperación disponible");
  }
  await ctxB.close();

  // 7) La contraseña nueva funciona y la anterior no
  const ctxNew = await browser.newContext();
  const pNew = await ctxNew.newPage();
  await pNew.goto(`${BASE}/entrar`, { waitUntil: "domcontentloaded" });
  await pNew.fill("#email", email);
  await pNew.fill("#password", pwNueva);
  await pNew.click('button[type="submit"]');
  await pNew.waitForTimeout(3000);
  check(/\/app|\/bienvenida/.test(pNew.url()), "Login con la contraseña nueva funciona", pNew.url());
  await ctxNew.close();

  const ctxOld = await browser.newContext();
  const pOld = await ctxOld.newPage();
  await pOld.goto(`${BASE}/entrar`, { waitUntil: "domcontentloaded" });
  await pOld.fill("#email", email);
  await pOld.fill("#password", pwInicial);
  await pOld.click('button[type="submit"]');
  await pOld.waitForTimeout(2000);
  check(pOld.url().includes("/entrar"), "La contraseña anterior ya no vale");

  // 8) Enlace inválido: aviso claro en /recuperar
  await pOld.goto(`${BASE}/auth/callback?token_hash=invalido&type=recovery&next=/restablecer`, { waitUntil: "domcontentloaded" });
  await pOld.waitForTimeout(1200);
  const invalidText = await pOld.locator("body").innerText();
  check(pOld.url().includes("/recuperar") && pOld.url().includes("error=enlace-invalido"), "Enlace inválido redirige a /recuperar con aviso");
  check(invalidText.includes("no es válido") || invalidText.includes("ha caducado"), "El aviso de enlace inválido es visible");

  // 9) /restablecer sin sesión: estado de enlace caducado
  await pOld.goto(`${BASE}/restablecer`, { waitUntil: "domcontentloaded" });
  await pOld.waitForTimeout(1000);
  const expiredText = await pOld.locator("body").innerText();
  check(expiredText.includes("Este enlace ya no sirve"), "/restablecer sin sesión explica que el enlace caducó");
  await ctxOld.close();

  // 10) Cuenta de demostración: login y Mi perfil
  const ctxDemo = await browser.newContext();
  const pDemo = await ctxDemo.newPage();
  await pDemo.goto(`${BASE}/entrar`, { waitUntil: "domcontentloaded" });
  await pDemo.fill("#email", "demo@raices.app");
  await pDemo.fill("#password", "raices-demo");
  await pDemo.click('button[type="submit"]');
  await pDemo.waitForTimeout(3200);
  check(pDemo.url().includes("/app"), "Login de la cuenta de demostración funciona", pDemo.url());
  await pDemo.goto(`${BASE}/app/perfil`, { waitUntil: "domcontentloaded" });
  await pDemo.waitForTimeout(1500);
  const perfilText = await pDemo.locator("body").innerText();
  check(perfilText.includes("MI PERFIL"), "Mi perfil carga correctamente");
  await ctxDemo.close();
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} comprobaciones superadas.`);
if (failed.length) {
  console.log("Fallos:");
  for (const f of failed) console.log(`  - ${f.name}${f.extra ? ` (${f.extra})` : ""}`);
  process.exit(1);
}
