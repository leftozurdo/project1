/**
 * Biblioteca de avatares ilustrados de RAÍCES — estilo editorial oficial.
 * Reutiliza el kit de ilustración editorial (trazo cálido, paleta pastel,
 * personajes de cintura hacia arriba) para que avatares y escenas familiares
 * compartan exactamente el mismo lenguaje visual.
 */
import { BG, figure } from "./illustrations-editorial.mjs";

const AVATAR_BG = {
  coral: { bg: BG.coral, accent: "#FBF1E7" },
  sage: { bg: BG.sage, accent: "#F6EFE2" },
  greyblue: { bg: BG.greyblue, accent: "#F6EFE2" },
  mustard: { bg: BG.mustard, accent: "#FBF3E1" },
  dustypink: { bg: BG.dustypink, accent: "#FBF1E7" },
  cream: { bg: BG.cream, accent: "#FFFFFF" },
};

export const CHARACTERS = [
  {
    key: "lucia", label: "Melena ondulada", bg: "dustypink",
    cfg: {
      skin: "tan", female: true, lashes: true, earrings: "hoops", mouth: "smile",
      hair: { style: "long-wavy", color: "chestnut" }, outfit: { kind: "blouse", color: "terracotta" },
    },
  },
  {
    key: "maria", label: "Rizos oscuros", bg: "sage",
    cfg: {
      skin: "brown", female: true, earrings: "studs", mouth: "smile",
      hair: { style: "curls", color: "espresso" }, outfit: { kind: "blouse", color: "cream" },
    },
  },
  {
    key: "valentina", label: "Rubia con pecas", bg: "greyblue",
    cfg: {
      skin: "porcelain", female: true, freckles: true, lashes: true, mouth: "smile",
      hair: { style: "long-straight", color: "mustard" }, outfit: { kind: "crew", color: "coral" },
    },
  },
  {
    key: "elena", label: "Pelo corto con gafas", bg: "coral",
    cfg: {
      skin: "light", female: true, glasses: "rect", mouth: "smile",
      hair: { style: "bob", color: "espresso" }, outfit: { kind: "shirt", color: "sage" },
    },
  },
  {
    key: "clara", label: "Adolescente con coleta", bg: "mustard",
    cfg: {
      skin: "warm", female: true, earrings: "studs", mouth: "smile",
      hair: { style: "ponytail", color: "chestnut" }, outfit: { kind: "crew", color: "greyblue" },
    },
  },
  {
    key: "carlos", label: "Barba corta", bg: "sage",
    cfg: {
      skin: "warm", beard: "short", brow: 8, mouth: "smile",
      hair: { style: "side-part", color: "espresso" }, outfit: { kind: "shirt", color: "mustard" },
    },
  },
  {
    key: "diego", label: "Gafas redondas", bg: "dustypink",
    cfg: {
      skin: "light", glasses: "round", mouth: "smile",
      hair: { style: "crop", color: "chestnut" }, outfit: { kind: "crew", color: "greyblue" },
    },
  },
  {
    key: "samuel", label: "Rizos y barba", bg: "mustard",
    cfg: {
      skin: "deep", beard: "full", brow: 8, mouth: "smile",
      hair: { style: "curly-short", color: "espresso" }, outfit: { kind: "crew", color: "terracotta" },
    },
  },
  {
    key: "hugo", label: "Adolescente de pelo claro", bg: "greyblue",
    cfg: {
      skin: "porcelain", freckles: true, mouth: "smile",
      hair: { style: "messy", color: "sand" }, outfit: { kind: "crew", color: "sage" },
    },
  },
  {
    key: "olivia", label: "Niña con trenzas", bg: "coral",
    cfg: {
      skin: "warm", kid: true, female: true, mouth: "grin",
      hair: { style: "braids", color: "espresso" }, outfit: { kind: "crew", color: "mustard" },
    },
  },
  {
    key: "mateo", label: "Niño de pelo revuelto", bg: "sage",
    cfg: {
      skin: "light", kid: true, mouth: "grin",
      hair: { style: "messy", color: "chestnut" }, outfit: { kind: "crew", color: "coral" },
    },
  },
  {
    key: "martin", label: "Niño con gafas", bg: "dustypink",
    cfg: {
      skin: "tan", kid: true, glasses: "round", mouth: "grin",
      hair: { style: "curly-short", color: "espresso" }, outfit: { kind: "crew", color: "greyblue" },
    },
  },
  {
    key: "emma", label: "Niña pelirroja", bg: "mustard",
    cfg: {
      skin: "porcelain", kid: true, female: true, freckles: true, mouth: "grin",
      hair: { style: "pigtails", color: "copper" }, outfit: { kind: "crew", color: "sage" },
    },
  },
  {
    key: "carmen", label: "Abuela con gafas", bg: "sage",
    cfg: {
      skin: "light", senior: true, female: true, wrinkles: true, glasses: "round", earrings: "pearls", mouth: "smile",
      hair: { style: "bun", color: "silver" }, outfit: { kind: "blouse", color: "dustypink" },
    },
  },
  {
    key: "manuel", label: "Abuelo con bigote", bg: "greyblue",
    cfg: {
      skin: "tan", senior: true, wrinkles: true, beard: "moustache", brow: 8, mouth: "smile",
      hair: { style: "crop", color: "grey" }, outfit: { kind: "cardigan", color: "sage", inner: "cream" },
    },
  },
  {
    key: "antonio", label: "Anciano de barba blanca", bg: "coral",
    cfg: {
      skin: "light", senior: true, wrinkles: true, beard: "full", brow: 8, mouth: "smile",
      hair: { style: "side-part", color: "silver" }, outfit: { kind: "cardigan", color: "greyblue", inner: "cream" },
    },
  },
  {
    key: "remedios", label: "Anciana con moño", bg: "mustard",
    cfg: {
      skin: "warm", senior: true, female: true, wrinkles: true, earrings: "pearls", mouth: "smile",
      hair: { style: "bun", color: "grey" }, outfit: { kind: "blouse", color: "cream" },
    },
  },
  {
    key: "rosa", label: "Abuela de rizos", bg: "dustypink",
    cfg: {
      skin: "tan", senior: true, female: true, wrinkles: true, earrings: "studs", mouth: "smile",
      hair: { style: "curls", color: "silver" }, outfit: { kind: "blouse", color: "sage" },
    },
  },
  {
    key: "jorge", label: "Abuelo calvo con barba", bg: "sage",
    cfg: {
      skin: "brown", senior: true, wrinkles: true, beard: "short", brow: 8, mouth: "smile",
      hair: { style: "bald-sides", color: "grey" }, outfit: { kind: "cardigan", color: "terracotta", inner: "cream" },
    },
  },
  {
    key: "amara", label: "Anciana de pelo blanco", bg: "coral",
    cfg: {
      skin: "deep", senior: true, female: true, wrinkles: true, earrings: "pearls", mouth: "smile",
      hair: { style: "bob", color: "silver" }, outfit: { kind: "blouse", color: "mustard" },
    },
  },
];

/** Retrato editorial 1000×1000: fondo pastel con formas orgánicas y busto centrado. */
export function renderAvatar(c) {
  const palette = AVATAR_BG[c.bg] ?? AVATAR_BG.cream;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img" aria-label="${c.label}">
  <rect width="1000" height="1000" fill="${palette.bg}"/>
  <circle cx="500" cy="425" r="350" fill="${palette.accent}" opacity=".6"/>
  <path d="M 0 880 C 190 830 360 910 560 872 C 740 838 890 888 1000 856 L 1000 1000 L 0 1000 Z" fill="${palette.bg}" opacity=".45"/>
  <path d="M 0 880 C 190 830 360 910 560 872 C 740 838 890 888 1000 856" fill="none" stroke="#43332B" stroke-width="5" stroke-linecap="round" opacity=".18"/>
  <g transform="translate(158 110) scale(1.63)">
    ${figure(c.cfg)}
  </g>
</svg>
`;
}
