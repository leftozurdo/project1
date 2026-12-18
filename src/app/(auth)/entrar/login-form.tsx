"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { signInAction, type AuthState } from "@/app/(auth)/actions";

const initialState: AuthState = {};

export function LoginForm({
  next,
  showDemo,
  errorBanner,
  notice,
}: {
  next?: string;
  showDemo?: boolean;
  errorBanner?: string;
  notice?: string;
}) {
  const [state, formAction, pending] = useActionState(signInAction, initialState);

  return (
    <div className="animate-rise">
      <p className="kicker">Qué alegría verte</p>
      <h1 className="mt-3 font-serif text-[2.4rem] leading-[1.05] text-ink">Entrar en tu familia</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-stone">
        Escribe tu correo y tu contraseña para volver a vuestro espacio.
      </p>

      <form action={formAction} className="mt-8 space-y-5">
        {next && <input type="hidden" name="next" value={next} />}
        {errorBanner && !state.error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-[#e5c9c2] bg-[#fbf1ee] px-4 py-3 text-[13.5px] leading-relaxed text-[#8c463c]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {errorBanner}
          </div>
        )}
        {notice && !state.error && !errorBanner && (
          <p
            role="status"
            className="rounded-2xl border border-sage bg-sage-mist px-4 py-3 text-[13.5px] leading-relaxed text-forest-ink"
          >
            {notice}
          </p>
        )}
        {state.error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-[#e5c9c2] bg-[#fbf1ee] px-4 py-3 text-[13.5px] leading-relaxed text-[#8c463c]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {state.error}
          </div>
        )}
        <Field label="Correo electrónico" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required placeholder="tu@correo.com" />
        </Field>
        <Field label="Contraseña" htmlFor="password">
          <Input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Tu contraseña" />
        </Field>
        <div className="flex justify-end">
          <Link href="/recuperar" className="text-[13px] font-medium text-forest underline-offset-4 hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          Entrar
        </Button>
      </form>

      {showDemo && (
        <div className="mt-6 rounded-2xl border border-dashed border-sage bg-sage-mist/60 px-4 py-3 text-[13px] leading-relaxed text-forest-ink">
          <p className="font-medium">Acceso de demostración</p>
          <p className="mt-1">
            Correo: <code className="rounded bg-white px-1.5 py-0.5">demo@raices.app</code> · Contraseña:{" "}
            <code className="rounded bg-white px-1.5 py-0.5">raices-demo</code>
          </p>
          <p className="mt-1 text-forest/80">La familia Herrera está cargada con cuatro generaciones de ejemplo.</p>
        </div>
      )}

      <p className="mt-8 text-center text-[14px] text-stone">
        ¿Aún no tienes cuenta?{" "}
        <Link
          href={next ? `/registro?next=${encodeURIComponent(next)}` : "/registro"}
          className="font-medium text-forest underline-offset-4 hover:underline"
        >
          Crear la de tu familia
        </Link>
      </p>
    </div>
  );
}
