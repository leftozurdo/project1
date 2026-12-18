/**
 * Genera la biblioteca de avatares ilustrados:
 *   - public/avatars/<key>.svg
 *   - src/lib/avatar-catalog.ts (catálogo tipado para la app)
 *   - public/avatars/contact-sheet.html (hoja de contactos para revisión)
 *
 * Uso: node scripts/generate-avatars.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CHARACTERS, renderAvatar } from "./avatars-library.mjs";

const root = process.cwd();
const outDir = join(root, "public", "avatars");
mkdirSync(outDir, { recursive: true });

for (const c of CHARACTERS) {
  const svg = renderAvatar(c);
  writeFileSync(join(outDir, `${c.key}.svg`), svg, "utf8");
}

const catalog = `// Generado por scripts/generate-avatars.mjs — no editar a mano.
// Biblioteca de avatares ilustrados de RAÍCES (ver scripts/avatars-library.mjs).
export interface AvatarCharacter {
  key: string;
  label: string;
}

export const AVATAR_CATALOG = [
${CHARACTERS.map((c) => `  { key: ${JSON.stringify(c.key)}, label: ${JSON.stringify(c.label)} },`).join("\n")}
] as const satisfies readonly AvatarCharacter[];

export const AVATAR_KEYS: readonly string[] = AVATAR_CATALOG.map((c) => c.key);
`;
writeFileSync(join(root, "src", "lib", "avatar-catalog.ts"), catalog, "utf8");

const sheet = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>RAÍCES · Biblioteca de avatares</title>
<style>
  body{margin:0;padding:36px;background:#F5EDE0;font-family:Georgia,serif;color:#43332B}
  h1{font-size:28px;margin:0 0 6px;font-weight:500}
  p.sub{margin:0 0 28px;color:#857769;font-size:14px;font-family:system-ui,sans-serif}
  .grid{display:grid;grid-template-columns:repeat(5,1fr);gap:22px}
  figure{margin:0;background:#fffdf9;border:1px solid #E8DDCB;border-radius:24px;padding:14px;text-align:center}
  figure img{width:100%;aspect-ratio:1;border-radius:999px;display:block;border:3px solid #fffdf9;box-shadow:0 12px 26px -20px rgba(67,51,43,.5)}
  figcaption{margin-top:9px;font-size:12px;color:#526653;font-family:system-ui,sans-serif}
</style></head>
<body>
  <h1>RAÍCES · Biblioteca de avatares ilustrados</h1>
  <p class="sub">${CHARACTERS.length} personajes · retratos vectoriales editoriales 1000×1000 · trazo cálido y paleta pastel</p>
  <div class="grid">
    ${CHARACTERS.map((c) => `<figure><img src="${c.key}.svg" alt="${c.label}"><figcaption>${c.label}</figcaption></figure>`).join("\n    ")}
  </div>
</body></html>`;
writeFileSync(join(outDir, "contact-sheet.html"), sheet, "utf8");

console.log(`Generados ${CHARACTERS.length} avatares editoriales en public/avatars y src/lib/avatar-catalog.ts`);
