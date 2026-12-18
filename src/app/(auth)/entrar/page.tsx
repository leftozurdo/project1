import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; aviso?: string }>;
}) {
  const { next, error, aviso } = await searchParams;
  const showDemo = process.env.NEXT_PUBLIC_SHOW_DEMO_HINT === "true";
  const errorBanner =
    error === "enlace-invalido"
      ? "El enlace que has abierto no es válido o ha caducado (los enlaces sirven una sola vez y caducan en 1 hora). Pide uno nuevo desde «¿Olvidaste tu contraseña?»."
      : error
        ? "No hemos podido completar esa acción. Vuelve a intentarlo."
        : undefined;
  const notice = aviso === "sesion-cerrada" ? "Has cerrado sesión correctamente." : undefined;
  return <LoginForm next={next} showDemo={showDemo} errorBanner={errorBanner} notice={notice} />;
}
