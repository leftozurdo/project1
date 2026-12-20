// Prueba rápida del validador de destinos internos (src/lib/safe-next.ts).
// Uso: node scripts/test-safe-next.mjs
import assert from "node:assert/strict";
import { safeNext } from "../src/lib/safe-next.ts";

const shouldFallback = [
  "/\\evil.com",
  "//evil.com",
  "/\\t/evil.com",
  "/\t/evil.com",
  "https://evil.com",
  "http://evil.com/app",
  "javascript:alert(1)",
  "",
  null,
  undefined,
  "/app\n/evil",
];

const shouldPass = ["/app", "/restablecer", "/invitacion/abc123"];

for (const value of shouldFallback) {
  const out = safeNext(value);
  assert.equal(out, "/app", `Debe caer al fallback: ${JSON.stringify(value)} -> ${JSON.stringify(out)}`);
  console.log("ok fallback:", JSON.stringify(value), "->", JSON.stringify(out));
}

for (const value of shouldPass) {
  const out = safeNext(value);
  assert.equal(out, value, `Debe pasar: ${JSON.stringify(value)} -> ${JSON.stringify(out)}`);
  console.log("ok pasa:   ", JSON.stringify(value), "->", JSON.stringify(out));
}

assert.equal(safeNext("/\\evil.com", "/bienvenida"), "/bienvenida");
console.log("ok fallback personalizado");

console.log(`\n${shouldFallback.length + shouldPass.length + 1} comprobaciones superadas`);
