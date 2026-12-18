"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export interface AuthState {
  error?: string;
  message?: string;
}

function safeNext(next: FormDataEntryValue | null | undefined, fallback = "/app") {
  const value = typeof next === "string" ? next : "";
  return value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}

export async function signInAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (!email || !password) return { error: "Escribe tu correo y tu contraseña." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: "No hemos podido iniciar sesión. Revisa tu correo y tu contraseña." };
  }
  redirect(next);
}

export async function signUpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const displayName = String(formData.get("display_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const accept = formData.get("accept");
  // Si viene de una invitación (/invitacion/<token>), volvemos ahí tras confirmar el correo
  const next = safeNext(formData.get("next"), "/bienvenida");

  if (displayName.length < 2) return { error: "Escribe tu nombre para que tu familia te reconozca." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "El correo no parece válido." };
  if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };
  if (!accept) return { error: "Para crear tu cuenta debes aceptar la política de privacidad." };

  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already")) {
      return { error: "Ya existe una cuenta con este correo. Prueba a iniciar sesión." };
    }
    return { error: "No hemos podido crear tu cuenta. Inténtalo de nuevo en unos minutos." };
  }

  if (data.session) {
    redirect(next);
  }

  // Confirmación de correo activada en el proyecto: el usuario debe abrir el enlace
  return {
    message:
      "Te hemos enviado un correo para confirmar tu cuenta. Cuando lo abras, volverás aquí para crear o unirte a tu familia.",
  };
}

export async function requestPasswordResetAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { error: "Escribe el correo con el que te registraste." };

  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/restablecer`,
  });

  // Misma respuesta exista o no la cuenta (no revelamos qué correos están registrados)
  return {
    message:
      "Si existe una cuenta con ese correo, recibirás un enlace para elegir una contraseña nueva. Revisa también la carpeta de spam.",
  };
}

export async function updatePasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };
  if (password !== confirm) return { error: "Las dos contraseñas no coinciden." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "No hemos podido actualizar tu contraseña. Solicita un enlace nuevo." };
  redirect("/app?aviso=contrasena-actualizada");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
