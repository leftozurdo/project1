/**
 * MUESTRA de la nueva dirección artística de RAÍCES:
 * ilustración editorial vectorial · pop suave · pastel etéreo.
 *
 * 6 piezas para validar la colección:
 *   01 retrato individual · 02 retrato mayor · 03 pareja
 *   04 hermanos · 05 padres e hijos · 06 familia multigeneracional (portada 4:5)
 *
 * Uso: node scripts/generate-pop-samples.mjs
 * Salida: public/ilustraciones/muestra-pop/*.svg + hoja-de-contactos.html
 * No toca base de datos, app ni ilustraciones existentes.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  BG, INK, PALETTE, TONE,
  arch, glow, hill, sparkle, sprig, softSprig, dotsGrid, place, svg,
} from "./illustrations-pop.mjs";

const root = process.cwd();
const outDir = join(root, "public", "ilustraciones", "muestra-pop");
mkdirSync(outDir, { recursive: true });

const scenes = [];

/* -------------------- 01 · Retrato individual (mujer) -------------------- */
scenes.push({
  file: "pop-01-retrato-mujer",
  title: "Retrato individual",
  subtitle: "Mujer · melena ondulada, blusa salvia y aros",
  w: 1000, h: 1000,
  svg: () => svg(`
    <rect width="1000" height="1000" fill="${BG.rosa}"/>
    ${glow("g1", 500, 430, 460, "#FFFFFF", 0.75)}
    ${arch(244, 128, 512, 900, TONE.lavanda.base)}
    <circle cx="500" cy="430" r="296" fill="${TONE.crema.light}" opacity=".9"/>
    <circle cx="168" cy="196" r="60" fill="${TONE.mantequilla.base}"/>
    <circle cx="848" cy="268" r="20" fill="${TONE.melocoton.base}"/>
    ${sparkle(846, 388, 0.95, TONE.lavanda.deep, 0.65)}
    ${sparkle(160, 356, 0.6, TONE.melocoton.deep, 0.6)}
    ${softSprig(858, 476, 1.25, 8, TONE.salvia.shade)}
    ${hill(886, TONE.melocoton.base, 0.75)}
    ${dotsGrid(760, 720, 4, 3, 20, 3.4, TONE.rosa.deep, 0.5)}
    ${place({
      skin: "brown", female: true, lashes: true, earrings: "hoops", mouth: "smile", brow: 4.6, freckles: false,
      hair: { style: "long-wavy", color: "espresso" },
      outfit: { kind: "blouse", color: "salvia" },
    }, { x: 202, y: 92, scale: 1.42 })}
  `, "Retrato individual · mujer"),
});

/* ------------------- 02 · Retrato individual (mayor) ------------------- */
scenes.push({
  file: "pop-02-retrato-mayor",
  title: "Retrato individual",
  subtitle: "Hombre mayor · pelo y barba plateados, gafas redondas",
  w: 1000, h: 1000,
  svg: () => svg(`
    <rect width="1000" height="1000" fill="${BG.salvia}"/>
    ${glow("g2", 500, 420, 470, "#FFFFFF", 0.7)}
    <circle cx="500" cy="420" r="338" fill="${TONE.mantequilla.base}"/>
    <circle cx="500" cy="420" r="282" fill="${TONE.melocoton.light}" opacity=".95"/>
    <circle cx="846" cy="196" r="54" fill="${TONE.melocoton.base}"/>
    ${softSprig(128, 566, 1.3, -8, TONE.salvia.shade)}
    ${softSprig(880, 330, 1.0, 14, TONE.rosa.deep, true)}
    ${sparkle(864, 612, 0.8, TONE.crema.light, 0.9)}
    ${sparkle(148, 250, 0.55, TONE.salvia.deep, 0.55)}
    ${hill(892, TONE.menta.base, 0.85)}
    ${place({
      skin: "honey", senior: true, wrinkles: true, beard: "full", glasses: "round", mouth: "smile", brow: 6.4,
      hair: { style: "side-part", color: "silver" },
      outfit: { kind: "cardigan", color: "cielo", inner: "crema", knit: true },
    }, { x: 202, y: 88, scale: 1.42 })}
  `, "Retrato individual · hombre mayor"),
});

/* ---------------------------- 03 · Pareja ---------------------------- */
scenes.push({
  file: "pop-03-pareja",
  title: "Pareja",
  subtitle: "Dos retratos de medio cuerpo, hombro con hombro",
  w: 1000, h: 1000,
  svg: () => svg(`
    <rect width="1000" height="1000" fill="${BG.crema}"/>
    ${glow("g3", 500, 420, 480, "#FFFFFF", 0.7)}
    ${arch(258, 140, 484, 880, TONE.rosa.base)}
    <circle cx="520" cy="430" r="290" fill="${TONE.crema.light}" opacity=".85"/>
    <circle cx="152" cy="200" r="62" fill="${TONE.menta.base}"/>
    <circle cx="862" cy="208" r="48" fill="${TONE.mantequilla.base}"/>
    ${sparkle(874, 418, 0.85, TONE.rosa.deep, 0.7)}
    ${sparkle(128, 400, 0.55, TONE.lavanda.deep, 0.6)}
    ${softSprig(96, 552, 1.15, -8, TONE.menta.shade)}
    ${softSprig(896, 528, 1.05, 12, TONE.rosa.deep, true)}
    ${hill(890, TONE.salvia.base, 0.85)}
    ${place({
      skin: "light", female: true, lashes: true, earrings: "hoops", mouth: "smile", brow: 4.6,
      hair: { style: "long-wavy", color: "auburn" },
      outfit: { kind: "blouse", color: "lavanda" },
    }, { x: -12, bottom: 1000, scale: 1.16 })}
    ${place({
      skin: "deep", beard: "short", mouth: "smile", brow: 6.2,
      hair: { style: "curly-short", color: "espresso" },
      outfit: { kind: "shirt", color: "cielo" },
    }, { x: 438, bottom: 1000, scale: 1.16 })}
  `, "Pareja"),
});

/* --------------------------- 04 · Hermanos --------------------------- */
scenes.push({
  file: "pop-04-hermanos",
  title: "Hermanos",
  subtitle: "Hermano mayor y hermana pequeña",
  w: 1000, h: 1000,
  svg: () => svg(`
    <rect width="1000" height="1000" fill="${BG.cielo}"/>
    ${glow("g4", 500, 440, 480, "#FFFFFF", 0.75)}
    ${arch(196, 150, 608, 900, TONE.crema.light, 0.95)}
    <circle cx="500" cy="470" r="300" fill="${TONE.mantequilla.base}" opacity=".8"/>
    <circle cx="852" cy="206" r="58" fill="${TONE.rosa.base}"/>
    <circle cx="140" cy="268" r="38" fill="${TONE.lavanda.base}"/>
    ${sparkle(162, 420, 0.7, TONE.cielo.deep, 0.6)}
    ${sparkle(866, 404, 0.8, TONE.rosa.deep, 0.65)}
    ${softSprig(880, 560, 1.2, 10, TONE.salvia.shade)}
    ${softSprig(112, 566, 1.0, -10, TONE.menta.shade)}
    ${dotsGrid(96, 720, 4, 3, 20, 3.2, TONE.cielo.deep, 0.45)}
    ${hill(900, TONE.menta.base, 0.9)}
    ${place({
      skin: "tan", kid: false, mouth: "grin", brow: 5.4,
      hair: { style: "messy", color: "chestnut" },
      outfit: { kind: "crew", color: "mantequilla", knit: true },
    }, { x: 168, bottom: 1000, scale: 1.0 })}
    ${place({
      skin: "tan", kid: true, female: true, mouth: "grin", brow: 4.4, earrings: "studs",
      hair: { style: "pigtails", color: "espresso" },
      outfit: { kind: "dress", color: "rosa" },
    }, { x: 418, bottom: 1000, scale: 0.76 })}
  `, "Hermanos"),
});

/* ------------------------ 05 · Padres e hijos ------------------------ */
scenes.push({
  file: "pop-05-padres-hijos",
  title: "Padres e hijos",
  subtitle: "Madre, padre e hija",
  w: 1000, h: 1000,
  svg: () => svg(`
    <rect width="1000" height="1000" fill="${BG.menta}"/>
    ${glow("g5", 500, 420, 490, "#FFFFFF", 0.75)}
    ${arch(170, 150, 660, 900, TONE.crema.light, 0.95)}
    <circle cx="842" cy="206" r="78" fill="${TONE.mantequilla.base}"/>
    <circle cx="146" cy="256" r="42" fill="${TONE.rosa.base}"/>
    ${sparkle(158, 396, 0.72, TONE.salvia.deep, 0.55)}
    ${sparkle(852, 420, 0.8, TONE.melocoton.deep, 0.6)}
    ${softSprig(884, 566, 1.15, 10, TONE.melocoton.shade)}
    ${softSprig(108, 566, 1.0, -10, TONE.salvia.shade)}
    ${dotsGrid(806, 700, 4, 3, 20, 3.2, TONE.menta.deep, 0.45)}
    ${hill(896, TONE.salvia.base, 0.9)}
    ${place({
      skin: "light", female: true, lashes: true, earrings: "studs", mouth: "smile", brow: 4.4,
      hair: { style: "bun", color: "chestnut" },
      outfit: { kind: "blouse", color: "rosa" },
    }, { x: 22, bottom: 1000, scale: 0.98 })}
    ${place({
      skin: "brown", beard: "short", mouth: "smile", brow: 6.2,
      hair: { style: "side-part", color: "espresso" },
      outfit: { kind: "shirt", color: "lavanda" },
    }, { x: 542, bottom: 1000, scale: 0.98 })}
    ${place({
      skin: "honey", kid: true, female: true, mouth: "grin", brow: 4.2, earrings: "studs",
      hair: { style: "pigtails", color: "chestnut" },
      outfit: { kind: "crew", color: "mantequilla", knit: true },
    }, { x: 330, bottom: 1000, scale: 0.68 })}
  `, "Padres e hijos"),
});

/* ------- 06 · Familia multigeneracional (portada 4:5 · 1000×1250) ------- */
scenes.push({
  file: "pop-06-familia-multigeneracional",
  title: "Familia multigeneracional",
  subtitle: "Tres generaciones · siete personas · composición de portada 4:5",
  w: 1000, h: 1250,
  cover: true,
  svg: () => svg(`
    <rect width="1000" height="1250" fill="${BG.lavanda}"/>
    ${glow("g6", 500, 560, 560, "#FFFFFF", 0.7)}
    ${arch(118, 150, 764, 1100, TONE.crema.light, 0.95)}
    <circle cx="500" cy="610" r="392" fill="${TONE.mantequilla.base}" opacity=".72"/>
    <circle cx="500" cy="610" r="300" fill="${TONE.rosa.base}" opacity=".55"/>
    <circle cx="862" cy="236" r="56" fill="${TONE.melocoton.base}"/>
    <circle cx="138" cy="296" r="38" fill="${TONE.menta.base}"/>
    ${sparkle(146, 486, 0.72, TONE.lavanda.deep, 0.55)}
    ${sparkle(858, 520, 0.82, TONE.melocoton.deep, 0.6)}
    ${softSprig(70, 760, 1.35, -12, TONE.salvia.shade)}
    ${softSprig(930, 760, 1.35, 12, TONE.salvia.shade, true)}
    ${dotsGrid(790, 420, 4, 3, 20, 3.2, TONE.lavanda.deep, 0.4)}
    ${place({
      skin: "honey", senior: true, wrinkles: true, glasses: "round", beard: "moustache", mouth: "smile", brow: 6.2,
      hair: { style: "crop", color: "ash" },
      outfit: { kind: "cardigan", color: "cielo", inner: "crema", knit: true },
    }, { x: 156, bottom: 1052, scale: 0.84 })}
    ${place({
      skin: "porcelain", senior: true, female: true, wrinkles: true, earrings: "pearls", mouth: "smile", brow: 4.4,
      hair: { style: "bun", color: "ash" },
      outfit: { kind: "blouse", color: "rosa" },
    }, { x: 420, bottom: 1052, scale: 0.84 })}
    ${hill(1006, TONE.menta.base, 1, 1250)}
    ${hill(1078, TONE.salvia.base, 0.9, 1250)}
    ${place({
      skin: "light", female: true, lashes: true, earrings: "hoops", mouth: "smile", brow: 4.4,
      hair: { style: "long-wavy", color: "auburn" },
      outfit: { kind: "blouse", color: "lavanda" },
    }, { x: -22, bottom: 1250, scale: 0.98 })}
    ${place({
      skin: "deep", beard: "short", mouth: "smile", brow: 6.2,
      hair: { style: "curly-short", color: "espresso" },
      outfit: { kind: "shirt", color: "salvia" },
    }, { x: 548, bottom: 1250, scale: 0.98 })}
    ${place({
      skin: "tan", kid: true, female: true, mouth: "grin", brow: 4.2,
      hair: { style: "braids", color: "espresso" },
      outfit: { kind: "dress", color: "rosa" },
    }, { x: 246, bottom: 1250, scale: 0.66 })}
    ${place({
      skin: "light", kid: true, mouth: "grin", brow: 4.2,
      hair: { style: "curly-short", color: "chestnut" },
      outfit: { kind: "crew", color: "mantequilla", knit: true },
    }, { x: 406, bottom: 1250, scale: 0.62 })}
  `, "Familia multigeneracional", 1000, 1250),
});

for (const sc of scenes) {
  writeFileSync(join(outDir, `${sc.file}.svg`), sc.svg(), "utf8");
}

/* ---------------------------- hoja de contactos ---------------------------- */

const paletteRows = [
  ["Lavanda suave", PALETTE.lavanda],
  ["Rosa empolvado", PALETTE.rosa],
  ["Melocotón", PALETTE.melocoton],
  ["Menta", PALETTE.menta],
  ["Azul cielo", PALETTE.cielo],
  ["Amarillo mantequilla", PALETTE.mantequilla],
  ["Verde salvia", PALETTE.salvia],
  ["Crema", PALETTE.crema],
];

const sheet = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>RAÍCES · Muestra dirección artística pop pastel</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root { --cream:#FAF6EF; --ink:${INK}; --muted:#8B7E88; --lav:#DCD5F4; --rose:#F4DCE5; --peach:#F5DCCB; --mint:#D6E9DF; --sky:#D8E7F2; --butter:#F4EDC9; --sage:#CBDACD; }
  * { box-sizing: border-box; }
  body { margin:0; padding:46px 50px 58px; background:var(--cream); color:var(--ink); font-family: -apple-system, "Segoe UI", Roboto, sans-serif; }
  header { display:flex; align-items:flex-end; justify-content:space-between; gap:28px; margin-bottom:8px; }
  h1 { font-family: Georgia, "Times New Roman", serif; font-weight:500; font-size:34px; margin:0 0 8px; letter-spacing:-.01em; }
  .sub { color:var(--muted); font-size:14px; margin:0; max-width:760px; line-height:1.5; }
  .badge { display:inline-flex; align-items:center; gap:8px; padding:8px 14px; border:1px solid rgba(84,71,80,.18); border-radius:999px; font-size:12.5px; color:#6f6270; white-space:nowrap; background:#fff; }
  .palette { display:flex; gap:10px; flex-wrap:wrap; margin:22px 0 26px; }
  .sw { display:inline-flex; align-items:center; gap:7px; font-size:12px; color:#6f6270; background:#fff; border:1px solid rgba(84,71,80,.08); padding:5px 10px 5px 6px; border-radius:999px; }
  .dot { width:16px; height:16px; border-radius:999px; border:1px solid rgba(84,71,80,.12); display:inline-block; }
  .grid { display:grid; grid-template-columns:repeat(3, 1fr); gap:30px; }
  figure { margin:0; background:#fff; border-radius:30px; padding:16px; box-shadow:0 24px 44px -34px rgba(84,71,80,.4); border:1px solid rgba(84,71,80,.07); }
  .art { width:100%; aspect-ratio:1; border-radius:22px; overflow:hidden; display:block; background:#fff; }
  .art.cover { aspect-ratio:4/5; }
  .art img { width:100%; height:100%; object-fit:cover; display:block; }
  figcaption { padding:14px 4px 4px; }
  .title { font-family: Georgia, serif; font-size:19px; display:flex; align-items:center; gap:8px; }
  .pill { font-family:-apple-system,"Segoe UI",Roboto,sans-serif; font-size:10px; letter-spacing:.1em; text-transform:uppercase; color:#7a6d7b; background:var(--lav); padding:3px 8px; border-radius:999px; }
  .desc { color:var(--muted); font-size:12.5px; margin-top:3px; }
  .crops { display:flex; align-items:center; gap:12px; margin-top:12px; }
  .crops span.lbl { font-size:10.5px; letter-spacing:.14em; text-transform:uppercase; color:#a296a2; margin-right:2px; }
  .crop { border-radius:999px; overflow:hidden; flex:none; border:2px solid rgba(84,71,80,.09); background:#fff; }
  .crop img { width:100%; height:100%; object-fit:cover; display:block; }
  footer { margin-top:34px; font-size:12.5px; color:var(--muted); display:flex; gap:18px; flex-wrap:wrap; line-height:1.5; }
</style></head>
<body>
  <header>
    <div>
      <h1>RAÍCES · Nueva dirección artística</h1>
      <p class="sub">Ilustración editorial vectorial contemporánea, estética pop suave y colores pastel etéreos: cómic minimalista, rostros amables, formas orgánicas redondeadas, contrastes suaves y fondos geométricos + orgánicos. Muestra de validación de 6 piezas de una misma colección.</p>
    </div>
    <span class="badge">Muestra · 6 piezas</span>
  </header>
  <div class="palette">
    ${paletteRows.map(([n, c]) => `<span class="sw"><i class="dot" style="background:${c}"></i>${n} · ${c}</span>`).join("")}
  </div>
  <div class="grid">
    ${scenes.map((sc) => `<figure>
      <div class="art${sc.cover ? " cover" : ""}"><img src="${sc.file}.svg" alt="${sc.title}"></div>
      <figcaption>
        <div class="title">${sc.title}${sc.cover ? `<span class="pill">Portada</span>` : ""}</div>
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
    <span>Tinta suavizada ${INK} · paleta pastel de baja saturación · sin fluorescentes ni primarios chillones</span>
    <span>Ilustración vectorial original · sin fotos, stock ni 3D</span>
  </footer>
</body></html>`;
writeFileSync(join(outDir, "hoja-de-contactos.html"), sheet, "utf8");

console.log(`Muestra pop generada: ${scenes.length} ilustraciones en public/ilustraciones/muestra-pop`);