/**
 * Valida un destino interno de redirección (parámetro `next`).
 * Rechaza URLs absolutas, protocolo-relativas, barras invertidas, caracteres
 * de control y cualquier valor que resuelva a otro origen.
 */
export function safeNext(raw: unknown, fallback = "/app"): string {
  if (typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(raw)) return fallback;
  try {
    const base = "http://internal.local";
    if (new URL(raw, base).origin !== base) return fallback;
  } catch {
    return fallback;
  }
  return raw;
}
