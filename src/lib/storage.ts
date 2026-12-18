"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

export type UploadCategory = "avatars" | "wall" | "album" | "voice" | "voice-photos" | "chat" | "documents";

export function kindForMime(mime: string): "image" | "video" | "audio" | "document" | "note" {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  return "document";
}

export function extensionFor(file: File) {
  const fromName = file.name.includes(".") ? file.name.split(".").pop()! : "";
  const clean = fromName.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (clean && clean.length <= 5) return clean;
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/heic": "heic",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mp4": "m4a",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "application/pdf": "pdf",
  };
  return map[file.type] ?? "bin";
}

export async function uploadFamilyFile(
  supabase: SupabaseClient,
  familyId: string,
  category: UploadCategory,
  file: Blob,
  filename?: string,
): Promise<string> {
  const ext = filename ? (filename.includes(".") ? filename.split(".").pop()!.toLowerCase() : "bin") : extensionFor(file as File);
  const path = `${familyId}/${category}/${crypto.randomUUID()}.${ext.replace(/[^a-z0-9]/g, "")}`;
  // El tipo MIME debe ir sin parámetros (p. ej. "audio/webm", no "audio/webm;codecs=opus")
  const contentType = (file.type || "application/octet-stream").split(";")[0].trim();
  const { error } = await supabase.storage.from("raices").upload(path, file, {
    contentType,
    upsert: false,
    cacheControl: "3600",
  });
  if (error) throw new Error(error.message);
  return path;
}

/** Crea una URL firmada temporal para un archivo privado. */
export async function signedUrl(supabase: SupabaseClient, path: string, expires = 3600) {
  const { data, error } = await supabase.storage.from("raices").createSignedUrl(path, expires);
  if (error) return null;
  return data?.signedUrl ?? null;
}

export async function removeFamilyFile(supabase: SupabaseClient, path: string) {
  await supabase.storage.from("raices").remove([path]);
}
