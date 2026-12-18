/**
 * Kit de ilustración editorial de RAÍCES (muestra de validación).
 *
 * Estilo: ilustración vectorial editorial contemporánea, cómic minimalista y
 * cálido, trazo limpio en tinta cálcida (#43332B), formas redondeadas, colores
 * planos en paleta pastel (terracota, coral, mostaza, salvia, azul grisáceo,
 * crema, rosa empolvado). Personajes de cintura hacia arriba.
 *
 * Coordenadas locales de una figura: 420 x 720 (cabeza centrada en x=210,
 * centro a la altura y≈165). Se colocan y escalan desde las escenas.
 */

export const INK = "#43332B";

export const SKIN = {
  porcelain: { base: "#F7DCC6", shade: "#E8BC9F", blush: "#E8927B", lip: "#B65B4C" },
  light: { base: "#F0C9AA", shade: "#DDAE8D", blush: "#E0846A", lip: "#A94E40" },
  warm: { base: "#DDA57C", shade: "#C88A62", blush: "#D27658", lip: "#964336" },
  tan: { base: "#BE8358", shade: "#A66B44", blush: "#B76A48", lip: "#823C30" },
  brown: { base: "#96623F", shade: "#7E4F31", blush: "#8F5134", lip: "#6E3026" },
  deep: { base: "#6F4A33", shade: "#5A3A28", blush: "#6B3C2A", lip: "#54261E" },
};

export const HAIR = {
  espresso: { base: "#3B2A22", light: "#5A4134" },
  chestnut: { base: "#6B4430", light: "#885B40" },
  auburn: { base: "#A8502F", light: "#C26C46" },
  copper: { base: "#C26A3E", light: "#D98D60" },
  mustard: { base: "#D6A54B", light: "#E8C078" },
  sand: { base: "#C9A888", light: "#DCC0A2" },
  grey: { base: "#ADA098", light: "#C9BCB3" },
  silver: { base: "#E6DED3", light: "#F6F1E8" },
};

export const OUTFIT = {
  terracotta: { base: "#C8674A", dark: "#AA5138", light: "#DD8468" },
  coral: { base: "#E08D77", dark: "#C4735F", light: "#EFA895" },
  mustard: { base: "#D9A94E", dark: "#BB8D35", light: "#E7C076" },
  sage: { base: "#9FB08F", dark: "#83967A", light: "#B8C7AB" },
  greyblue: { base: "#8FA6B8", dark: "#738B9E", light: "#A9BEC9" },
  cream: { base: "#F2E8D8", dark: "#D8C9B5", light: "#FBF6ED" },
  dustypink: { base: "#DCA7A5", dark: "#C38B89", light: "#ECC2C0" },
  sand: { base: "#E3D2B8", dark: "#C9B698", light: "#EFE2CE" },
};

export const BG = {
  terracotta: "#E4A58D",
  coral: "#F2C4B4",
  mustard: "#EFD293",
  sage: "#C9D4BD",
  greyblue: "#C6D2DB",
  cream: "#F5EDE0",
  dustypink: "#EBC8C7",
  sand: "#EADDC7",
};

/* ----------------------------- utilidades ----------------------------- */

const stroke = (w = 5) => `stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

/* ------------------------------- PELO -------------------------------- */

function hairBack(style, c) {
  const b = c.base;
  const l = c.light;
  const common = `fill="${b}" ${stroke(5)}`;
  switch (style) {
    case "long-wavy":
      return `
        <path d="M 114 200 C 98 116 144 46 210 46 C 276 46 322 116 306 200
                 C 320 260 314 330 330 386 C 338 418 318 440 294 424
                 C 282 446 252 442 242 418 L 178 418 C 168 442 138 446 126 424
                 C 102 440 82 418 90 386 C 106 330 100 260 114 200 Z" ${common}/>
        <path d="M 118 256 C 108 312 110 362 122 398" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".5"/>
        <path d="M 302 256 C 312 312 310 362 298 398" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".5"/>
        <path d="M 152 330 C 146 362 146 392 156 416" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".65"/>
        <path d="M 268 330 C 274 362 274 392 264 416" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".65"/>`;
    case "long-straight":
      return `
        <path d="M 116 200 C 102 116 146 46 210 46 C 274 46 318 116 304 200
                 L 318 366 C 324 400 308 420 286 410 C 274 428 252 424 244 404
                 L 176 404 C 168 424 146 428 134 410 C 112 420 96 400 102 366 Z" ${common}/>
        <path d="M 122 256 C 114 310 114 356 122 392" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>
        <path d="M 298 256 C 306 310 306 356 298 392" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>`;
    case "curls":
      return `
        <g ${common}>
          <circle cx="210" cy="118" r="70"/>
          <circle cx="142" cy="160" r="52"/>
          <circle cx="278" cy="160" r="52"/>
          <circle cx="114" cy="232" r="44"/>
          <circle cx="306" cy="232" r="44"/>
          <circle cx="132" cy="306" r="44"/>
          <circle cx="288" cy="306" r="44"/>
          <circle cx="166" cy="356" r="36"/>
          <circle cx="254" cy="356" r="36"/>
        </g>
        <g fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".7">
          <path d="M 168 110 C 186 96 208 92 228 98"/>
          <path d="M 118 178 C 128 166 142 160 156 160"/>
          <path d="M 272 138 C 288 142 300 154 306 168"/>
        </g>`;
    case "bob":
      return `
        <path d="M 100 198 C 100 104 148 44 210 44 C 272 44 320 104 320 198
                 L 328 286 C 330 318 300 336 274 326 L 146 326 C 120 336 90 318 92 286 Z" ${common}/>
        <path d="M 140 300 C 140 314 144 322 150 328" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".5"/>
        <path d="M 280 300 C 280 314 276 322 270 328" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".5"/>`;
    case "bun":
      return `
        <circle cx="210" cy="40" r="44" ${common}/>
        <path d="M 186 52 C 196 36 222 34 236 48" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".7"/>
        <path d="M 140 212 C 146 162 174 130 210 126 C 246 130 274 162 280 212 L 274 262
                 C 252 250 232 246 210 246 C 188 246 168 250 146 262 Z" ${common}/>`;
    case "ponytail":
      return `
        <path d="M 296 120 C 352 104 396 148 394 212 C 392 274 376 332 356 380
                 C 346 402 318 398 316 374 C 332 330 348 272 344 216 C 342 180 324 152 290 146 Z" ${common}/>
        <path d="M 328 226 C 344 276 336 330 316 368" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".65"/>
        <ellipse cx="304" cy="150" rx="18" ry="12" fill="${c.base}" ${stroke(4)} transform="rotate(30 304 150)"/>`;
    case "pigtails":
      return `
        <g ${common}>
          <path d="M 108 168 C 64 172 44 214 54 260 C 62 296 92 304 110 284 C 94 258 92 214 116 190 Z"/>
          <path d="M 312 168 C 356 172 376 214 366 260 C 358 296 328 304 310 284 C 326 258 328 214 304 190 Z"/>
        </g>
        <ellipse cx="112" cy="172" rx="13" ry="9" fill="${OUTFIT.coral.base}" ${stroke(3.5)} transform="rotate(-28 112 172)"/>
        <ellipse cx="308" cy="172" rx="13" ry="9" fill="${OUTFIT.coral.base}" ${stroke(3.5)} transform="rotate(28 308 172)"/>`;
    case "braids":
      return `
        <g ${common}>
          <ellipse cx="108" cy="230" rx="27" ry="23"/><ellipse cx="102" cy="272" rx="25" ry="22"/>
          <ellipse cx="112" cy="312" rx="23" ry="20"/><ellipse cx="122" cy="348" rx="20" ry="18"/>
          <ellipse cx="312" cy="230" rx="27" ry="23"/><ellipse cx="318" cy="272" rx="25" ry="22"/>
          <ellipse cx="308" cy="312" rx="23" ry="20"/><ellipse cx="298" cy="348" rx="20" ry="18"/>
        </g>
        <g fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45">
          <path d="M 96 226 Q 106 238 120 234"/><path d="M 90 268 Q 102 280 116 274"/><path d="M 102 308 Q 112 318 124 312"/>
          <path d="M 324 226 Q 314 238 300 234"/><path d="M 330 268 Q 318 280 304 274"/><path d="M 318 308 Q 308 318 296 312"/>
        </g>
        <ellipse cx="126" cy="370" rx="14" ry="8" fill="${OUTFIT.terracotta.base}" ${stroke(3.5)}/>
        <ellipse cx="294" cy="370" rx="14" ry="8" fill="${OUTFIT.terracotta.base}" ${stroke(3.5)}/>`;
    case "bald-sides":
      return `
        <g ${common}>
          <path d="M 128 156 C 106 190 104 246 122 290 C 140 270 144 216 150 178 Z"/>
          <path d="M 292 156 C 314 190 316 246 298 290 C 280 270 276 216 270 178 Z"/>
        </g>`;
    case "curly-short":
      return `
        <g ${common}>
          <circle cx="210" cy="112" r="52"/><circle cx="158" cy="132" r="40"/><circle cx="262" cy="132" r="40"/>
          <circle cx="126" cy="176" r="30"/><circle cx="294" cy="176" r="30"/>
        </g>
        <g fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".7">
          <path d="M 178 100 C 194 88 212 86 228 92"/><path d="M 274 142 C 286 148 294 158 298 170"/>
        </g>`;
    default:
      return "";
  }
}

function hairFront(style, c) {
  const b = c.base;
  const l = c.light;
  const st = `fill="${b}" ${stroke(5)}`;
  switch (style) {
    case "long-wavy":
      return `
        <path d="M 124 186 C 122 112 162 56 210 56 C 260 56 300 112 298 186
                 C 288 146 264 122 232 116 C 198 128 162 146 142 176 C 134 184 128 188 124 186 Z" ${st}/>
        <path d="M 140 182 C 150 142 174 114 204 100" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".7"/>
        <path d="M 296 186 C 290 160 276 138 256 122" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".5"/>`;
    case "long-straight":
      return `
        <path d="M 126 184 C 124 112 164 56 210 56 C 258 56 298 112 296 184
                 C 286 144 262 120 234 114 C 206 108 170 130 150 160 C 142 170 134 180 126 184 Z" ${st}/>
        <path d="M 150 148 C 166 120 190 102 216 96" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".7"/>`;
    case "curls":
      return `
        <g ${st}>
          <circle cx="210" cy="96" r="42"/><circle cx="166" cy="112" r="30"/><circle cx="254" cy="112" r="30"/>
        </g>
        <path d="M 176 88 C 190 78 208 74 224 78" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".7"/>`;
    case "bob":
      return `
        <path d="M 126 178 C 128 108 166 60 210 60 C 254 60 292 108 294 178
                 C 276 138 244 118 210 122 C 176 126 146 144 126 178 Z" ${st}/>
        <path d="M 152 142 C 170 118 194 104 220 100" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".7"/>`;
    case "bun":
      return `
        <path d="M 122 188 C 118 110 160 58 210 58 C 260 58 302 110 298 188
                 C 290 150 268 126 240 118 C 220 130 198 130 180 118 C 152 128 130 152 122 188 Z" ${st}/>
        <path d="M 168 132 C 184 112 204 100 226 98" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".7"/>
        <path d="M 182 146 C 198 140 222 140 240 146" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".5"/>`;
    case "ponytail":
      return `
        <path d="M 124 188 C 120 112 162 56 210 56 C 260 56 298 112 296 188
                 C 286 148 262 122 228 116 C 196 110 162 132 142 164 C 136 174 130 184 124 188 Z" ${st}/>
        <path d="M 254 104 C 276 116 292 140 296 164" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".7"/>`;
    case "pigtails":
    case "braids":
      return `
        <path d="M 128 186 C 130 112 168 58 210 58 C 252 58 290 112 292 186
                 C 276 144 244 122 210 126 C 176 130 146 148 128 186 Z" ${st}/>
        <path d="M 210 58 L 210 122" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".55"/>
        <path d="M 160 108 C 176 92 194 82 210 80" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".7"/>
        <path d="M 260 108 C 244 92 226 82 210 80" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".7"/>`;
    case "bald-sides":
      return "";
    case "curly-short":
      return `
        <g ${st}>
          <circle cx="210" cy="108" r="36"/><circle cx="170" cy="120" r="26"/><circle cx="250" cy="120" r="26"/>
        </g>
        <path d="M 186 94 C 200 84 216 82 230 86" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".7"/>`;
    // ---- cortos (por defecto y variantes) ----
    case "side-part":
      return `
        <path d="M 122 190 C 112 112 162 52 218 52 C 272 52 306 98 302 164
                 C 292 132 268 112 236 108 C 206 128 168 140 144 162 C 134 174 128 184 122 190 Z" ${st}/>
        <path d="M 156 134 C 178 108 206 94 236 90" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".7"/>
        <path d="M 236 90 C 254 94 270 106 282 122" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>
        <path d="M 138 158 C 152 136 172 118 196 108" fill="none" stroke="${INK}" stroke-width="3" opacity=".32"/>
        <path d="M 252 98 C 268 104 282 116 292 132" fill="none" stroke="${INK}" stroke-width="3" opacity=".32"/>`;
    case "messy":
      return `
        <path d="M 120 190 C 106 122 148 54 208 50 C 220 36 246 34 260 48 C 278 42 300 54 306 74
                 C 316 96 312 122 300 140 C 292 122 276 110 258 106 C 244 122 224 130 206 128
                 C 182 134 152 152 134 172 C 128 180 124 186 120 190 Z" ${st}/>
        <path d="M 176 96 C 194 74 220 60 246 60" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".7"/>`;
    case "pulled-back":
      return `
        <path d="M 124 186 C 120 112 162 56 210 56 C 258 56 300 112 296 186
                 C 284 146 258 122 226 116 C 196 112 164 130 144 158 C 136 168 130 178 124 186 Z" ${st}/>
        <path d="M 162 132 C 180 112 202 100 226 96" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".7"/>`;
    default:
      // "crop" / corto clásico
      return `
        <path d="M 122 188 C 118 112 160 54 210 54 C 260 54 302 112 298 188
                 C 288 148 262 122 226 116 C 194 112 160 132 142 162 C 134 172 128 182 122 188 Z" ${st}/>
        <path d="M 158 128 C 178 106 202 94 226 92" fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".7"/>
        <path d="M 136 162 C 150 134 172 114 198 102" fill="none" stroke="${INK}" stroke-width="3" opacity=".32"/>
        <path d="M 246 102 C 266 112 282 130 291 150" fill="none" stroke="${INK}" stroke-width="3" opacity=".32"/>`;
  }
}

/* --------------------------- ROSTRO Y EXTRAS --------------------------- */

function face(spec) {
  const sk = SKIN[spec.skin];
  const hc = HAIR[spec.hair.color];
  const kid = !!spec.kid;
  const senior = !!spec.senior;
  const lip = sk.lip;

  const ears = `
    <ellipse cx="126" cy="170" rx="15" ry="22" fill="${sk.base}" ${stroke(5)}/>
    <ellipse cx="294" cy="170" rx="15" ry="22" fill="${sk.base}" ${stroke(5)}/>
    <path d="M 124 162 C 117 168 117 178 123 183" fill="none" stroke="${INK}" stroke-width="3" opacity=".55"/>
    <path d="M 296 162 C 303 168 303 178 297 183" fill="none" stroke="${INK}" stroke-width="3" opacity=".55"/>`;

  const head = `
    <path d="M 210 66 C 258 66 294 102 296 152 C 298 178 292 204 282 224
             C 266 250 242 264 210 264 C 178 264 154 250 138 224 C 128 204 122 178 124 152
             C 126 102 162 66 210 66 Z" fill="${sk.base}" ${stroke(5)}/>`;

  const blush = `
    <ellipse cx="146" cy="196" rx="17" ry="9" fill="${sk.blush}" opacity="${kid ? 0.55 : 0.42}" stroke="none"/>
    <ellipse cx="274" cy="196" rx="17" ry="9" fill="${sk.blush}" opacity="${kid ? 0.55 : 0.42}" stroke="none"/>`;

  const freckles = spec.freckles
    ? `<g fill="${sk.shade}" opacity=".85">
        ${[[188, 186, 3], [198, 196, 2.6], [178, 198, 2.6], [222, 186, 3], [232, 196, 2.6], [242, 198, 2.6], [210, 182, 2.4]]
          .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}
      </g>`
    : "";

  const eye = (cx, flip) => `
    <ellipse cx="${cx}" cy="160" rx="8.6" ry="10.2" fill="#30251F" stroke="none"/>
    <circle cx="${cx - (flip ? -2.9 : 2.9)}" cy="156.4" r="2.3" fill="#FFFFFF" stroke="none"/>
    <path d="M ${cx - 14} 151 C ${cx - 6} 143, ${cx + 6} 143, ${cx + 14} 151" fill="none" stroke="${INK}" stroke-width="4"/>
    ${spec.lashes ? `<path d="M ${cx + (flip ? -14 : 14)} 150 l ${flip ? -5 : 5} -4" fill="none" stroke="${INK}" stroke-width="3.2"/>` : ""}`;

  const brows = (spec.brow ?? (spec.female ? 5.6 : 7.5));
  const browEl = `
    <path d="M 148 131 C 162 120 180 117 194 122" fill="none" stroke="${hc.base}" stroke-width="${brows}" stroke-linecap="round"/>
    <path d="M 272 131 C 258 120 240 117 226 122" fill="none" stroke="${hc.base}" stroke-width="${brows}" stroke-linecap="round"/>`;

  const nose = `
    <path d="M 209 158 C 205 170 203 179 208 184 C 212 187 218 186 222 182" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M 203 186 C 206 190 211 190 215 188" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round" opacity=".55"/>`;

  const wrinkles = senior
    ? `<g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".5">
        <path d="M 188 104 C 202 99 222 99 236 104"/>
        <path d="M 194 90 C 206 86 220 86 232 90"/>
        <path d="M 140 190 C 134 198 134 208 140 214"/>
        <path d="M 280 190 C 286 198 286 208 280 214"/>
        <path d="M 164 200 C 168 206 168 212 164 216"/>
        <path d="M 256 200 C 252 206 252 212 256 216"/>
      </g>`
    : "";

  const mouth =
    spec.mouth === "grin"
      ? `<g>
          <path d="M 184 206 Q 210 214 236 206 Q 228 238 210 238 Q 192 238 184 206 Z" fill="#6E3128" ${stroke(4)}/>
          <path d="M 190 211 Q 210 218 230 211 Q 223 226 210 228 Q 197 226 190 211 Z" fill="#FFF8EF" stroke="none"/>
          <path d="M 198 233 Q 210 240 222 233" fill="none" stroke="#D98C7C" stroke-width="4" stroke-linecap="round" opacity=".8"/>
        </g>`
      : `<g>
          <path d="M 188 210 Q 199 204 210 210 Q 221 204 232 210 Q 221 220 210 217 Q 199 220 188 210 Z" fill="${lip}" ${stroke(3.4)}/>
          <path d="M 199 220 Q 210 230 221 220" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
        </g>`;

  const moust = `<path d="M 170 192 C 184 178 200 184 210 191 C 220 184 236 178 250 192 C 241 205 223 208 210 202 C 197 208 179 205 170 192 Z" fill="${hc.base}" ${stroke(4.5)}/>`;
  let beardBase = "";
  let moustache = "";
  if (spec.beard === "moustache") {
    moustache = moust;
  } else if (spec.beard) {
    const full = spec.beard === "full";
    const bottom = full ? 300 : 286;
    const side = full ? 198 : 212;
    const outer = `<path d="M 132 ${side} C 132 ${side + 42} 164 ${bottom - 8} 210 ${bottom} C 256 ${bottom - 8} 288 ${side + 42} 288 ${side}
      C 276 ${side + 14} 266 ${side + 26} 254 ${side + 36} C 240 ${side + 50} 226 ${side + 56} 210 ${side + 56}
      C 194 ${side + 56} 180 ${side + 50} 166 ${side + 36} C 154 ${side + 26} 144 ${side + 14} 132 ${side} Z" fill="${hc.base}" ${stroke(5)}/>`;
    const inner = `<ellipse cx="210" cy="${side + 40}" rx="32" ry="22" fill="${sk.base}" stroke="none"/>`;
    const texture = `<g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".38">
      <path d="M 162 ${side + 34} C 166 ${side + 48} 176 ${side + 62} 188 ${side + 70}"/>
      <path d="M 258 ${side + 34} C 254 ${side + 48} 244 ${side + 62} 232 ${side + 70}"/>
      <path d="M 210 ${bottom - 26} L 210 ${bottom - 12}"/>
    </g>`;
    beardBase = `<g>${outer}${inner}${texture}</g>`;
    moustache = moust;
  }

  const earrings =
    spec.earrings === "hoops"
      ? `<g fill="none" stroke="#C8963F" stroke-width="4.5"><circle cx="124" cy="204" r="12"/><circle cx="296" cy="204" r="12"/></g>`
      : spec.earrings === "pearls"
        ? `<g><circle cx="124" cy="198" r="6.5" fill="#FBF6EC" ${stroke(3)}/><circle cx="296" cy="198" r="6.5" fill="#FBF6EC" ${stroke(3)}/></g>`
        : spec.earrings === "studs"
          ? `<g><circle cx="124" cy="195" r="5" fill="#C8963F" ${stroke(3)}/><circle cx="296" cy="195" r="5" fill="#C8963F" ${stroke(3)}/></g>`
          : "";

  const glasses =
    spec.glasses === "round"
      ? `<g fill="rgba(255,255,255,0.18)" ${stroke(4.5)}>
          <circle cx="172" cy="160" r="30"/><circle cx="248" cy="160" r="30"/>
          <path d="M 202 158 Q 210 152 218 158" fill="none"/>
          <path d="M 142 156 L 126 152" fill="none"/><path d="M 278 156 L 294 152" fill="none"/>
        </g>`
      : spec.glasses === "rect"
        ? `<g fill="rgba(255,255,255,0.18)" ${stroke(4.5)}>
            <rect x="140" y="136" width="64" height="48" rx="14"/><rect x="216" y="136" width="64" height="48" rx="14"/>
            <path d="M 204 154 Q 210 149 216 154" fill="none"/>
            <path d="M 140 152 L 126 150" fill="none"/><path d="M 280 152 L 294 150" fill="none"/>
          </g>`
        : "";

  return { ears, head, blush, freckles, eyes: eye(172, false) + eye(248, true), browEl, nose, wrinkles, mouth, beardBase, moustache, earrings, glasses };
}

/* ------------------------------- ROPA -------------------------------- */

function clothing(spec) {
  const o = OUTFIT[spec.outfit.color] ?? OUTFIT.cream;
  const kind = spec.outfit.kind ?? "crew";
  const kid = !!spec.kid;
  const inner = OUTFIT[spec.outfit.inner ?? "cream"] ?? OUTFIT.cream;
  const torso = kid
    ? `M 58 720 C 62 606 86 498 128 436 C 148 410 170 390 186 372 L 234 372 C 250 390 272 410 292 436 C 334 498 358 606 362 720 Z`
    : `M 24 720 C 26 590 58 478 112 420 C 136 396 162 374 182 358 L 238 358 C 258 374 284 396 308 420 C 362 478 394 590 396 720 Z`;
  const topY = kid ? 374 : 358;

  const scoops = {
    crew: `M 164 ${topY} C 170 ${topY + 44} 190 ${topY + 66} 210 ${topY + 66} C 230 ${topY + 66} 250 ${topY + 44} 256 ${topY} Z`,
    vneck: `M 162 ${topY} L 210 ${topY + 74} L 258 ${topY} Z`,
    shirt: `M 172 ${topY} C 178 ${topY + 30} 192 ${topY + 46} 210 ${topY + 46} C 228 ${topY + 46} 242 ${topY + 30} 248 ${topY} Z`,
    cardigan: `M 168 ${topY} C 174 ${topY + 34} 190 ${topY + 54} 210 ${topY + 54} C 230 ${topY + 54} 246 ${topY + 34} 252 ${topY} Z`,
    blouse: `M 160 ${topY} C 166 ${topY + 46} 188 ${topY + 68} 210 ${topY + 68} C 232 ${topY + 68} 254 ${topY + 46} 260 ${topY} Z`,
    hoodie: `M 160 ${topY} C 166 ${topY + 48} 188 ${topY + 70} 210 ${topY + 70} C 232 ${topY + 70} 254 ${topY + 48} 260 ${topY} Z`,
    turtleneck: ``,
  };
  const scoop = scoops[kind] ?? scoops.crew;

  if (kind === "turtleneck") {
    return `
      <g>
        <rect x="174" y="250" width="72" height="130" rx="10" fill="${o.base}" ${stroke(5)}/>
        <path d="M 178 300 C 196 312 224 312 242 300" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".55"/>
        <path d="M 182 266 C 198 276 222 276 238 266" fill="none" stroke="${o.dark}" stroke-width="6" stroke-linecap="round" opacity=".8"/>
        <path d="${torso}" fill="${o.base}" ${stroke(5)}/>
        <path d="M 118 470 C 108 540 106 610 106 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>
        <path d="M 302 470 C 312 540 314 610 314 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>
      </g>`;
  }

  let extra = "";
  if (kind === "shirt") {
    extra = `
      <path d="M 170 ${topY} L 210 ${topY + 44} L 188 ${topY + 66} L 160 ${topY + 22} Z" fill="${o.light}" ${stroke(4.5)}/>
      <path d="M 250 ${topY} L 210 ${topY + 44} L 232 ${topY + 66} L 260 ${topY + 22} Z" fill="${o.light}" ${stroke(4.5)}/>
      <path d="M 210 ${topY + 44} L 210 720" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".55"/>
      <circle cx="210" cy="${topY + 88}" r="4.5" fill="${o.dark}" ${stroke(3)}/>
      <circle cx="210" cy="${topY + 136}" r="4.5" fill="${o.dark}" ${stroke(3)}/>
      <circle cx="210" cy="${topY + 184}" r="4.5" fill="${o.dark}" ${stroke(3)}/>
      <path d="M 122 ${topY + 90} C 110 ${topY + 150} 104 ${topY + 190} 100 ${topY + 230}" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".4"/>
      <path d="M 298 ${topY + 90} C 310 ${topY + 150} 316 ${topY + 190} 320 ${topY + 230}" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".4"/>`;
  } else if (kind === "blouse") {
    extra = `
      <path d="M 160 ${topY} C 166 ${topY + 46} 188 ${topY + 68} 210 ${topY + 68} C 232 ${topY + 68} 254 ${topY + 46} 260 ${topY}" fill="none" stroke="${o.light}" stroke-width="8" stroke-linecap="round" opacity=".9"/>
      <g fill="${o.light}" stroke="none" opacity=".8">
        <circle cx="140" cy="${topY + 150}" r="5"/><circle cx="168" cy="${topY + 196}" r="5"/><circle cx="136" cy="${topY + 244}" r="5"/>
        <circle cx="280" cy="${topY + 150}" r="5"/><circle cx="252" cy="${topY + 196}" r="5"/><circle cx="284" cy="${topY + 244}" r="5"/>
        <circle cx="164" cy="${topY + 286}" r="5"/><circle cx="256" cy="${topY + 286}" r="5"/>
      </g>
      <path d="M 118 470 C 108 540 106 610 106 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>
      <path d="M 302 470 C 312 540 314 610 314 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>`;
  } else if (kind === "cardigan") {
    extra = `
      <path d="M 150 ${topY + 6} C 160 ${topY + 60} 182 ${topY + 86} 210 ${topY + 86} C 238 ${topY + 86} 260 ${topY + 60} 270 ${topY + 6}" fill="none" stroke="${o.dark}" stroke-width="6" stroke-linecap="round" opacity=".8"/>
      <path d="M 186 470 C 184 540 190 620 200 720" fill="none" stroke="${INK}" stroke-width="4" opacity=".6"/>
      <path d="M 234 470 C 236 540 230 620 220 720" fill="none" stroke="${INK}" stroke-width="4" opacity=".6"/>
      <circle cx="210" cy="${topY + 118}" r="5.5" fill="${o.dark}" ${stroke(3)}/>
      <circle cx="210" cy="${topY + 172}" r="5.5" fill="${o.dark}" ${stroke(3)}/>
      <circle cx="210" cy="${topY + 226}" r="5.5" fill="${o.dark}" ${stroke(3)}/>
      <path d="M 120 470 C 110 540 108 610 108 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>
      <path d="M 300 470 C 310 540 312 610 312 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>`;
  } else if (kind === "hoodie") {
    extra = `
      <path d="M 156 ${topY - 16} C 164 ${topY - 52} 188 ${topY - 66} 210 ${topY - 52} C 232 ${topY - 66} 256 ${topY - 52} 264 ${topY - 16}
               C 254 ${topY + 16} 232 ${topY + 30} 210 ${topY + 32} C 188 ${topY + 30} 166 ${topY + 16} 156 ${topY - 16} Z" fill="${o.dark}" ${stroke(5)}/>
      <path d="M 196 ${topY + 62} C 194 ${topY + 100} 190 ${topY + 126} 186 ${topY + 146}" fill="none" stroke="${o.light}" stroke-width="6" stroke-linecap="round"/>
      <path d="M 224 ${topY + 62} C 226 ${topY + 100} 230 ${topY + 126} 234 ${topY + 146}" fill="none" stroke="${o.light}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="186" cy="${topY + 150}" r="5" fill="${o.light}" ${stroke(3)}/>
      <circle cx="234" cy="${topY + 150}" r="5" fill="${o.light}" ${stroke(3)}/>
      <path d="M 118 470 C 108 540 106 610 106 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>
      <path d="M 302 470 C 312 540 314 610 314 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>`;
  } else if (kind === "vneck") {
    extra = `
      <path d="M 162 ${topY} L 210 ${topY + 74} L 258 ${topY}" fill="none" stroke="${o.light}" stroke-width="8" stroke-linecap="round" opacity=".9"/>
      <path d="M 118 470 C 108 540 106 610 106 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>
      <path d="M 302 470 C 312 540 314 610 314 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>`;
  } else {
    extra = `
      <path d="M 164 ${topY} C 170 ${topY + 44} 190 ${topY + 66} 210 ${topY + 66} C 230 ${topY + 66} 250 ${topY + 44} 256 ${topY}" fill="none" stroke="${o.light}" stroke-width="9" stroke-linecap="round" opacity=".9"/>
      <path d="M 118 470 C 108 540 106 610 106 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>
      <path d="M 302 470 C 312 540 314 610 314 690" fill="none" stroke="${INK}" stroke-width="3.5" opacity=".45"/>`;
  }

  return `
    <g>
      ${kind === "cardigan" ? `<path d="${scoop}" fill="${inner.base}" ${stroke(4.5)}/>
        <path d="M 170 ${topY + 14} C 176 ${topY + 44} 192 ${topY + 62} 210 ${topY + 64} C 228 ${topY + 62} 244 ${topY + 44} 250 ${topY + 14}" fill="none" stroke="${inner.dark}" stroke-width="5" stroke-linecap="round" opacity=".6"/>` : ""}
      <path d="${torso}" fill="${o.base}" ${stroke(5)}/>
      ${kind === "cardigan" ? "" : `<path d="${scoop}" fill="${SKIN[spec.skin].base}" ${stroke(4.5)}/>`}
      ${extra}
    </g>`;
}

/* ------------------------------ FIGURA ------------------------------- */

/**
 * Devuelve una figura de cintura hacia arriba en coordenadas locales 420×720.
 * cfg: { skin, female, kid, senior, hair:{style,color}, outfit:{kind,color,inner},
 *        glasses, beard, earrings, freckles, lashes, mouth:'smile'|'grin', brow, bunColor }
 */
export function figure(cfg) {
  const sk = SKIN[cfg.skin];
  const hc = HAIR[cfg.hair.color];
  const f = face({ ...cfg, skin: cfg.skin });
  const headShift = cfg.kid ? 8 : 0;
  const neckL = cfg.kid ? 178 : 180;
  const neckR = cfg.kid ? 242 : 240;

  return `<g>
    <!-- cuello -->
    <path d="M ${neckL} 236 L ${neckL} 400 L ${neckR} 400 L ${neckR} 236 Z"
          fill="${sk.base}" ${stroke(5)}/>
    <path d="M ${neckL} 252 C ${neckL + 12} 276 ${neckR - 12} 276 ${neckR} 252 L ${neckR} 278
             C ${neckR - 14} 292 ${neckL + 14} 292 ${neckL} 278 Z" fill="${sk.shade}" opacity=".6" stroke="none"/>
    <!-- ropa -->
    ${clothing(cfg)}
    <!-- cabeza -->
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

/** Coloca una figura en la escena (escalada y anclada por su borde inferior). */
export function place(cfg, { x, y, scale = 1, bottom = 1000, rotate = 0 }) {
  const yy = y ?? bottom - 720 * scale;
  return `<g transform="translate(${x} ${yy}) scale(${scale})${rotate ? ` rotate(${rotate} 210 165)` : ""}">${figure(cfg)}</g>`;
}
