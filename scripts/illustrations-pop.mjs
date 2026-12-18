/**
 * Kit de ilustración RAÍCES · dirección "pop suave / pastel etéreo" (v2).
 *
 * Evolución cromática de la colección editorial: misma ilustración vectorial
 * de cómic minimalista, pero con paleta pastel de baja saturación, contrastes
 * suaves, formas orgánicas redondeadas y fondos geométricos + orgánicos.
 *
 * Figura local: 420 x 700 (cabeza centrada en x=210, ojos en y=178).
 * Se coloca y escala desde las escenas con place().
 */

/* ------------------------------- PALETA -------------------------------- */

export const INK = "#544750"; // tinta ciruela cálida, contraste suave

export const PALETTE = {
  lavanda: "#DCD5F4",
  rosa: "#F4DCE5",
  melocoton: "#F5DCCB",
  menta: "#D6E9DF",
  cielo: "#D8E7F2",
  mantequilla: "#F4EDC9",
  salvia: "#CBDACD",
  crema: "#F6F1E8",
};

export const TONE = {
  lavanda: { base: "#DCD5F4", shade: "#C2B8E6", light: "#EFEBFB", deep: "#A99DD4" },
  rosa: { base: "#F4DCE5", shade: "#E0C0CE", light: "#FCF1F5", deep: "#D2A4B8" },
  melocoton: { base: "#F5DCCB", shade: "#E5C3AC", light: "#FDF2E9", deep: "#D9AD92" },
  menta: { base: "#D6E9DF", shade: "#B6D6C6", light: "#EDF7F1", deep: "#9BC5B3" },
  cielo: { base: "#D8E7F2", shade: "#B6CEE0", light: "#EEF6FB", deep: "#9CBCD6" },
  mantequilla: { base: "#F4EDC9", shade: "#E3D8A4", light: "#FBF8E4", deep: "#D4C583" },
  salvia: { base: "#CBDACD", shade: "#AEC3B1", light: "#E6EFE7", deep: "#95AF9A" },
  crema: { base: "#F6F1E8", shade: "#E4DACA", light: "#FDFBF7", deep: "#D3C6B3" },
};

export const SKIN = {
  porcelain: { base: "#F9E5D6", shade: "#EDCDB8", blush: "#EBA99A", lip: "#C97F74" },
  light: { base: "#F3D5BC", shade: "#E4BE9F", blush: "#E99D88", lip: "#C17267" },
  honey: { base: "#E9C7A4", shade: "#D6AE87", blush: "#DE927A", lip: "#B26158" },
  tan: { base: "#D7AB83", shade: "#C08F66", blush: "#CC7F62", lip: "#9F534B" },
  brown: { base: "#B3825F", shade: "#996A49", blush: "#A9614A", lip: "#844239" },
  deep: { base: "#8C6347", shade: "#75503A", blush: "#8A4E3C", lip: "#6A322B" },
};

export const HAIR = {
  espresso: { base: "#4B3A39", light: "#6E5652" },
  chestnut: { base: "#7B5647", light: "#9C7460" },
  auburn: { base: "#B06E55", light: "#CE9073" },
  copper: { base: "#C98D62", light: "#E0AA84" },
  sand: { base: "#D8BC9C", light: "#EAD5BB" },
  ash: { base: "#A79EAA", light: "#C7C0CC" },
  silver: { base: "#DEDAE4", light: "#F2F0F7" },
};

const outfit = (k) => ({ base: TONE[k].base, dark: TONE[k].shade, light: TONE[k].light, deep: TONE[k].deep });

export const OUTFIT = {
  lavanda: outfit("lavanda"),
  rosa: outfit("rosa"),
  melocoton: outfit("melocoton"),
  menta: outfit("menta"),
  cielo: outfit("cielo"),
  mantequilla: outfit("mantequilla"),
  salvia: outfit("salvia"),
  crema: outfit("crema"),
};

export const BG = {
  lavanda: "#E9E4F8",
  rosa: "#FAECF1",
  melocoton: "#FBEDE2",
  menta: "#E6F3EC",
  cielo: "#E8F2F9",
  mantequilla: "#FAF5DE",
  salvia: "#E4EEE5",
  crema: "#FAF6EF",
};

const stroke = (w = 4.2) => `stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

/* ------------------------------ FONDOS -------------------------------- */

/** Resplandor radial suave (crema -> transparente) para dar ligereza etérea. */
export const glow = (id, cx, cy, r, color = "#FFFFFF", alpha = 0.65) => `
  <defs>
    <radialGradient id="${id}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${color}" stop-opacity="${alpha}"/>
      <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})"/>`;

export const arch = (x, y, w, h, fill, opacity = 1) =>
  `<path d="M ${x} ${y + h} L ${x} ${y + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} L ${x + w} ${y + h} Z" fill="${fill}" opacity="${opacity}"/>`;

export const hill = (y, fill, opacity = 1, h = 1000, w = 1000) =>
  `<path d="M 0 ${y} C ${w * 0.2} ${y - 46} ${w * 0.38} ${y + 44} ${w * 0.58} ${y + 6} C ${w * 0.76} ${y - 30} ${w * 0.9} ${y + 24} ${w} ${y - 8} L ${w} ${h} L 0 ${h} Z" fill="${fill}" opacity="${opacity}"/>`;

export const sparkle = (x, y, s, fill, opacity = 0.9) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M 0 -18 C 3 -6 6 -3 18 0 C 6 3 3 6 0 18 C -3 6 -6 3 -18 0 C -6 -3 -3 -6 0 -18 Z" fill="${fill}" opacity="${opacity}"/>`;

export const sprig = (x, y, s, rot, fill, flip = false, ink = INK) => `
  <g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})">
    <path d="M 0 170 C 10 118 10 66 0 0" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round" opacity=".85"/>
    <g fill="${fill}" stroke="${ink}" stroke-width="3.4" stroke-linejoin="round" opacity=".95">
      <path d="M 3 134 C 28 130 46 112 50 88 C 28 92 10 108 3 134 Z"/>
      <path d="M 4 100 C -18 94 -34 78 -38 56 C -18 60 -2 76 4 100 Z"/>
      <path d="M 5 66 C 28 62 44 46 48 24 C 27 28 11 42 5 66 Z"/>
      <path d="M 2 36 C -16 32 -30 18 -34 -2 C -16 2 -2 14 2 36 Z"/>
      <path d="M 0 4 C 14 2 28 -8 36 -24 C 20 -22 6 -14 0 4 Z"/>
    </g>
  </g>`;

/** Ramita de hojas redondeadas, sin contorno (orgánica y suave). */
export const softSprig = (x, y, s, rot, fill, flip = false, strokeColor = INK) => `
  <g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})">
    <path d="M 0 160 C 8 110 8 58 0 0" fill="none" stroke="${strokeColor}" stroke-width="3.6" stroke-linecap="round" opacity=".55"/>
    <g fill="${fill}" opacity=".92">
      <ellipse cx="24" cy="118" rx="22" ry="11" transform="rotate(-28 24 118)"/>
      <ellipse cx="-24" cy="92" rx="22" ry="11" transform="rotate(32 -24 92)"/>
      <ellipse cx="24" cy="64" rx="20" ry="10" transform="rotate(-30 24 64)"/>
      <ellipse cx="-22" cy="38" rx="20" ry="10" transform="rotate(34 -22 38)"/>
      <ellipse cx="12" cy="10" rx="18" ry="9" transform="rotate(-40 12 10)"/>
    </g>
  </g>`;

export const dotsGrid = (x, y, cols, rows, gap, r, fill, opacity = 0.7) => {
  let out = `<g fill="${fill}" opacity="${opacity}">`;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
    out += `<circle cx="${x + i * gap}" cy="${y + j * gap}" r="${r}"/>`;
  return out + "</g>";
};

/* -------------------------------- PELO -------------------------------- */

function hairBack(style, c) {
  const common = `fill="${c.base}" ${stroke(4.2)}`;
  const l = c.light;
  switch (style) {
    case "long-wavy":
      // Dos mechones ondulados que caen hacia fuera; el centro queda libre para cuello y escote.
      return `
        <path d="M 118 186 C 100 106 148 42 210 42 C 272 42 320 106 302 186
                 C 326 228 320 296 342 346 C 358 382 352 424 322 436
                 C 302 444 280 438 276 418 C 270 388 278 352 260 318
                 C 252 302 246 292 238 286 L 182 286
                 C 174 292 168 302 160 318 C 142 352 150 388 144 418
                 C 140 438 118 444 98 436 C 68 424 62 382 78 346 C 100 296 94 228 118 186 Z" ${common}/>
        <path d="M 182 300 C 176 330 170 356 162 386" fill="none" stroke="${INK}" stroke-width="3" opacity=".3"/>
        <path d="M 238 300 C 244 330 250 356 258 386" fill="none" stroke="${INK}" stroke-width="3" opacity=".3"/>
        <path d="M 114 300 C 96 332 88 366 90 396 C 92 414 102 424 116 422" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".8"/>
        <path d="M 306 300 C 324 332 332 366 330 396 C 328 414 318 424 304 422" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".8"/>`;
    case "long-straight":
      return `
        <path d="M 120 186 C 104 106 150 42 210 42 C 270 42 316 106 300 186
                 L 318 360 C 324 392 310 418 288 410 C 276 426 258 424 252 404
                 C 246 374 250 334 238 300 L 238 286 L 182 286 L 182 300
                 C 170 334 174 374 168 404 C 162 424 144 426 132 410
                 C 110 418 96 392 102 360 Z" ${common}/>
        <path d="M 238 300 C 244 336 244 370 248 398" fill="none" stroke="${INK}" stroke-width="3" opacity=".3"/>
        <path d="M 182 300 C 176 336 176 370 172 398" fill="none" stroke="${INK}" stroke-width="3" opacity=".3"/>
        <path d="M 128 296 C 118 336 114 368 116 394" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".75"/>
        <path d="M 292 296 C 302 336 306 368 304 394" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".75"/>`;
    case "curls":
      return `
        <g ${common}>
          <circle cx="210" cy="126" r="66"/>
          <circle cx="146" cy="160" r="50"/>
          <circle cx="274" cy="160" r="50"/>
          <circle cx="122" cy="222" r="42"/>
          <circle cx="298" cy="222" r="42"/>
          <circle cx="134" cy="288" r="40"/>
          <circle cx="286" cy="288" r="40"/>
          <circle cx="160" cy="340" r="34"/>
          <circle cx="260" cy="340" r="34"/>
        </g>
        <g fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".75">
          <path d="M 172 112 C 188 100 208 96 224 102"/>
          <path d="M 122 178 C 132 166 144 160 156 160"/>
          <path d="M 276 144 C 290 148 300 158 306 170"/>
        </g>`;
    case "bob":
      return `
        <path d="M 106 192 C 102 104 150 42 210 42 C 270 42 318 104 314 192
                 L 322 280 C 324 312 296 330 270 320 L 150 320 C 124 330 96 312 98 280 Z" ${common}/>
        <path d="M 142 294 C 142 308 146 316 152 322" fill="none" stroke="${INK}" stroke-width="3" opacity=".35"/>
        <path d="M 278 294 C 278 308 274 316 268 322" fill="none" stroke="${INK}" stroke-width="3" opacity=".35"/>
        <path d="M 132 210 C 126 250 126 286 134 312" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".72"/>
        <path d="M 288 210 C 294 250 294 286 286 312" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".72"/>`;
    case "bun":
      return `
        <circle cx="210" cy="40" r="42" ${common}/>
        <path d="M 186 52 C 196 38 220 36 234 48" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".75"/>
        <path d="M 124 194 C 128 116 164 46 210 46 C 256 46 292 116 296 194
                 L 290 250 C 266 238 240 234 210 234 C 180 234 154 238 130 250 Z" ${common}/>
        <path d="M 140 160 C 156 108 186 82 220 80" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".7"/>`;
    case "ponytail":
      return `
        <path d="M 290 116 C 346 100 390 144 388 208 C 386 268 372 326 352 374
                 C 342 396 314 392 312 368 C 328 324 344 268 340 212 C 338 176 320 148 284 142 Z" ${common}/>
        <path d="M 324 222 C 340 272 332 324 312 362" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".72"/>
        <path d="M 122 194 C 118 114 160 46 210 46 C 260 46 296 114 294 190
                 L 288 244 C 264 232 240 228 210 228 C 180 228 156 232 132 244 Z" ${common}/>
        <ellipse cx="300" cy="160" rx="17" ry="11" fill="${c.base}" ${stroke(3.6)} transform="rotate(28 300 160)"/>`;
    case "pigtails":
      return `
        <g ${common}>
          <path d="M 122 160 C 92 164 74 200 80 246 C 84 276 102 304 118 310 C 132 314 144 300 138 284 C 122 266 114 228 128 196 Z"/>
          <path d="M 298 160 C 328 164 346 200 340 246 C 336 276 318 304 302 310 C 288 314 276 300 282 284 C 298 266 306 228 292 196 Z"/>
        </g>
        <ellipse cx="120" cy="172" rx="13" ry="9" fill="${TONE.rosa.deep}" ${stroke(3.2)} transform="rotate(-30 120 172)"/>
        <ellipse cx="300" cy="172" rx="13" ry="9" fill="${TONE.rosa.deep}" ${stroke(3.2)} transform="rotate(30 300 172)"/>`;
    case "braids":
      return `
        <g ${common}>
          <ellipse cx="112" cy="228" rx="26" ry="22"/><ellipse cx="106" cy="268" rx="24" ry="21"/>
          <ellipse cx="114" cy="306" rx="22" ry="19"/><ellipse cx="124" cy="340" rx="19" ry="17"/>
          <ellipse cx="308" cy="228" rx="26" ry="22"/><ellipse cx="314" cy="268" rx="24" ry="21"/>
          <ellipse cx="306" cy="306" rx="22" ry="19"/><ellipse cx="296" cy="340" rx="19" ry="17"/>
        </g>
        <g fill="none" stroke="${INK}" stroke-width="2.8" opacity=".35">
          <path d="M 100 224 Q 110 236 124 232"/><path d="M 94 264 Q 106 276 120 270"/><path d="M 104 302 Q 114 312 126 306"/>
          <path d="M 320 224 Q 310 236 296 232"/><path d="M 326 264 Q 314 276 300 270"/><path d="M 316 302 Q 306 312 294 306"/>
        </g>
        <ellipse cx="128" cy="360" rx="13" ry="8" fill="${TONE.lavanda.deep}" ${stroke(3.2)}/>
        <ellipse cx="292" cy="360" rx="13" ry="8" fill="${TONE.lavanda.deep}" ${stroke(3.2)}/>`;
    case "bald-sides":
      return `
        <g ${common}>
          <path d="M 130 160 C 108 194 106 248 124 290 C 142 270 146 218 152 182 Z"/>
          <path d="M 290 160 C 312 194 314 248 296 290 C 278 270 274 218 268 182 Z"/>
        </g>`;
    case "curly-short":
      return `
        <g ${common}>
          <circle cx="210" cy="94" r="62"/><circle cx="150" cy="118" r="44"/><circle cx="270" cy="118" r="44"/>
          <circle cx="122" cy="166" r="34"/><circle cx="298" cy="166" r="34"/>
          <circle cx="132" cy="212" r="24"/><circle cx="288" cy="212" r="24"/>
        </g>
        <g fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".7">
          <path d="M 176 88 C 192 74 214 70 232 76"/><path d="M 124 160 C 134 148 146 142 158 140"/>
        </g>`;
    default:
      return "";
  }
}

function hairFront(style, c) {
  const b = c.base;
  const l = c.light;
  const st = `fill="${b}" ${stroke(4.2)}`;
  switch (style) {
    case "long-wavy":
      return `
        <path d="M 128 178 C 124 104 162 48 210 48 C 260 48 298 104 294 178
                 C 284 136 262 110 234 106 C 204 116 174 128 154 150 C 146 160 134 174 128 178 Z" ${st}/>
        <path d="M 146 160 C 158 126 180 104 208 94" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".78"/>
        <path d="M 290 176 C 284 150 270 130 252 116" fill="none" stroke="${INK}" stroke-width="3" opacity=".3"/>`;
    case "long-straight":
      return `
        <path d="M 128 178 C 124 104 164 48 210 48 C 258 48 298 104 294 178
                 C 284 138 262 112 236 106 C 208 102 176 120 158 146 C 148 160 134 174 128 178 Z" ${st}/>
        <path d="M 154 140 C 170 114 192 98 216 92" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".78"/>`;
    case "curls":
      return `
        <g ${st}>
          <circle cx="210" cy="112" r="40"/><circle cx="168" cy="126" r="28"/><circle cx="252" cy="126" r="28"/>
        </g>
        <path d="M 180 102 C 194 92 210 88 224 92" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".75"/>`;
    case "bob":
      return `
        <path d="M 130 176 C 130 104 166 54 210 54 C 254 54 290 104 290 176
                 C 274 136 246 112 210 116 C 174 120 148 140 130 176 Z" ${st}/>
        <path d="M 154 138 C 172 116 194 102 220 98" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".78"/>`;
    case "bun":
      return `
        <path d="M 126 184 C 122 106 162 52 210 52 C 258 52 298 106 294 184
                 C 286 146 266 120 238 114 C 218 128 198 128 182 114 C 154 124 134 148 126 184 Z" ${st}/>
        <path d="M 170 130 C 186 110 206 98 226 96" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".78"/>
        <path d="M 184 142 C 200 136 222 136 238 142" fill="none" stroke="${INK}" stroke-width="3" opacity=".35"/>`;
    case "ponytail":
      return `
        <path d="M 126 182 C 120 106 162 50 210 50 C 260 50 296 106 294 184
                 C 286 144 264 118 230 112 C 198 106 164 128 144 160 C 138 170 132 178 126 182 Z" ${st}/>
        <path d="M 250 98 C 272 110 288 134 292 160" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".78"/>`;
    case "pigtails":
    case "braids":
      return `
        <path d="M 130 182 C 130 106 168 52 210 52 C 252 52 290 106 290 182
                 C 276 140 246 116 210 120 C 174 124 146 142 130 182 Z" ${st}/>
        <path d="M 210 52 L 210 116" fill="none" stroke="${INK}" stroke-width="3" opacity=".35"/>
        <path d="M 162 104 C 178 88 194 78 210 76" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".75"/>
        <path d="M 258 104 C 242 88 226 78 210 76" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".75"/>`;
    case "bald-sides":
      return "";
    case "curly-short":
      return `
        <g ${st}>
          <circle cx="210" cy="84" r="38"/><circle cx="166" cy="104" r="30"/><circle cx="254" cy="104" r="30"/>
        </g>
        <path d="M 186 78 C 200 68 216 66 230 72" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".75"/>`;
    case "side-part":
      return `
        <path d="M 128 170 C 116 104 162 48 218 48 C 270 48 302 92 298 154
                 C 290 124 266 106 236 102 C 206 122 170 132 148 152 C 140 162 132 168 128 170 Z" ${st}/>
        <path d="M 156 130 C 178 104 206 90 236 86" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".78"/>
        <path d="M 236 86 C 254 90 270 102 282 118" fill="none" stroke="${INK}" stroke-width="3" opacity=".32"/>
        <path d="M 130 168 C 128 180 128 190 132 198 C 134 188 136 178 140 168 Z" fill="${b}" ${stroke(4)}/>`;
    case "messy":
      return `
        <path d="M 126 176 C 110 116 148 50 208 46 C 220 32 246 30 260 44 C 278 38 300 50 306 70
                 C 316 92 312 116 300 134 C 292 116 276 104 258 100 C 244 116 224 124 206 122
                 C 182 128 154 142 136 160 C 130 168 128 172 126 176 Z" ${st}/>
        <path d="M 176 94 C 194 72 220 58 246 58" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".78"/>`;
    case "pulled-back":
      return `
        <path d="M 128 170 C 122 104 162 48 210 48 C 258 48 300 104 294 170
                 C 284 134 258 112 226 106 C 196 102 166 120 148 144 C 140 154 132 164 128 170 Z" ${st}/>
        <path d="M 162 126 C 180 106 202 94 226 90" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".78"/>`;
    default: // "crop"
      return `
        <path d="M 128 170 C 124 102 162 48 210 48 C 260 48 300 102 294 170
                 C 286 134 260 108 226 102 C 194 98 164 120 146 148 C 138 158 132 166 128 170 Z" ${st}/>
        <path d="M 158 124 C 178 102 202 90 226 88" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".78"/>
        <path d="M 140 152 C 154 126 176 108 200 96" fill="none" stroke="${INK}" stroke-width="3" opacity=".3"/>
        <path d="M 246 96 C 266 106 282 122 291 140" fill="none" stroke="${INK}" stroke-width="3" opacity=".3"/>`;
  }
}

/* ---------------------------- ROSTRO Y EXTRAS -------------------------- */

function face(spec) {
  const sk = SKIN[spec.skin] ?? SKIN.light;
  const hc = HAIR[spec.hair.color] ?? HAIR.chestnut;
  const kid = !!spec.kid;
  const senior = !!spec.senior;

  const ears = `
    <ellipse cx="128" cy="186" rx="14" ry="20" fill="${sk.base}" ${stroke(4)}/>
    <ellipse cx="292" cy="186" rx="14" ry="20" fill="${sk.base}" ${stroke(4)}/>
    <path d="M 126 179 C 120 185 120 193 125 198" fill="none" stroke="${INK}" stroke-width="2.6" opacity=".45"/>
    <path d="M 294 179 C 300 185 300 193 295 198" fill="none" stroke="${INK}" stroke-width="2.6" opacity=".45"/>`;

  const head = `
    <path d="M 210 82 C 258 82 292 116 294 164 C 296 192 290 218 278 238
             C 262 260 238 272 210 272 C 182 272 158 260 142 238 C 130 218 124 192 126 164
             C 128 116 162 82 210 82 Z" fill="${sk.base}" ${stroke(4.2)}/>
    <path d="M 144 232 C 160 254 182 266 210 266 C 238 266 260 254 276 232 C 264 246 240 256 210 256 C 180 256 156 246 144 232 Z" fill="${sk.shade}" opacity=".45"/>`;

  const blush = `
    <ellipse cx="152" cy="212" rx="17" ry="9.5" fill="${sk.blush}" opacity="${kid ? 0.5 : 0.38}"/>
    <ellipse cx="268" cy="212" rx="17" ry="9.5" fill="${sk.blush}" opacity="${kid ? 0.5 : 0.38}"/>`;

  const freckles = spec.freckles
    ? `<g fill="${sk.shade}" opacity=".8">
        ${[[186, 198, 2.6], [196, 206, 2.2], [176, 208, 2.2], [226, 198, 2.6], [236, 206, 2.2], [246, 208, 2.2], [210, 194, 2]]
          .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}
      </g>`
    : "";

  const eye = (cx, flip) => `
    <ellipse cx="${cx}" cy="178" rx="9.4" ry="12" fill="#463940"/>
    <circle cx="${cx - (flip ? -3 : 3)}" cy="173.6" r="2.8" fill="#FFFFFF"/>
    <circle cx="${cx + (flip ? -3 : 3)}" cy="183" r="1.5" fill="#FFFFFF" opacity=".65"/>
    <path d="M ${cx - 15} 167 C ${cx - 7} 157, ${cx + 7} 157, ${cx + 15} 167" fill="none" stroke="${INK}" stroke-width="4.2"/>
    ${spec.lashes ? `<path d="M ${cx + (flip ? -14 : 14)} 169 l ${flip ? -5 : 5} -5" fill="none" stroke="${INK}" stroke-width="3"/>` : ""}
    ${kid ? `<circle cx="${cx}" cy="178" r="13.4" fill="none" stroke="${INK}" stroke-width="2.6" opacity=".28"/>` : ""}`;

  const browW = spec.brow ?? (spec.female ? 4.6 : 6);
  const browEl = `
    <path d="M 154 146 C 166 136 184 136 197 145" fill="none" stroke="${hc.base}" stroke-width="${browW}" stroke-linecap="round"/>
    <path d="M 266 146 C 254 136 236 136 223 145" fill="none" stroke="${hc.base}" stroke-width="${browW}" stroke-linecap="round"/>`;

  const nose = `
    <path d="M 210 184 C 207 194 204 199 208 203 C 212 206 218 205 222 201" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 204 204 C 207 207 212 207 216 205" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>`;

  const wrinkles = senior
    ? `<g fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" opacity=".42">
        <path d="M 190 116 C 202 112 220 112 232 116"/>
        <path d="M 196 102 C 206 99 218 99 228 102"/>
        <path d="M 146 190 C 140 196 140 204 145 209"/>
        <path d="M 274 190 C 280 196 280 204 275 209"/>
        <path d="M 168 206 C 172 211 172 216 169 220"/>
        <path d="M 252 206 C 248 211 248 216 251 220"/>
      </g>`
    : "";

  const mouth =
    spec.mouth === "grin"
      ? `<g>
          <path d="M 186 222 Q 210 230 234 222 Q 226 247 210 247 Q 194 247 186 222 Z" fill="#75525A" ${stroke(3.8)}/>
          <path d="M 192 226 Q 210 233 228 226 Q 221 237 210 237 Q 199 237 192 226 Z" fill="#FFFBF8"/>
          <path d="M 200 242 Q 210 248 220 242" fill="none" stroke="#E3A9A0" stroke-width="3.6" stroke-linecap="round" opacity=".75"/>
        </g>`
      : `<g>
          <path d="M 193 226 Q 210 235 227 226" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
          <path d="M 201 234 Q 210 240 219 234" fill="none" stroke="${sk.lip}" stroke-width="4" stroke-linecap="round" opacity=".7"/>
        </g>`;

  const moust = `<path d="M 178 202 C 189 190 202 194 210 200 C 218 194 231 190 242 202 C 234 212 219 215 210 210 C 201 215 186 212 178 202 Z" fill="${hc.base}" ${stroke(3.6)}/>`;

  let beardBase = "";
  let moustache = "";
  if (spec.beard === "moustache") {
    moustache = moust;
  } else if (spec.beard) {
    const full = spec.beard === "full";
    const bottom = full ? 294 : 290;
    const side = full ? 196 : 204;
    // Barba en media luna: cubre mandíbula y mentón y deja libre la zona de la boca.
    const outer = `<path d="M 130 ${side} C 128 ${side + 58} 162 ${bottom} 210 ${bottom} C 258 ${bottom} 292 ${side + 58} 290 ${side}
      C 282 ${side + 20} 272 ${side + 36} 258 ${side + 46} C 242 ${side + 56} 226 ${side + 60} 210 ${side + 60}
      C 194 ${side + 60} 178 ${side + 56} 162 ${side + 46} C 148 ${side + 36} 138 ${side + 20} 130 ${side} Z" fill="${hc.base}" ${stroke(4.2)}/>`;
    const texture = `<g fill="none" stroke="${hc.light}" stroke-width="4" stroke-linecap="round" opacity=".8">
      <path d="M 170 ${side + 54} C 176 ${side + 68} 186 ${side + 78} 198 ${side + 84}"/>
      <path d="M 250 ${side + 54} C 244 ${side + 68} 234 ${side + 78} 222 ${side + 84}"/>
    </g>`;
    const inner = "";
    beardBase = `<g>${outer}${texture}${inner}</g>`;
    moustache = moust;
  }

  const earrings =
    spec.earrings === "hoops"
      ? `<g fill="none" stroke="${TONE.mantequilla.deep}" stroke-width="4"><circle cx="127" cy="208" r="11"/><circle cx="293" cy="208" r="11"/></g>`
      : spec.earrings === "pearls"
        ? `<g><circle cx="127" cy="205" r="6" fill="${TONE.crema.light}" ${stroke(2.8)}/><circle cx="293" cy="205" r="6" fill="${TONE.crema.light}" ${stroke(2.8)}/></g>`
        : spec.earrings === "studs"
          ? `<g><circle cx="127" cy="202" r="4.6" fill="${TONE.mantequilla.deep}" ${stroke(2.6)}/><circle cx="293" cy="202" r="4.6" fill="${TONE.mantequilla.deep}" ${stroke(2.6)}/></g>`
          : "";

  const glasses =
    spec.glasses === "round"
      ? `<g fill="rgba(255,255,255,0.22)" ${stroke(3.8)}>
          <circle cx="172" cy="178" r="29"/><circle cx="248" cy="178" r="29"/>
          <path d="M 201 176 Q 210 170 219 176" fill="none"/>
          <path d="M 143 174 L 128 170" fill="none"/><path d="M 277 174 L 292 170" fill="none"/>
        </g>`
      : spec.glasses === "rect"
        ? `<g fill="rgba(255,255,255,0.22)" ${stroke(3.8)}>
            <rect x="142" y="154" width="62" height="46" rx="13"/><rect x="216" y="154" width="62" height="46" rx="13"/>
            <path d="M 204 172 Q 210 167 216 172" fill="none"/>
            <path d="M 142 170 L 128 168" fill="none"/><path d="M 278 170 L 292 168" fill="none"/>
          </g>`
        : "";

  return { ears, head, blush, freckles, eyes: eye(172, false) + eye(248, true), browEl, nose, wrinkles, mouth, beardBase, moustache, earrings, glasses };
}

/* --------------------------------- ROPA -------------------------------- */

function clothing(spec) {
  const o = OUTFIT[spec.outfit.color] ?? OUTFIT.crema;
  const kind = spec.outfit.kind ?? "crew";
  const kid = !!spec.kid;
  const inner = OUTFIT[spec.outfit.inner ?? "crema"] ?? OUTFIT.crema;
  const sk = SKIN[spec.skin] ?? SKIN.light;
  const topY = kid ? 392 : 348;
  const torso = kid
    ? `M 74 700 C 74 614 96 546 134 506 C 158 482 172 420 180 392 L 240 392 C 248 420 262 482 286 506 C 324 546 346 614 346 700 Z`
    : `M 34 700 C 34 590 60 500 116 452 C 146 426 164 386 176 356 L 244 356 C 256 386 274 426 304 452 C 360 500 386 590 386 700 Z`;

  const d = kid ? 40 : 56;
  const scoops = {
    crew: `M 172 ${topY} C 176 ${topY + d - 12} 192 ${topY + d} 210 ${topY + d} C 228 ${topY + d} 244 ${topY + d - 12} 248 ${topY}`,
    vneck: `M 168 ${topY} L 210 ${topY + d + 10} L 252 ${topY}`,
    shirt: `M 176 ${topY} C 180 ${topY + d - 24} 192 ${topY + d - 12} 210 ${topY + d - 12} C 228 ${topY + d - 12} 240 ${topY + d - 24} 244 ${topY}`,
    cardigan: `M 172 ${topY} C 176 ${topY + d - 20} 190 ${topY + d - 6} 210 ${topY + d - 6} C 230 ${topY + d - 6} 244 ${topY + d - 20} 248 ${topY}`,
    blouse: `M 166 ${topY} C 170 ${topY + d - 10} 188 ${topY + d + 4} 210 ${topY + d + 4} C 232 ${topY + d + 4} 250 ${topY + d - 10} 254 ${topY}`,
    hoodie: `M 164 ${topY} C 168 ${topY + d - 8} 188 ${topY + d + 6} 210 ${topY + d + 6} C 232 ${topY + d + 6} 252 ${topY + d - 8} 256 ${topY}`,
    turtleneck: ``,
    dress: `M 168 ${topY} C 172 ${topY + d - 8} 190 ${topY + d + 2} 210 ${topY + d + 2} C 230 ${topY + d + 2} 248 ${topY + d - 8} 252 ${topY}`,
  };
  const scoop = scoops[kind] ?? scoops.crew;

  const sideLines = `
    <path d="M 116 480 C 104 548 100 620 100 690" fill="none" stroke="${INK}" stroke-width="3" opacity=".22"/>
    <path d="M 304 480 C 316 548 320 620 320 690" fill="none" stroke="${INK}" stroke-width="3" opacity=".22"/>`;

  if (kind === "turtleneck") {
    return `
      <g>
        <rect x="178" y="250" width="64" height="140" rx="12" fill="${o.base}" ${stroke(4.2)}/>
        <path d="M 180 300 C 196 310 224 310 240 300" fill="none" stroke="${o.dark}" stroke-width="4" opacity=".65"/>
        <path d="${torso}" fill="${o.base}" ${stroke(4.2)}/>
        ${sideLines}
      </g>`;
  }

  let extra = "";
  if (kind === "shirt") {
    extra = `
      <path d="M 176 ${topY} L 210 ${topY + 40} L 190 ${topY + 58} L 166 ${topY + 18} Z" fill="${o.light}" ${stroke(3.8)}/>
      <path d="M 244 ${topY} L 210 ${topY + 40} L 230 ${topY + 58} L 254 ${topY + 18} Z" fill="${o.light}" ${stroke(3.8)}/>
      <path d="M 210 ${topY + 40} L 210 700" fill="none" stroke="${INK}" stroke-width="3" opacity=".3"/>
      <circle cx="210" cy="${topY + 84}" r="4" fill="${o.deep}" ${stroke(2.6)}/>
      <circle cx="210" cy="${topY + 130}" r="4" fill="${o.deep}" ${stroke(2.6)}/>
      <circle cx="210" cy="${topY + 176}" r="4" fill="${o.deep}" ${stroke(2.6)}/>`;
  } else if (kind === "blouse") {
    extra = `
      <g fill="${o.deep}" stroke="none" opacity=".45">
        <circle cx="146" cy="${topY + 150}" r="4.4"/><circle cx="170" cy="${topY + 196}" r="4.4"/><circle cx="144" cy="${topY + 242}" r="4.4"/>
        <circle cx="274" cy="${topY + 150}" r="4.4"/><circle cx="250" cy="${topY + 196}" r="4.4"/><circle cx="276" cy="${topY + 242}" r="4.4"/>
        <circle cx="168" cy="${topY + 286}" r="4.4"/><circle cx="252" cy="${topY + 286}" r="4.4"/>
      </g>`;
  } else if (kind === "cardigan") {
    extra = `
      <path d="M 180 ${topY} C 188 ${topY + 46} 200 ${topY + 76} 210 ${topY + 96}" fill="none" stroke="${o.dark}" stroke-width="5" stroke-linecap="round" opacity=".85"/>
      <path d="M 240 ${topY} C 232 ${topY + 46} 220 ${topY + 76} 210 ${topY + 96}" fill="none" stroke="${o.dark}" stroke-width="5" stroke-linecap="round" opacity=".85"/>
      <circle cx="210" cy="${topY + 128}" r="5" fill="${o.deep}" ${stroke(2.6)}/>
      <circle cx="210" cy="${topY + 182}" r="5" fill="${o.deep}" ${stroke(2.6)}/>`;
  } else if (kind === "hoodie") {
    extra = `
      <path d="M 158 ${topY - 12} C 166 ${topY - 44} 188 ${topY - 56} 210 ${topY - 44} C 232 ${topY - 56} 254 ${topY - 44} 262 ${topY - 12}
               C 252 ${topY + 16} 232 ${topY + 28} 210 ${topY + 30} C 188 ${topY + 28} 168 ${topY + 16} 158 ${topY - 12} Z" fill="${o.dark}" ${stroke(4.2)}/>
      <path d="M 196 ${topY + 58} C 194 ${topY + 94} 190 ${topY + 118} 186 ${topY + 136}" fill="none" stroke="${o.light}" stroke-width="5.4" stroke-linecap="round"/>
      <path d="M 224 ${topY + 58} C 226 ${topY + 94} 230 ${topY + 118} 234 ${topY + 136}" fill="none" stroke="${o.light}" stroke-width="5.4" stroke-linecap="round"/>`;
  } else if (kind === "dress") {
    extra = `
      <g fill="${o.light}" opacity=".85">
        <circle cx="150" cy="${topY + 140}" r="5"/><circle cx="186" cy="${topY + 176}" r="5"/><circle cx="232" cy="${topY + 150}" r="5"/>
        <circle cx="270" cy="${topY + 190}" r="5"/><circle cx="160" cy="${topY + 230}" r="5"/><circle cx="250" cy="${topY + 250}" r="5"/>
      </g>`;
  } else {
    extra = "";
  }

  const knit = kind === "crew" && spec.outfit.knit
    ? `<g fill="none" stroke="${o.dark}" stroke-width="3" stroke-linecap="round" opacity=".55">
        <path d="M 90 ${topY + 170} L 100 ${topY + 166}"/><path d="M 100 ${topY + 186} L 110 ${topY + 182}"/>
        <path d="M 330 ${topY + 170} L 320 ${topY + 166}"/><path d="M 320 ${topY + 186} L 310 ${topY + 182}"/>
      </g>`
    : "";

  return `
    <g>
      <path d="${torso}" fill="${o.base}" ${stroke(4.2)}/>
      ${kind === "cardigan"
        ? `<path d="M 178 ${topY} L 210 ${topY + 96} L 242 ${topY} Z" fill="${inner.base}" stroke="none"/>
           <path d="M 178 ${topY} L 210 ${topY + 96} L 242 ${topY}" fill="none" ${stroke(3.8)}/>`
        : `<path d="${scoop} Z" fill="${sk.base}" stroke="none"/><path d="${scoop}" fill="none" ${stroke(3.8)}/>`}
      ${extra}${knit}${sideLines}
    </g>`;
}

/* -------------------------------- FIGURA ------------------------------- */

/**
 * Figura de medio cuerpo en coordenadas locales 420×700.
 * cfg: { skin, female, kid, senior, hair:{style,color}, outfit:{kind,color,inner,knit},
 *        glasses:'round'|'rect', beard:'short'|'full'|'moustache', earrings, freckles, lashes,
 *        mouth:'smile'|'grin', brow }
 */
export function figure(cfg) {
  const sk = SKIN[cfg.skin] ?? SKIN.light;
  const hc = HAIR[cfg.hair.color] ?? HAIR.chestnut;
  const f = face(cfg);
  const headShift = cfg.kid ? 18 : 0;
  const neckL = 176;
  const neckR = 244;

  return `<g>
    <path d="M ${neckL} 244 L ${neckL} 404 L ${neckR} 404 L ${neckR} 244 Z" fill="${sk.base}" ${stroke(4.2)}/>
    <path d="M ${neckL} 248 C ${neckL + 16} 268 ${neckR - 16} 268 ${neckR} 248 L ${neckR} 258
             C ${neckR - 18} 276 ${neckL + 18} 276 ${neckL} 258 Z" fill="${sk.shade}" opacity=".55"/>
    ${clothing(cfg)}
    <g transform="translate(0 ${headShift})">
      ${hairBack(cfg.hair.style, hc)}
      ${f.ears}
      ${f.head}
      ${f.blush}
      ${f.freckles}
      ${f.wrinkles}
      ${f.browEl}
      ${f.eyes}
      ${f.nose}
      ${f.beardBase}
      ${f.moustache}
      ${f.mouth}
      ${hairFront(cfg.hair.style, hc)}
      ${f.earrings}
      ${f.glasses}
    </g>
  </g>`;
}

/** Coloca una figura (anclada por su borde inferior, por defecto en y=1000). */
export function place(cfg, { x, y, scale = 1, bottom = 1000, rotate = 0 }) {
  const yy = y ?? bottom - 700 * scale;
  return `<g transform="translate(${x} ${yy}) scale(${scale})${rotate ? ` rotate(${rotate} 210 170)` : ""}">${figure(cfg)}</g>`;
}

/** Envuelve una escena en SVG. */
export const svg = (inner, label, w = 1000, h = 1000) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">
${inner}
</svg>`;