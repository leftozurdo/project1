/**
 * Resolución de medios en RAÍCES.
 *
 * Los recuerdos de ejemplo pueden llevar una ilustración editorial propia
 * (columna illustration_key). Las fotografías personales no llevan clave y
 * siguen mostrándose con su URL firmada de Storage, intactas.
 */
export function albumIllustrationUrl(key?: string | null): string | null {
  if (!key) return null;
  return `/ilustraciones/album/${key}.svg`;
}

export function resolveMediaUrl(
  illustrationKey: string | null | undefined,
  signedUrl: string | null | undefined,
): string | null {
  return albumIllustrationUrl(illustrationKey) ?? signedUrl ?? null;
}
