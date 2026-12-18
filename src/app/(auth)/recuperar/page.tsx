import type { Metadata } from "next";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default async function ForgotPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const errorBanner =
    error === "enlace-invalido"
      ? "El enlace para cambiar la contraseña no es válido, ya se ha usado o ha caducado. Escribe tu correo y te enviamos uno nuevo."
      : undefined;
  const showLocalMailbox = process.env.NEXT_PUBLIC_SHOW_DEMO_HINT === "true";
  return <ForgotForm errorBanner={errorBanner} showLocalMailbox={showLocalMailbox} />;
}
