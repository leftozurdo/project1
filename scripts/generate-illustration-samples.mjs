/**
 * Genera la MUESTRA de 6 ilustraciones editoriales para validación de estilo
 * y su hoja de contactos. No sustituye todavía la biblioteca de la app.
 *
 * Uso: node scripts/generate-illustration-samples.mjs
 * Salida: public/ilustraciones/muestra/*.svg + hoja-de-contactos.html
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BG, INK, OUTFIT, place } from "./illustrations-editorial.mjs";

const root = process.cwd();
const outDir = join(root, "public", "ilustraciones", "muestra");
mkdirSync(outDir, { recursive: true });

/* --------------------------- piezas de fondo --------------------------- */

const arch = (x, y, w, h, fill) =>
  `<path d="M ${x} ${y + h} L ${x} ${y + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} L ${x + w} ${y + h} Z" fill="${fill}"/>`;

const sparkle = (x, y, s, fill) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M 0 -18 C 3 -6 6 -3 18 0 C 6 3 3 6 0 18 C -3 6 -6 3 -18 0 C -6 -3 -3 -6 0 -18 Z" fill="${fill}"/>`;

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

const frame = (bg, extra) => `
  <rect width="1000" height="1000" fill="${bg}"/>
  ${extra}`;

/* ------------------------------- escenas ------------------------------- */

const scenes = [
  {
    file: "muestra-01-retrato-mujer",
    title: "Retrato individual",
    subtitle: "Mujer · melena ondulada, blusa crema y aros",
    svg: () => {
      const s = [];
      s.push(frame(BG.coral, `
        ${arch(190, 120, 620, 900, BG.terracotta)}
        <circle cx="500" cy="430" r="300" fill="${BG.cream}" opacity=".92"/>
        <circle cx="150" cy="170" r="62" fill="${BG.mustard}"/>
        <circle cx="858" cy="250" r="18" fill="${BG.cream}"/>
        ${sparkle(852, 356, 0.9, BG.cream)}
        ${sparkle(136, 322, 0.6, BG.terracotta)}
        ${sprig(870, 470, 1.35, 8, BG.sage)}
        <path d="M 0 900 C 200 850 380 940 620 900 C 780 872 900 910 1000 880 L 1000 1000 L 0 1000 Z" fill="${BG.terracotta}" opacity=".55"/>
      `));
      s.push(place({
        skin: "brown", female: true, lashes: true, earrings: "hoops", mouth: "smile", brow: 6,
        hair: { style: "long-wavy", color: "espresso" },
        outfit: { kind: "blouse", color: "cream" },
      }, { x: 202, y: 96, scale: 1.42 }));
      return s.join("\n");
    },
  },
  {
    file: "muestra-02-retrato-mayor",
    title: "Retrato individual",
    subtitle: "Hombre mayor · pelo y barba plateados, gafas redondas",
    svg: () => {
      const s = [];
      s.push(frame(BG.sage, `
        <circle cx="500" cy="400" r="334" fill="${BG.terracotta}" opacity=".85"/>
        <circle cx="500" cy="400" r="290" fill="${BG.mustard}"/>
        <path d="M 0 780 C 220 720 380 820 560 780 C 740 740 880 800 1000 760 L 1000 1000 L 0 1000 Z" fill="${BG.cream}" opacity=".65"/>
        ${sprig(130, 560, 1.25, -10, BG.terracotta)}
        ${sprig(880, 300, 1.0, 16, BG.sage, true)}
        ${sparkle(860, 620, 0.75, BG.cream)}
        <circle cx="112" cy="180" r="14" fill="${BG.cream}"/>
      `));
      s.push(place({
        skin: "tan", senior: true, wrinkles: true, beard: "full", glasses: "round", mouth: "smile", brow: 8,
        hair: { style: "crop", color: "silver" },
        outfit: { kind: "cardigan", color: "greyblue", inner: "cream" },
      }, { x: 206, y: 92, scale: 1.4 }));
      return s.join("\n");
    },
  },
  {
    file: "muestra-03-pareja",
    title: "Pareja",
    subtitle: "Dos retratos de medio cuerpo enlazados",
    svg: () => {
      const s = [];
      s.push(frame(BG.cream, `
        ${arch(250, 150, 500, 880, BG.dustypink)}
        <circle cx="520" cy="420" r="290" fill="${BG.cream}" opacity=".8"/>
        <circle cx="140" cy="180" r="70" fill="${BG.sage}"/>
        <circle cx="872" cy="190" r="44" fill="${BG.mustard}"/>
        <path d="M 0 860 C 180 820 320 910 520 880 C 720 850 860 900 1000 860 L 1000 1000 L 0 1000 Z" fill="${BG.sage}" opacity=".7"/>
        ${sparkle(882, 420, 0.8, BG.terracotta)}
        ${sprig(90, 540, 1.1, -8, BG.dustypink)}
      `));
      s.push(place({
        skin: "tan", female: true, lashes: true, earrings: "hoops", mouth: "smile", brow: 6,
        hair: { style: "long-wavy", color: "auburn" },
        outfit: { kind: "blouse", color: "sage" },
      }, { x: 392, y: 1000 - 720 * 1.14, scale: 1.14 }));
      s.push(place({
        skin: "deep", beard: "short", mouth: "smile", brow: 8,
        hair: { style: "curly-short", color: "espresso" },
        outfit: { kind: "shirt", color: "mustard" },
      }, { x: 52, y: 1000 - 720 * 1.14, scale: 1.14 }));
      return s.join("\n");
    },
  },
  {
    file: "muestra-04-familia-pequena",
    title: "Familia pequeña",
    subtitle: "Madre, padre e hija",
    svg: () => {
      const s = [];
      s.push(frame(BG.greyblue, `
        ${arch(210, 180, 580, 850, BG.cream)}
        <circle cx="840" cy="200" r="88" fill="${BG.mustard}"/>
        <circle cx="130" cy="240" r="40" fill="${BG.dustypink}"/>
        <path d="M 0 880 C 200 830 380 930 600 890 C 780 860 900 900 1000 872 L 1000 1000 L 0 1000 Z" fill="${BG.sage}" opacity=".85"/>
        ${sparkle(154, 380, 0.75, BG.cream)}
        ${sprig(878, 520, 1.15, 10, BG.dustypink)}
      `));
      // Madre (izquierda) y padre (derecha) al fondo
      s.push(place({
        skin: "light", female: true, lashes: true, earrings: "studs", mouth: "smile", brow: 6,
        hair: { style: "bun", color: "chestnut" },
        outfit: { kind: "blouse", color: "terracotta" },
      }, { x: 36, bottom: 1000, scale: 1.0 }));
      s.push(place({
        skin: "brown", beard: "short", mouth: "smile", brow: 8,
        hair: { style: "side-part", color: "espresso" },
        outfit: { kind: "shirt", color: "sage" },
      }, { x: 544, bottom: 1000, scale: 1.0 }));
      // Hija delante, en el centro
      s.push(place({
        skin: "warm", kid: true, female: true, mouth: "grin", brow: 5.5, earrings: "studs",
        hair: { style: "pigtails", color: "espresso" },
        outfit: { kind: "crew", color: "coral" },
      }, { x: 336, bottom: 1000, scale: 0.78 }));
      return s.join("\n");
    },
  },
  {
    file: "muestra-05-abuelos-nietos",
    title: "Abuelos con nietos",
    subtitle: "Dos generaciones · familia multigeneracional",
    svg: () => {
      const s = [];
      s.push(frame(BG.dustypink, `
        <circle cx="500" cy="480" r="380" fill="${BG.sage}"/>
        <circle cx="500" cy="480" r="300" fill="${BG.cream}" opacity=".55"/>
        <circle cx="846" cy="170" r="62" fill="${BG.mustard}"/>
        <path d="M 0 900 C 200 856 380 940 600 904 C 780 874 900 912 1000 884 L 1000 1000 L 0 1000 Z" fill="${BG.sage}" opacity=".8"/>
        ${sprig(116, 520, 1.05, -10, BG.cream)}
        ${sparkle(878, 420, 0.8, BG.cream)}
        ${sparkle(150, 246, 0.6, BG.terracotta)}
      `));
      // Abuelo (izquierda) y abuela (derecha) detrás
      s.push(place({
        skin: "warm", senior: true, wrinkles: true, gender: "male", mouth: "smile", brow: 8,
        glasses: "round", beard: "moustache",
        hair: { style: "crop", color: "grey" },
        outfit: { kind: "cardigan", color: "sage", inner: "cream" },
      }, { x: 30, bottom: 1000, scale: 0.98 }));
      s.push(place({
        skin: "light", senior: true, female: true, wrinkles: true, lashes: true, earrings: "pearls", mouth: "smile", brow: 6,
        hair: { style: "bun", color: "silver" },
        outfit: { kind: "blouse", color: "cream" },
      }, { x: 548, bottom: 1000, scale: 0.98 }));
      // Nieta y nieto delante
      s.push(place({
        skin: "tan", kid: true, female: true, mouth: "grin", brow: 5.5,
        hair: { style: "braids", color: "espresso" },
        outfit: { kind: "crew", color: "coral" },
      }, { x: 236, bottom: 1000, scale: 0.72 }));
      s.push(place({
        skin: "warm", kid: true, mouth: "grin", brow: 5.5,
        hair: { style: "curly-short", color: "espresso" },
        outfit: { kind: "crew", color: "mustard" },
      }, { x: 456, bottom: 1000, scale: 0.7 }));
      return s.join("\n");
    },
  },
  {
    file: "muestra-06-familia-numerosa",
    title: "Familia numerosa",
    subtitle: "Tres generaciones · siete personas",
    svg: () => {
      const s = [];
      s.push(frame(BG.cream, `
        ${arch(120, 110, 760, 900, BG.terracotta)}
        <circle cx="500" cy="420" r="350" fill="${BG.cream}" opacity=".58"/>
        <circle cx="862" cy="180" r="50" fill="${BG.mustard}"/>
        <path d="M 0 880 C 180 830 360 920 580 880 C 760 848 900 892 1000 856 L 1000 1000 L 0 1000 Z" fill="${BG.sage}" opacity=".9"/>
        ${sprig(64, 470, 1.0, -12, BG.sage)}
        ${sprig(934, 470, 1.0, 12, BG.sage, true)}
        ${sparkle(120, 250, 0.7, BG.cream)}
        ${sparkle(890, 396, 0.7, BG.cream)}
      `));
      // Abuelos (fila del fondo)
      s.push(place({
        skin: "light", senior: true, wrinkles: true, mouth: "smile", brow: 8,
        glasses: "round", beard: "full",
        hair: { style: "crop", color: "grey" },
        outfit: { kind: "cardigan", color: "greyblue", inner: "cream" },
      }, { x: 156, y: 146, scale: 0.86 }));
      s.push(place({
        skin: "warm", senior: true, female: true, wrinkles: true, earrings: "pearls", mouth: "smile", brow: 6,
        hair: { style: "bun", color: "silver" },
        outfit: { kind: "blouse", color: "dustypink" },
      }, { x: 402, y: 146, scale: 0.86 }));
      // Padres (fila intermedia)
      s.push(place({
        skin: "warm", female: true, lashes: true, earrings: "hoops", mouth: "smile", brow: 6,
        hair: { style: "long-wavy", color: "auburn" },
        outfit: { kind: "blouse", color: "terracotta" },
      }, { x: 16, bottom: 1000, scale: 0.96 }));
      s.push(place({
        skin: "deep", beard: "short", mouth: "smile", brow: 8,
        hair: { style: "curly-short", color: "espresso" },
        outfit: { kind: "shirt", color: "cream" },
      }, { x: 520, bottom: 1000, scale: 0.96 }));
      // Hijos (fila delantera)
      s.push(place({
        skin: "tan", kid: true, female: true, mouth: "grin", brow: 5.5,
        hair: { style: "pigtails", color: "espresso" },
        outfit: { kind: "crew", color: "sage" },
      }, { x: 228, bottom: 1000, scale: 0.62 }));
      s.push(place({
        skin: "light", kid: true, mouth: "grin", brow: 5.5,
        hair: { style: "messy", color: "chestnut" },
        outfit: { kind: "crew", color: "mustard" },
      }, { x: 358, bottom: 1000, scale: 0.6 }));
      s.push(place({
        skin: "brown", kid: true, female: true, mouth: "grin", brow: 5.5,
        hair: { style: "braids", color: "espresso" },
        outfit: { kind: "crew", color: "coral" },
      }, { x: 496, bottom: 1000, scale: 0.56 }));
      return s.join("\n");
    },
  },
];

const wrap = (inner, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img" aria-label="${label}">
  ${inner}
</svg>
`;

for (const sc of scenes) {
  writeFileSync(join(outDir, `${sc.file}.svg`), wrap(sc.svg(), sc.title), "utf8");
}

const sheet = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>RAÍCES · Muestra de ilustraciones editoriales</title>
<style>
  :root { --cream:#F5EDE0; --ink:#43332B; --sage:#9FB08F; --terra:#C8674A; --muted:#8a7d6f; }
  * { box-sizing: border-box; }
  body { margin:0; padding:44px 48px 56px; background:var(--cream); color:var(--ink); font-family: -apple-system, "Segoe UI", Roboto, sans-serif; }
  header { display:flex; align-items:flex-end; justify-content:space-between; gap:28px; margin-bottom:30px; }
  h1 { font-family: Georgia, "Times New Roman", serif; font-weight:500; font-size:34px; margin:0 0 6px; letter-spacing:-.01em; }
  .sub { color:var(--muted); font-size:14px; margin:0; }
  .badge { display:inline-flex; align-items:center; gap:8px; padding:8px 14px; border:1px solid rgba(67,51,43,.22); border-radius:999px; font-size:12.5px; color:#6d6155; white-space:nowrap; }
  .grid { display:grid; grid-template-columns:repeat(3, 1fr); gap:30px; }
  figure { margin:0; background:#fff; border-radius:30px; padding:16px; box-shadow:0 22px 40px -32px rgba(67,51,43,.35); border:1px solid rgba(67,51,43,.08); }
  .art { width:100%; aspect-ratio:1; border-radius:20px; overflow:hidden; display:block; }
  .art img { width:100%; height:100%; object-fit:cover; display:block; }
  figcaption { padding:14px 4px 4px; }
  .title { font-family: Georgia, serif; font-size:19px; }
  .desc { color:var(--muted); font-size:12.5px; margin-top:3px; }
  .crops { display:flex; align-items:center; gap:12px; margin-top:12px; }
  .crops span.lbl { font-size:10.5px; letter-spacing:.14em; text-transform:uppercase; color:#9a8e80; margin-right:2px; }
  .crop { border-radius:999px; overflow:hidden; flex:none; border:2px solid rgba(67,51,43,.1); background:#fff; }
  .crop img { width:100%; height:100%; object-fit:cover; display:block; }
  footer { margin-top:32px; font-size:12.5px; color:var(--muted); display:flex; gap:10px; flex-wrap:wrap; }
  .sw { display:inline-flex; align-items:center; gap:6px; }
  .dot { width:14px; height:14px; border-radius:999px; border:1px solid rgba(67,51,43,.15); display:inline-block; }
</style></head>
<body>
  <header>
    <div>
      <h1>RAÍCES · Muestra de ilustraciones editoriales</h1>
      <p class="sub">6 ilustraciones para validar el estilo oficial: retrato individual, pareja, familia pequeña, abuelos con nietos y familia numerosa. Cada una se prueba también recortada en círculo a 72 · 44 · 28 px.</p>
    </div>
    <span class="badge">Muestra de validación · 6 piezas</span>
  </header>
  <div class="grid">
    ${scenes.map((sc) => `<figure>
      <div class="art"><img src="${sc.file}.svg" alt="${sc.title}"></div>
      <figcaption>
        <div class="title">${sc.title}</div>
        <div class="desc">${sc.subtitle}</div>
        <div class="crops">
          <span class="lbl">Círculo</span>
          <span class="crop" style="width:72px;height:72px"><img src="${sc.file}.svg" alt=""></span>
          <span class="crop" style="width:44px;height:44px"><img src="${sc.file}.svg" alt=""></span>
          <span class="crop" style="width:28px;height:28px"><img src="${sc.file}.svg" alt=""></span>
        </div>
      </figcaption>
    </figure>`).join("\n")}
  </div>
  <footer>
    <span>Paleta:</span>
    ${[["Terracota", "#C8674A"], ["Coral", "#E08D77"], ["Mostaza", "#D9A94E"], ["Salvia", "#9FB08F"], ["Azul grisáceo", "#8FA6B8"], ["Crema", "#F2E8D8"], ["Rosa empolvado", "#DCA7A5"]]
      .map(([n, c]) => `<span class="sw"><i class="dot" style="background:${c}"></i>${n}</span>`).join("")}
    <span style="margin-left:auto">Trazo cálido #43332B · Ilustración vectorial propia · sin fotos ni stock</span>
  </footer>
</body></html>`;
writeFileSync(join(outDir, "hoja-de-contactos.html"), sheet, "utf8");

console.log(`Muestra generada: ${scenes.length} ilustraciones en public/ilustraciones/muestra`);
