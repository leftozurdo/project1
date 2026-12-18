import { AVATAR_CATALOG, AVATAR_KEYS } from "./avatar-catalog";

export { AVATAR_CATALOG };

export interface ResolveAvatarInput {
  /** Identificador estable de la persona (para elegir una ilustración por defecto). */
  id: string;
  /** Ilustración elegida por la persona (clave de la biblioteca) o null. */
  avatarIllustration: string | null;
  /** URL firmada de la fotografía personal, si está visible. */
  avatarPhotoUrl: string | null;
  /** Perfil reservado («no participar»): no se muestra ningún avatar. */
  hidden?: boolean;
}

export function isAvatarKey(key: string | null | undefined): key is string {
  return !!key && (AVATAR_KEYS as readonly string[]).includes(key);
}

export function avatarLabel(key: string | null | undefined): string | null {
  return AVATAR_CATALOG.find((c) => c.key === key)?.label ?? null;
}

export function illustrationUrl(key: string): string {
  return `/avatars/${key}.svg`;
}

/**
 * Ilustración por defecto para una persona que aún no tiene fotografía ni
 * ilustración elegida. Es estable (misma persona → mismo avatar siempre) y
 * reparte las personas entre toda la biblioteca.
 */
export function defaultIllustrationKey(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = Math.abs(hash) % AVATAR_KEYS.length;
  return AVATAR_KEYS[index];
}

/**
 * Regla de visualización del avatar:
 *   1. Perfil reservado → sin avatar.
 *   2. Ilustración elegida (solo llega si la privacidad permite mostrarla) → esa ilustración.
 *   3. Fotografía personal (solo llega firmada si la privacidad permite mostrarla) → fotografía.
 *   4. Sin fotografía visible → ilustración genérica de la biblioteca, estable por persona.
 *
 * La vista `people_visible` sigue enmascarando fotografía e ilustración elegida
 * con la misma regla de privacidad: cuando no se pueden mostrar, el resto ve una
 * ilustración genérica (nunca la fotografía ni el avatar elegido).
 */
export function resolveAvatarUrl(input: ResolveAvatarInput): string | null {
  if (input.hidden) return null;
  if (isAvatarKey(input.avatarIllustration)) return illustrationUrl(input.avatarIllustration);
  if (input.avatarPhotoUrl) return input.avatarPhotoUrl;
  return illustrationUrl(defaultIllustrationKey(input.id));
}

/** ¿La URL corresponde a una ilustración de la biblioteca (y no a una foto firmada)? */
export function isIllustrationUrl(url: string | null | undefined): boolean {
  return !!url && url.startsWith("/avatars/");
}

/** Clave de la ilustración que muestra una URL de avatar, si es una ilustración. */
export function illustrationKeyFromUrl(url: string | null | undefined): string | null {
  if (!isIllustrationUrl(url)) return null;
  const key = url!.slice("/avatars/".length).replace(/\.svg$/, "");
  return isAvatarKey(key) ? key : null;
}
