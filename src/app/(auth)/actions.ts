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
    const code = (error as { code?: string }).code ?? "";
    const msg = error.message.toLowerCase();
    if (code === "invalid_credentials" || msg.includes("invalid login")) {
      return {
        error:
          "El correo o la contraseña no coinciden. Revisa que el correo esté bien escrito y que la contraseña no tenga espacios de más. Si no la recuerdas, pide un enlace para elegir una nueva.",
      };
    }
    if (code === "email_not_confirmed" || msg.includes("not confirmed")) {
      return {
        error: "Tu correo todavía no está confirmado. Abre el enlace que te enviamos o pide uno nuevo.",
      };
    }
    if (code.includes("rate_limit") || error.status === 429 || msg.includes("rate limit")) {
      return { error: "Demasiados intentos seguidos. Espera unos minutos y vuelve a probar." };
    }
    return { error: "No hemos podido iniciar sesión por un problema pasajero. Inténtalo de nuevo en unos minutos." };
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
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/restablecer`,
  });

  if (error) {
    const code = (error as { code?: string }).code ?? "";
    const msg = error.message.toLowerCase();
    if (code.includes("rate_limit") || error.status === 429 || msg.includes("rate limit")) {
      return {
        error:
          "Se han pedido demasiados enlaces seguidos. Espera unos minutos antes de solicitar otro correo.",
      };
    }
  }

  // Misma respuesta exista o no la cuenta (no revelamos qué correos están registrados)
  return {
    message:
      "Si existe una cuenta con ese correo, recibirás un enlace para elegir una contraseña nueva. Revisa también la carpeta de spam. El enlace caduca en 1 hora y sirve en cualquier navegador o dispositivo.",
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
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      error:
        "Tu sesión ha caducado o el enlace ya no es válido. Solicita un enlace nuevo desde «¿Olvidaste tu contraseña?» y elige la contraseña otra vez.",
    };
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("should be different")) {
      return { error: "La contraseña nueva debe ser distinta de la que usabas antes." };
    }
    return { error: "No hemos podido actualizar tu contraseña. Solicita un enlace nuevo." };
  }
  // Cerramos las sesiones abiertas en otros dispositivos; esta se mantiene.
  await supabase.auth.signOut({ scope: "others" }).catch(() => undefined);
  redirect("/app?aviso=contrasena-actualizada");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
