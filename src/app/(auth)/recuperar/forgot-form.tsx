"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { requestPasswordResetAction, type AuthState } from "@/app/(auth)/actions";

const initialState: AuthState = {};

export function ForgotForm({
  errorBanner,
  showLocalMailbox,
}: {
  errorBanner?: string;
  showLocalMailbox?: boolean;
}) {
  const [state, formAction, pending] = useActionState(requestPasswordResetAction, initialState);
  return (
    <div className="animate-rise">
      <Link href="/entrar" className="inline-flex items-center gap-1.5 text-[13px] text-stone hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Volver a entrar
      </Link>
      <p className="kicker mt-6">Sin agobios</p>
      <h1 className="mt-3 font-serif text-[2.3rem] leading-[1.05] text-ink">Recuperar tu contraseña</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-stone">
        Dinos tu correo y te enviaremos un enlace para elegir una contraseña nueva.
      </p>
      <form action={formAction} className="mt-7 space-y-5">
        {errorBanner && !state.error && !state.message && (
          <p role="alert" className="flex items-start gap-2 rounded-2xl border border-[#e5c9c2] bg-[#fbf1ee] px-4 py-3 text-[13.5px] leading-relaxed text-[#8c463c]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {errorBanner}
          </p>
        )}
        {state.error && (
          <p role="alert" className="flex items-start gap-2 rounded-2xl border border-[#e5c9c2] bg-[#fbf1ee] px-4 py-3 text-[13.5px] text-[#8c463c]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {state.error}
          </p>
        )}
        {state.message && (
          <p role="status" className="flex items-start gap-2 rounded-2xl border border-sage bg-sage-mist px-4 py-3 text-[13.5px] leading-relaxed text-forest-ink">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {state.message}
          </p>
        )}
        <Field label="Correo electrónico" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required placeholder="tu@correo.com" />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          Enviarme el enlace
        </Button>
      </form>
      {showLocalMailbox && (
        <div className="mt-6 rounded-2xl border border-dashed border-sage bg-sage-mist/60 px-4 py-3 text-[13px] leading-relaxed text-forest-ink">
          <p className="font-medium">Buzón local de pruebas</p>
          <p className="mt-1">
            En este entorno no se envían correos a internet: los mensajes de RAÍCES llegan al buzón local Mailpit.
          </p>
          <a
            href="http://127.0.0.1:54324"
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-block font-medium text-forest underline underline-offset-4"
          >
            Abrir el buzón local (http://127.0.0.1:54324)
          </a>
        </div>
      )}
    </div>
  );
}
