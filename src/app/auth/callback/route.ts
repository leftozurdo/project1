import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type EmailOtpType = "email" | "signup" | "recovery" | "invite" | "magiclink" | "email_change";

function safeNext(raw: string | null, fallback = "/app") {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : fallback;
}

/**
 * Origen canónico para las redirecciones. `request.url` puede venir con la IP
 * de escucha del servidor (0.0.0.0); usamos la cabecera Host que envió el
 * navegador (localhost o la IP de la red local) para no romper la sesión.
 */
function appOrigin(request: Request, url: URL) {
  const host = request.headers.get("host");
  if (host && !/^(0\.0\.0\.0|\[::\])/.test(host)) {
    const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
    return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL || url.origin;
}

/**
 * Destino de los enlaces que Supabase envía por correo
 * (confirmación de cuenta, recuperación de contraseña, cambio de email).
 *
 * Acepta dos formas:
 *  - token_hash + type (plantilla propia de recuperación): se valida en
 *    servidor con verifyOtp, así funciona en cualquier navegador/dispositivo.
 *  - code (PKCE, otros flujos): exchangeCodeForSession.
 * Si algo falla, devuelve al usuario a la pantalla adecuada con un aviso claro.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const token_hash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const errorParam = url.searchParams.get("error_code") || url.searchParams.get("error");
  const next = safeNext(url.searchParams.get("next"));
  const isRecovery = type === "recovery" || next.startsWith("/restablecer");
  const origin = appOrigin(request, url);

  if (errorParam) {
    const target = isRecovery ? "/recuperar" : "/entrar";
    return NextResponse.redirect(new URL(`${target}?error=enlace-invalido`, origin));
  }

  const supabase = await createClient();

  if (token_hash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type: type as EmailOtpType,
      token_hash,
    });
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  const target = isRecovery ? "/recuperar" : "/entrar";
  return NextResponse.redirect(new URL(`${target}?error=enlace-invalido`, origin));
}
