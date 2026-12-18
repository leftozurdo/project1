import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, parseISO, isValid, differenceInYears } from "date-fns";
import { es } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "·";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function displayName(p: { first_name: string; last_name?: string | null; nickname?: string | null } | null | undefined) {
  if (!p) return "Familiar";
  return [p.first_name, p.last_name].filter(Boolean).join(" ");
}

export function parseDateSafe(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = value.length <= 10 ? parseISO(`${value}T00:00:00`) : parseISO(value);
  return isValid(d) ? d : null;
}

export function formatLongDate(value: string | Date | null | undefined) {
  const d = value instanceof Date ? value : parseDateSafe(value);
  if (!d) return "";
  return format(d, "d 'de' MMMM 'de' yyyy", { locale: es });
}

export function formatShortDate(value: string | Date | null | undefined) {
  const d = value instanceof Date ? value : parseDateSafe(value);
  if (!d) return "";
  return format(d, "d MMM yyyy", { locale: es });
}

export function formatDayMonth(value: string | Date | null | undefined) {
  const d = value instanceof Date ? value : parseDateSafe(value);
  if (!d) return "";
  return format(d, "d MMM", { locale: es });
}

export function relativeTime(value: string | Date | null | undefined) {
  const d = value instanceof Date ? value : parseDateSafe(value);
  if (!d) return "";
  return formatDistanceToNow(d, { addSuffix: true, locale: es });
}

export function calcAge(birth: string | null | undefined, death?: string | null) {
  const b = parseDateSafe(birth);
  if (!b) return null;
  const end = death ? parseDateSafe(death) ?? new Date() : new Date();
  return differenceInYears(end, b);
}

export function lifespan(birth: string | null | undefined, death: string | null | undefined) {
  const b = parseDateSafe(birth);
  const d = parseDateSafe(death);
  if (b && d) return `${format(b, "yyyy")} — ${format(d, "yyyy")}`;
  if (b) return `${format(b, "yyyy")}`;
  return "";
}

export function formatDuration(seconds: number | null | undefined) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  if (m >= 60) {
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
  }
  return `${m}:${String(rest).padStart(2, "0")}`;
}

export function formatBytes(bytes: number | null | undefined) {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

/** Próximos cumpleaños (incluye hoy) ordenados por cercanía. Ignora fallecidos. */
export function upcomingBirthdays<T extends { birth_date: string | null; death_date: string | null }>(
  people: T[],
  withinDays = 45,
) {
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const copy = [...people].filter((p) => p.birth_date && !p.death_date);
  const out: { person: T; date: Date; daysUntil: number; turning: number | null }[] = [];
  for (const person of copy) {
    const b = parseDateSafe(person.birth_date);
    if (!b) continue;
    let next = new Date(today.getFullYear(), b.getMonth(), b.getDate());
    if (next < startOfToday) next = new Date(today.getFullYear() + 1, b.getMonth(), b.getDate());
    const daysUntil = Math.round((next.getTime() - startOfToday.getTime()) / 86400000);
    if (daysUntil <= withinDays) {
      const birthYear = b.getFullYear();
      out.push({ person, date: next, daysUntil, turning: birthYear > 1900 ? next.getFullYear() - birthYear : null });
    }
  }
  return out.sort((a, b) => a.daysUntil - b.daysUntil);
}

export function birthdayLabel(daysUntil: number) {
  if (daysUntil === 0) return "Hoy";
  if (daysUntil === 1) return "Mañana";
  return `En ${daysUntil} días`;
}

export function safeExternalUrl(url: string | null | undefined) {
  if (!url) return null;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

export function hostnameOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function slugFile(name: string) {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "bin";
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
