/**
 * Genera la biblioteca completa de ilustraciones editoriales de RAÍCES:
 *   - public/ilustraciones/hero-familia.svg (portada, 1000×1250)
 *   - public/ilustraciones/bienvenida-familia.svg (pantalla de entrar, 1000×1250)
 *   - public/ilustraciones/familias/*.svg (retratos, pareja, familia pequeña,
 *     familia numerosa, abuelos con nietos, padres e hijos, hermanos)
 *   - public/ilustraciones/album/*.svg (recuerdos de la familia de demostración)
 *   - public/ilustraciones/hoja-de-contactos.html
 *
 * Mismo kit que la muestra validada (scripts/illustrations-editorial.mjs).
 * Uso: node scripts/generate-illustrations-library.mjs
 */
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BG, INK, SKIN, place } from "./illustrations-editorial.mjs";

const root = process.cwd();
const base = join(root, "public", "ilustraciones");
const famDir = join(base, "familias");
const albumDir = join(base, "album");
for (const d of [base, famDir, albumDir]) mkdirSync(d, { recursive: true });

/* --------------------------- piezas de fondo --------------------------- */

const rect = (fill, w = 1000, h = 1000) => `<rect width="${w}" height="${h}" fill="${fill}"/>`;
const arch = (x, y, w, h, fill, opacity = 1) =>
  `<path d="M ${x} ${y + h} L ${x} ${y + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} L ${x + w} ${y + h} Z" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ""}/>`;
const circle = (cx, cy, r, fill, opacity = 1) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ""}/>`;
const wave = (y, fill, opacity = 1, h = 1000) =>
  `<path d="M 0 ${y} C 190 ${y - 46} 360 ${y + 40} 560 ${y - 6} C 740 ${y - 46} 890 ${y + 8} 1000 ${y - 22} L 1000 ${h} L 0 ${h} Z" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ""}/>`;
const sparkle = (x, y, s, fill) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M 0 -18 C 3 -6 6 -3 18 0 C 6 3 3 6 0 18 C -3 6 -6 3 -18 0 C -6 -3 -3 -6 0 -18 Z" fill="${fill}"/>`;
const heart = (x, y, s, fill) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M 0 14 C -26 -6 -30 -26 -16 -34 C -6 -40 0 -32 0 -24 C 0 -32 6 -40 16 -34 C 30 -26 26 -6 0 14 Z" fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
const sprig = (x, y, s, rot, fill, flip = false) => `
  <g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})">
    <path d="M 0 170 C 10 118 10 66 0 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
    <g fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round">
      <path d="M 3 134 C 28 130 46 112 50 88 C 28 92 10 108 3 134 Z"/>
      <path d="M 4 100 C -18 94 -34 78 -38 56 C -18 60 -2 76 4 100 Z"/>
      <path d="M 5 66 C 28 62 44 46 48 24 C 27 28 11 42 5 66 Z"/>
      <path d="M 2 36 C -16 32 -30 18 -34 -2 C -16 2 -2 14 2 36 Z"/>
      <path d="M 0 4 C 14 2 28 -8 36 -24 C 20 -22 6 -14 0 4 Z"/>
    </g>
  </g>`;
const cloud = (x, y, s, fill) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}"><ellipse cx="0" cy="0" rx="66" ry="30"/><circle cx="-26" cy="-16" r="30"/><circle cx="18" cy="-22" r="36"/><circle cx="52" cy="-4" r="24"/></g>`;

const wrap = (inner, w, h, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">
${inner}
</svg>
`;

/* --------------------------- personajes base --------------------------- */

const ABUELO = { skin: "tan", senior: true, wrinkles: true, beard: "moustache", brow: 8, mouth: "smile", glasses: "round", hair: { style: "crop", color: "grey" }, outfit: { kind: "cardigan", color: "greyblue", inner: "cream" } };
const ABUELA = { skin: "light", senior: true, female: true, wrinkles: true, earrings: "pearls", mouth: "smile", hair: { style: "bun", color: "silver" }, outfit: { kind: "blouse", color: "dustypink" } };
const MADRE = { skin: "warm", female: true, lashes: true, earrings: "hoops", mouth: "smile", hair: { style: "long-wavy", color: "auburn" }, outfit: { kind: "blouse", color: "sage" } };
const PADRE = { skin: "deep", beard: "short", brow: 8, mouth: "smile", hair: { style: "curly-short", color: "espresso" }, outfit: { kind: "shirt", color: "terracotta" } };
const NIETA = { skin: "tan", kid: true, female: true, mouth: "grin", hair: { style: "braids", color: "espresso" }, outfit: { kind: "crew", color: "coral" } };
const NIETO = { skin: "light", kid: true, mouth: "grin", hair: { style: "messy", color: "chestnut" }, outfit: { kind: "crew", color: "mustard" } };

/* ------------------------------- HERO -------------------------------- */

const hero = wrap(
  `${rect(BG.coral, 1000, 1250)}
  ${arch(140, 150, 720, 1200, BG.cream)}
  ${circle(322, 292, 136, BG.mustard)}
  ${circle(778, 226, 54, BG.cream)}
  ${cloud(704, 330, 0.8, BG.cream)}
  ${circle(180, 420, 22, BG.terracotta, 0.7)}
  ${sprig(78, 700, 1.35, -10, BG.sage)}
  ${sprig(928, 690, 1.3, 12, BG.sage, true)}
  ${sparkle(120, 205, 0.9, BG.cream)}
  ${sparkle(884, 468, 0.85, BG.mustard)}
  ${sparkle(760, 172, 0.65, BG.cream)}
  ${heart(872, 900, 1.05, "#E08D77")}
  ${heart(132, 930, 0.85, "#EFA895")}
  ${wave(1080, BG.sage, 0.95, 1250)}
  ${wave(1188, BG.terracotta, 0.5, 1250)}
  ${place({ ...ABUELO, skin: "tan" }, { x: 170, y: 270, scale: 1.06 })}
  ${place({ ...ABUELA, skin: "light" }, { x: 404, y: 270, scale: 1.06 })}
  ${place({ ...MADRE }, { x: -10, y: 505, scale: 1.2 })}
  ${place({ ...PADRE }, { x: 506, y: 505, scale: 1.2 })}
  ${place({ ...NIETA }, { x: 130, y: 800, scale: 0.82 })}
  ${place({ ...NIETO, skin: "light" }, { x: 390, y: 802, scale: 0.8 })}`,
  1000,
  1250,
  "Ilustración de una familia de tres generaciones: abuelos, padres e hijos abrazados",
);
writeFileSync(join(base, "hero-familia.svg"), hero, "utf8");

/* ---------------------- PANTALLA DE ENTRAR (vertical) ---------------------- */

const bienvenida = wrap(
  `${rect(BG.sage, 1000, 1250)}
  ${arch(160, 160, 680, 1190, BG.dustypink)}
  ${circle(500, 430, 310, BG.cream)}
  ${circle(196, 260, 86, BG.mustard)}
  ${sprig(82, 700, 1.3, -10, BG.cream)}
  ${sprig(922, 690, 1.25, 12, BG.cream, true)}
  ${sparkle(820, 200, 0.8, BG.cream)}
  ${sparkle(146, 480, 0.7, BG.terracotta)}
  ${heart(854, 860, 1.0, "#E08D77")}
  ${wave(1090, BG.terracotta, 0.85, 1250)}
  ${wave(1190, BG.cream, 0.35, 1250)}
  ${place({ skin: "tan", senior: true, female: true, wrinkles: true, earrings: "pearls", mouth: "smile", hair: { style: "curls", color: "silver" }, outfit: { kind: "blouse", color: "cream" } }, { x: 18, y: 458, scale: 1.08 })}
  ${place({ skin: "light", senior: true, wrinkles: true, beard: "moustache", brow: 8, mouth: "smile", glasses: "round", hair: { style: "side-part", color: "silver" }, outfit: { kind: "cardigan", color: "greyblue", inner: "cream" } }, { x: 440, y: 458, scale: 1.08 })}
  ${place({ skin: "warm", female: true, lashes: true, earrings: "hoops", mouth: "smile", hair: { style: "bun", color: "chestnut" }, outfit: { kind: "blouse", color: "terracotta" } }, { x: 272, y: 530, scale: 1.0 })}
  ${place({ skin: "tan", kid: true, female: true, mouth: "grin", hair: { style: "pigtails", color: "espresso" }, outfit: { kind: "crew", color: "coral" } }, { x: 146, y: 674, scale: 0.8 })}
  ${place({ skin: "brown", kid: true, mouth: "grin", hair: { style: "curly-short", color: "espresso" }, outfit: { kind: "crew", color: "mustard" } }, { x: 392, y: 703, scale: 0.76 })}`,
  1000,
  1250,
  "Ilustración de abuelos, madre e hijos de distintas generaciones",
);
writeFileSync(join(base, "bienvenida-familia.svg"), bienvenida, "utf8");

/* ------------------------------ FAMILIAS ------------------------------ */

const sampleMap = {
  "muestra-01-retrato-mujer.svg": "retrato-mujer.svg",
  "muestra-02-retrato-mayor.svg": "retrato-mayor.svg",
  "muestra-03-pareja.svg": "pareja.svg",
  "muestra-04-familia-pequena.svg": "familia-pequena.svg",
  "muestra-05-abuelos-nietos.svg": "abuelos-nietos.svg",
  "muestra-06-familia-numerosa.svg": "familia-numerosa.svg",
};
for (const [src, dst] of Object.entries(sampleMap)) {
  const p = join(base, "muestra", src);
  if (existsSync(p)) copyFileSync(p, join(famDir, dst));
}

const padresHijos = wrap(
  `${rect(BG.mustard)}
  ${arch(180, 150, 640, 900, BG.cream)}
  ${circle(500, 425, 292, BG.sage)}
  ${circle(838, 194, 62, BG.coral)}
  ${sprig(92, 560, 1.15, -10, BG.cream)}
  ${sparkle(158, 330, 0.75, BG.cream)}
  ${heart(864, 440, 0.9, BG.terracotta)}
  ${wave(872, BG.coral, 0.75)}
  ${place({ skin: "warm", female: true, lashes: true, earrings: "studs", mouth: "smile", hair: { style: "bun", color: "chestnut" }, outfit: { kind: "blouse", color: "sage" } }, { x: 20, bottom: 1000, scale: 1.0 })}
  ${place({ skin: "light", beard: "short", brow: 8, mouth: "smile", hair: { style: "side-part", color: "chestnut" }, outfit: { kind: "shirt", color: "terracotta" } }, { x: 540, bottom: 1000, scale: 1.0 })}
  ${place({ skin: "tan", kid: true, mouth: "grin", hair: { style: "messy", color: "espresso" }, outfit: { kind: "crew", color: "greyblue" } }, { x: 246, bottom: 1000, scale: 0.72 })}
  ${place({ skin: "light", kid: true, female: true, mouth: "grin", hair: { style: "pigtails", color: "copper" }, outfit: { kind: "crew", color: "coral" } }, { x: 414, bottom: 1000, scale: 0.68 })}`,
  1000,
  1000,
  "Ilustración de una madre y un padre con su hijo y su hija",
);
writeFileSync(join(famDir, "padres-hijos.svg"), padresHijos, "utf8");

const hermanos = wrap(
  `${rect(BG.greyblue)}
  ${arch(170, 140, 660, 900, BG.cream)}
  ${circle(500, 440, 305, BG.coral)}
  ${circle(168, 206, 56, BG.mustard)}
  ${sprig(880, 520, 1.1, 12, BG.cream, true)}
  ${sparkle(840, 300, 0.8, BG.cream)}
  ${sparkle(130, 420, 0.65, BG.terracotta)}
  ${heart(856, 760, 0.9, BG.cream)}
  ${wave(886, BG.mustard, 0.8)}
  ${place({ skin: "tan", kid: true, female: true, mouth: "grin", hair: { style: "braids", color: "espresso" }, outfit: { kind: "crew", color: "mustard" } }, { x: 58, bottom: 1000, scale: 0.84 })}
  ${place({ skin: "light", kid: true, mouth: "grin", hair: { style: "messy", color: "chestnut" }, outfit: { kind: "crew", color: "sage" } }, { x: 306, bottom: 1000, scale: 0.78 })}
  ${place({ skin: "brown", kid: true, female: true, mouth: "grin", hair: { style: "pigtails", color: "espresso" }, outfit: { kind: "crew", color: "coral" } }, { x: 512, bottom: 1000, scale: 0.7 })}`,
  1000,
  1000,
  "Ilustración de tres hermanos sonriendo",
);
writeFileSync(join(famDir, "hermanos.svg"), hermanos, "utf8");

/* ------------------------- ÁLBUM DE DEMOSTRACIÓN ------------------------ */

const albumScenes = {
  "grupo": {
    label: "La familia al completo, 1952",
    inner: () => `${rect(BG.sand)}
      ${arch(110, 120, 780, 900, BG.sage)}
      ${circle(500, 360, 255, BG.mustard)}
      ${sprig(58, 540, 1.05, -10, BG.terracotta)}
      ${sprig(944, 520, 1.0, 10, BG.terracotta, true)}
      ${sparkle(852, 230, 0.8, BG.cream)}
      ${wave(880, BG.cream, 0.6)}
      ${place({ skin: "light", senior: true, wrinkles: true, beard: "moustache", glasses: "round", brow: 8, mouth: "smile", hair: { style: "side-part", color: "grey" }, outfit: { kind: "cardigan", color: "greyblue", inner: "cream" } }, { x: 148, y: 146, scale: 0.86 })}
      ${place({ skin: "tan", senior: true, female: true, wrinkles: true, earrings: "pearls", mouth: "smile", hair: { style: "bun", color: "grey" }, outfit: { kind: "blouse", color: "cream" } }, { x: 400, y: 146, scale: 0.86 })}
      ${place({ skin: "warm", female: true, lashes: true, mouth: "smile", hair: { style: "bun", color: "chestnut" }, outfit: { kind: "blouse", color: "terracotta" } }, { x: 16, bottom: 1000, scale: 0.95 })}
      ${place({ skin: "tan", beard: "short", brow: 8, mouth: "smile", hair: { style: "side-part", color: "espresso" }, outfit: { kind: "shirt", color: "greyblue" } }, { x: 522, bottom: 1000, scale: 0.95 })}
      ${place({ skin: "tan", kid: true, female: true, mouth: "grin", hair: { style: "braids", color: "espresso" }, outfit: { kind: "crew", color: "cream" } }, { x: 214, bottom: 1000, scale: 0.62 })}
      ${place({ skin: "light", kid: true, mouth: "grin", hair: { style: "messy", color: "chestnut" }, outfit: { kind: "crew", color: "sage" } }, { x: 350, bottom: 1000, scale: 0.6 })}
      ${place({ skin: "warm", kid: true, female: true, mouth: "grin", hair: { style: "pigtails", color: "espresso" }, outfit: { kind: "crew", color: "mustard" } }, { x: 486, bottom: 1000, scale: 0.56 })}`,
  },
  "boda": {
    label: "La boda de Antonio y Remedios, 1938",
    inner: () => `${rect(BG.cream)}
      ${arch(210, 140, 580, 900, BG.dustypink)}
      ${circle(500, 390, 252, BG.mustard)}
      ${sprig(86, 560, 1.1, -10, BG.sage)}
      ${sprig(910, 540, 1.05, 12, BG.sage, true)}
      ${heart(500, 216, 0.8, BG.coral)}
      ${sparkle(806, 220, 0.8, BG.cream)}
      ${sparkle(176, 300, 0.65, BG.terracotta)}
      ${wave(886, BG.sage, 0.65)}
      ${place({ skin: "tan", senior: false, beard: "moustache", brow: 8, mouth: "smile", hair: { style: "side-part", color: "espresso" }, outfit: { kind: "cardigan", color: "greyblue", inner: "cream" } }, { x: 40, bottom: 1000, scale: 1.08 })}
      ${place({ skin: "light", female: true, lashes: true, earrings: "pearls", mouth: "smile", hair: { style: "bun", color: "chestnut" }, outfit: { kind: "blouse", color: "cream" } }, { x: 420, bottom: 1000, scale: 1.08 })}`,
  },
  "remedios": {
    label: "Remedios con su madre, 1916",
    inner: () => `${rect(BG.cream)}
      ${arch(190, 150, 620, 880, BG.terracotta, 0.6)}
      ${circle(500, 400, 275, BG.sage)}
      ${sprig(94, 540, 1.05, -10, BG.cream)}
      ${sparkle(842, 250, 0.75, BG.mustard)}
      ${sparkle(156, 330, 0.6, BG.cream)}
      ${wave(882, BG.dustypink, 0.7)}
      ${place({ skin: "warm", female: true, lashes: true, mouth: "smile", hair: { style: "bun", color: "espresso" }, outfit: { kind: "blouse", color: "sage" } }, { x: 62, bottom: 1000, scale: 1.08 })}
      ${place({ skin: "tan", kid: true, female: true, mouth: "smile", hair: { style: "pigtails", color: "espresso" }, outfit: { kind: "crew", color: "dustypink" } }, { x: 372, bottom: 1000, scale: 0.84 })}`,
  },
  "carmen-bebe": {
    label: "Carmen con su primera nieta, 2015",
    inner: () => `${rect(BG.mustard)}
      ${arch(180, 150, 640, 880, BG.cream)}
      ${circle(500, 430, 300, BG.coral)}
      ${sprig(884, 520, 1.1, 12, BG.cream, true)}
      ${sparkle(152, 300, 0.75, BG.cream)}
      ${heart(842, 336, 0.85, BG.terracotta)}
      ${heart(170, 500, 0.65, BG.cream)}
      ${wave(884, BG.terracotta, 0.75)}
      ${place({ skin: "light", senior: true, female: true, wrinkles: true, glasses: "round", earrings: "pearls", mouth: "smile", hair: { style: "bun", color: "silver" }, outfit: { kind: "blouse", color: "dustypink" } }, { x: 52, bottom: 1000, scale: 1.04 })}
      ${place({ skin: "warm", kid: true, female: true, mouth: "grin", hair: { style: "pigtails", color: "espresso" }, outfit: { kind: "crew", color: "coral" } }, { x: 392, bottom: 1000, scale: 0.84 })}`,
  },
  "molino": {
    label: "Verano en Galicia, 2023",
    inner: () => `${rect(BG.greyblue)}
      ${circle(806, 196, 86, BG.mustard)}
      ${cloud(214, 226, 0.9, BG.cream)}
      ${cloud(620, 158, 0.62, BG.cream)}
      ${sparkle(920, 320, 0.7, BG.cream)}
      ${wave(630, BG.sage, 0.95)}
      ${wave(780, BG.cream, 0.75)}
      ${sprig(92, 690, 1.15, -8, BG.sage)}
      ${wave(900, BG.sage, 0.85)}
      ${place({ skin: "warm", female: true, lashes: true, earrings: "hoops", mouth: "smile", hair: { style: "long-wavy", color: "auburn" }, outfit: { kind: "blouse", color: "terracotta" } }, { x: 30, bottom: 1000, scale: 1.06 })}
      ${place({ skin: "tan", kid: true, female: true, mouth: "grin", hair: { style: "braids", color: "espresso" }, outfit: { kind: "crew", color: "coral" } }, { x: 392, bottom: 1000, scale: 0.84 })}`,
  },
  "mateo": {
    label: "Los primeros días de Mateo, 2019",
    inner: () => `${rect(BG.sage)}
      ${arch(180, 150, 640, 880, BG.cream)}
      ${circle(500, 405, 282, BG.mustard)}
      ${circle(832, 196, 54, BG.coral)}
      ${sprig(96, 560, 1.05, -10, BG.cream)}
      ${sparkle(170, 300, 0.7, BG.cream)}
      ${heart(846, 410, 0.85, BG.terracotta)}
      ${wave(884, BG.greyblue, 0.65)}
      ${place({ skin: "light", female: true, lashes: true, mouth: "smile", hair: { style: "bun", color: "chestnut" }, outfit: { kind: "blouse", color: "cream" } }, { x: 16, bottom: 1000, scale: 1.0 })}
      ${place({ skin: "brown", beard: "short", brow: 8, mouth: "smile", hair: { style: "side-part", color: "espresso" }, outfit: { kind: "shirt", color: "greyblue" } }, { x: 524, bottom: 1000, scale: 1.0 })}
      ${place({ skin: "warm", kid: true, mouth: "grin", hair: { style: "curly-short", color: "espresso" }, outfit: { kind: "crew", color: "cream" } }, { x: 296, bottom: 1000, scale: 0.62 })}`,
  },
  "pies": {
    label: "Los pies de Olivia, 2015",
    inner: () => `${rect(BG.cream)}
      ${arch(170, 130, 660, 900, BG.dustypink)}
      ${circle(500, 430, 288, BG.cream)}
      ${sparkle(196, 218, 0.8, BG.mustard)}
      ${sparkle(822, 300, 0.7, BG.terracotta)}
      ${heart(812, 672, 0.9, BG.coral)}
      ${heart(188, 624, 0.62, BG.mustard)}
      ${foot(392, 372, -12, 1)}
      ${foot(628, 462, 10, 0.94)}
      ${wave(838, BG.sage, 0.95)}
      <path d="M 0 838 C 190 792 360 878 560 842 C 740 806 890 852 1000 822" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity=".3"/>
      <path d="M 250 910 C 300 880 360 900 380 940" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".25"/>
      <path d="M 690 900 C 740 876 800 890 830 930" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".25"/>`,
  },
  "rosa-nieta": {
    label: "Rosa con Olivia en Buenos Aires, 2024",
    inner: () => `${rect(BG.dustypink)}
      ${arch(185, 150, 630, 880, BG.cream)}
      ${circle(500, 420, 295, BG.sage)}
      ${circle(836, 190, 56, BG.mustard)}
      ${sprig(96, 550, 1.05, -10, BG.cream)}
      ${sparkle(160, 310, 0.7, BG.cream)}
      ${heart(850, 420, 0.85, BG.terracotta)}
      ${wave(882, BG.mustard, 0.75)}
      ${place({ skin: "tan", senior: true, female: true, wrinkles: true, earrings: "studs", mouth: "smile", hair: { style: "curls", color: "silver" }, outfit: { kind: "blouse", color: "sage" } }, { x: 40, bottom: 1000, scale: 1.04 })}
      ${place({ skin: "tan", kid: true, female: true, mouth: "grin", hair: { style: "braids", color: "espresso" }, outfit: { kind: "crew", color: "mustard" } }, { x: 404, bottom: 1000, scale: 0.82 })}`,
  },
  "dos-hijos": {
    label: "Una tarde cualquiera en la cocina, 2014",
    inner: () => `${rect(BG.sage)}
      ${arch(175, 145, 650, 890, BG.cream)}
      ${circle(500, 420, 295, BG.mustard)}
      ${circle(834, 190, 56, BG.coral)}
      ${sprig(96, 560, 1.05, -10, BG.cream)}
      ${sparkle(160, 300, 0.7, BG.cream)}
      ${heart(852, 420, 0.85, BG.terracotta)}
      ${wave(880, BG.coral, 0.7)}
      ${place({ skin: "warm", female: true, lashes: true, earrings: "hoops", mouth: "smile", hair: { style: "bob", color: "copper" }, outfit: { kind: "blouse", color: "terracotta" } }, { x: 28, bottom: 1000, scale: 1.02 })}
      ${place({ skin: "light", kid: true, mouth: "grin", hair: { style: "messy", color: "chestnut" }, outfit: { kind: "crew", color: "greyblue" } }, { x: 272, bottom: 1000, scale: 0.74 })}
      ${place({ skin: "warm", kid: true, female: true, mouth: "grin", hair: { style: "pigtails", color: "espresso" }, outfit: { kind: "crew", color: "coral" } }, { x: 446, bottom: 1000, scale: 0.68 })}`,
  },
  "madre-bebe": {
    label: "Madre con su hija de la mano, recuerdo antiguo",
    inner: () => `${rect(BG.cream)}
      ${arch(190, 145, 620, 890, BG.greyblue, 0.75)}
      ${circle(500, 405, 275, BG.sand)}
      ${sprig(90, 540, 1.05, -10, BG.terracotta)}
      ${sparkle(840, 250, 0.75, BG.cream)}
      ${wave(884, BG.sand, 0.8)}
      ${place({ skin: "light", female: true, lashes: true, mouth: "smile", hair: { style: "bun", color: "chestnut" }, outfit: { kind: "blouse", color: "cream" } }, { x: 112, bottom: 1000, scale: 1.06 })}
      ${place({ skin: "warm", kid: true, female: true, mouth: "smile", hair: { style: "braids", color: "espresso" }, outfit: { kind: "crew", color: "sage" } }, { x: 382, bottom: 1000, scale: 0.82 })}`,
  },
};

/** Pie de bebé ilustrado (se usa en la escena de "Los pies de Olivia"). */
function foot(tx, ty, rot, scale) {
  const sk = SKIN.porcelain;
  return `<g transform="translate(${tx} ${ty}) rotate(${rot}) scale(${scale})">
    <rect x="-62" y="140" width="124" height="440" rx="54" fill="${sk.base}" stroke="${INK}" stroke-width="8"/>
    <ellipse cx="0" cy="80" rx="112" ry="146" fill="${sk.base}" stroke="${INK}" stroke-width="8"/>
    <ellipse cx="0" cy="140" rx="66" ry="58" fill="${sk.blush}" opacity=".35"/>
    <g fill="${sk.base}" stroke="${INK}" stroke-width="8">
      <circle cx="-64" cy="-70" r="36"/>
      <circle cx="-6" cy="-104" r="29"/>
      <circle cx="42" cy="-96" r="26"/>
      <circle cx="82" cy="-72" r="23"/>
      <circle cx="110" cy="-36" r="20"/>
    </g>
    <g fill="none" stroke="${INK}" stroke-width="3.6" opacity=".5" stroke-linecap="round">
      <path d="M -62 -86 q 4 10 0 20"/>
      <path d="M -4 -118 q 4 8 0 16"/>
      <path d="M 42 -108 q 4 7 0 14"/>
      <path d="M 82 -84 q 3 6 0 12"/>
    </g>
  </g>`;
}

const albumMeta = {
  "grupo": "La familia al completo, 1952",
  "boda": "La boda de Antonio y Remedios, 1938",
  "remedios": "Remedios con su madre, 1916",
  "carmen-bebe": "Carmen con su primera nieta, 2015",
  "molino": "Verano en Galicia, 2023",
  "mateo": "Los primeros días de Mateo, 2019",
  "pies": "Los pies de Olivia, 2015",
  "rosa-nieta": "Rosa con Olivia en Buenos Aires, 2024",
  "dos-hijos": "Una tarde cualquiera en la cocina, 2014",
  "madre-bebe": "Recuerdo antiguo de madre e hija",
};

for (const [key, sc] of Object.entries(albumScenes)) {
  writeFileSync(join(albumDir, `${key}.svg`), wrap(sc.inner(), 1000, 1000, sc.label), "utf8");
}

/* --------------------------- hoja de contactos -------------------------- */

const groups = [
  {
    title: "Portada y bienvenida",
    note: "Composiciones verticales 4:5 (1000×1250) para el arco de la portada y el panel de entrar.",
    items: [
      { file: "hero-familia.svg", label: "Portada · familia multigeneracional" },
      { file: "bienvenida-familia.svg", label: "Bienvenida · abuelos, madre e hijos" },
    ],
  },
  {
    title: "Colección de familias",
    note: "Retratos individuales, pareja, familia pequeña, familia numerosa, abuelos con nietos, padres e hijos y hermanos.",
    items: [
      { file: "familias/retrato-mujer.svg", label: "Retrato individual · mujer" },
      { file: "familias/retrato-mayor.svg", label: "Retrato individual · hombre mayor" },
      { file: "familias/pareja.svg", label: "Pareja" },
      { file: "familias/familia-pequena.svg", label: "Familia pequeña" },
      { file: "familias/abuelos-nietos.svg", label: "Abuelos con nietos" },
      { file: "familias/familia-numerosa.svg", label: "Familia numerosa" },
      { file: "familias/padres-hijos.svg", label: "Padres e hijos" },
      { file: "familias/hermanos.svg", label: "Hermanos" },
    ],
  },
  {
    title: "Álbum de demostración",
    note: "Ilustraciones que sustituyen a las fotografías de relleno de los recuerdos de ejemplo. Las fotos originales siguen guardadas en Storage, intactas.",
    items: Object.keys(albumMeta).map((k) => ({ file: `album/${k}.svg`, label: albumMeta[k] })),
  },
];

const sheet = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>RAÍCES · Biblioteca de ilustraciones editoriales</title>
<style>
  :root { --cream:#F5EDE0; --ink:#43332B; --muted:#857769; }
  * { box-sizing:border-box; }
  body { margin:0; padding:40px 46px 60px; background:var(--cream); color:var(--ink); font-family:-apple-system,"Segoe UI",Roboto,sans-serif; }
  h1 { font-family:Georgia,serif; font-weight:500; font-size:32px; margin:0 0 6px; letter-spacing:-.01em; }
  .lead { color:var(--muted); font-size:14px; margin:0 0 30px; max-width:820px; line-height:1.5; }
  h2 { font-family:Georgia,serif; font-weight:500; font-size:22px; margin:36px 0 4px; }
  .note { color:var(--muted); font-size:12.5px; margin:0 0 16px; }
  .grid { display:grid; grid-template-columns:repeat(4,1fr); gap:20px; }
  .grid.two { grid-template-columns:repeat(2,1fr); max-width:680px; }
  figure { margin:0; background:#fffdf9; border-radius:24px; padding:12px; border:1px solid rgba(67,51,43,.1); box-shadow:0 18px 32px -28px rgba(67,51,43,.4); }
  figure img { width:100%; aspect-ratio:1; object-fit:cover; border-radius:16px; display:block; }
  .grid.two figure img { aspect-ratio:4/5; border-radius:18px; }
  figcaption { padding:9px 3px 2px; font-size:12.5px; color:#5b5147; }
</style></head>
<body>
  <h1>RAÍCES · Biblioteca de ilustraciones editoriales</h1>
  <p class="lead">Ilustración vectorial propia, estilo cómic minimalista y cálido, trazo #43332B y paleta pastel (terracota, coral, mostaza, salvia, azul grisáceo, crema y rosa empolvado). Sin fotografías, stock ni 3D.</p>
  ${groups.map((g) => `<h2>${g.title}</h2><p class="note">${g.note}</p><div class="grid${g.items.length <= 2 ? " two" : ""}">${g.items.map((i) => `<figure><img src="${i.file}" alt="${i.label}" ><figcaption>${i.label}</figcaption></figure>`).join("")}</div>`).join("\n")}
</body></html>`;
writeFileSync(join(base, "hoja-de-contactos.html"), sheet, "utf8");

console.log("Biblioteca editorial generada en public/ilustraciones (portada, bienvenida, 8 familias y 10 recuerdos de álbum).");
