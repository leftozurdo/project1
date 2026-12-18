// Generado por scripts/generate-avatars.mjs — no editar a mano.
// Biblioteca de avatares ilustrados de RAÍCES (ver scripts/avatars-library.mjs).
export interface AvatarCharacter {
  key: string;
  label: string;
}

export const AVATAR_CATALOG = [
  { key: "lucia", label: "Melena ondulada" },
  { key: "maria", label: "Rizos oscuros" },
  { key: "valentina", label: "Rubia con pecas" },
  { key: "elena", label: "Pelo corto con gafas" },
  { key: "clara", label: "Adolescente con coleta" },
  { key: "carlos", label: "Barba corta" },
  { key: "diego", label: "Gafas redondas" },
  { key: "samuel", label: "Rizos y barba" },
  { key: "hugo", label: "Adolescente de pelo claro" },
  { key: "olivia", label: "Niña con trenzas" },
  { key: "mateo", label: "Niño de pelo revuelto" },
  { key: "martin", label: "Niño con gafas" },
  { key: "emma", label: "Niña pelirroja" },
  { key: "carmen", label: "Abuela con gafas" },
  { key: "manuel", label: "Abuelo con bigote" },
  { key: "antonio", label: "Anciano de barba blanca" },
  { key: "remedios", label: "Anciana con moño" },
  { key: "rosa", label: "Abuela de rizos" },
  { key: "jorge", label: "Abuelo calvo con barba" },
  { key: "amara", label: "Anciana de pelo blanco" },
] as const satisfies readonly AvatarCharacter[];

export const AVATAR_KEYS: readonly string[] = AVATAR_CATALOG.map((c) => c.key);
