"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { signUpAction, type AuthState } from "@/app/(auth)/actions";

const initialState: AuthState = {};

export function SignupForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(signUpAction, initialState);

  return (
    <div className="animate-rise">
      <p className="kicker">Empezamos por ti</p>
      <h1 className="mt-3 font-serif text-[2.4rem] leading-[1.05] text-ink">Crear tu cuenta</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-stone">
        {next?.startsWith("/invitacion/")
          ? "Solo necesitas tu nombre, un correo y una contraseña. Después podrás aceptar la invitación y unirte a tu familia."
          : "Solo necesitas tu nombre, un correo y una contraseña. El siguiente paso será crear vuestra familia o unirte a una que ya exista."}
      </p>

      <form action={formAction} className="mt-7 space-y-4">
        {next && <input type="hidden" name="next" value={next} />}
        {state.error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-[#e5c9c2] bg-[#fbf1ee] px-4 py-3 text-[13.5px] leading-relaxed text-[#8c463c]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {state.error}
          </div>
        )}
        {state.message && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-sage bg-sage-mist px-4 py-3 text-[13.5px] leading-relaxed text-forest-ink"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {state.message}
          </div>
        )}

        <Field label="¿Cómo quieres que te llamemos?" htmlFor="display_name">
          <Input id="display_name" name="display_name" autoComplete="given-name" required placeholder="Tu nombre" maxLength={60} />
        </Field>
        <Field label="Correo electrónico" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required placeholder="tu@correo.com" />
        </Field>
        <Field label="Contraseña" htmlFor="password" hint="Al menos 8 caracteres. Cuanto más larga, mejor.">
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} placeholder="Crea una contraseña" />
        </Field>

        <label className="flex items-start gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-[13px] leading-relaxed text-stone">
          <input
            type="checkbox"
            name="accept"
            required
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-[#526653]"
          />
          <span>
            He leído y acepto la{" "}
            <Link href="/privacidad" target="_blank" className="font-medium text-forest underline underline-offset-2">
              política de privacidad
            </Link>
            . Mis datos solo se comparten dentro de mi familia y puedo cambiarlos o eliminarlos cuando quiera.
          </span>
        </label>

        <Button type="submit" size="lg" className="w-full" loading={pending}>
          Crear mi cuenta
        </Button>
      </form>

      <p className="mt-7 text-center text-[14px] text-stone">
        ¿Ya tienes cuenta?{" "}
        <Link
          href={next ? `/entrar?next=${encodeURIComponent(next)}` : "/entrar"}
          className="font-medium text-forest underline-offset-4 hover:underline"
        >
          Entrar
        </Link>
      </p>
    </div>
  );
}
