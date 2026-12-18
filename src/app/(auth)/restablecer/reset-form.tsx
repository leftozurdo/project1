"use client";

import { useActionState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { updatePasswordAction, type AuthState } from "@/app/(auth)/actions";

const initialState: AuthState = {};

export function ResetForm() {
  const [state, formAction, pending] = useActionState(updatePasswordAction, initialState);
  return (
    <div className="animate-rise">
      <p className="kicker">Casi listo</p>
      <h1 className="mt-3 font-serif text-[2.3rem] leading-[1.05] text-ink">Elige una contraseña nueva</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-stone">
        Elige algo que recuerdes con facilidad y que nadie más utilice.
      </p>
      <form action={formAction} className="mt-7 space-y-4">
        {state.error && (
          <p role="alert" className="flex items-start gap-2 rounded-2xl border border-[#e5c9c2] bg-[#fbf1ee] px-4 py-3 text-[13.5px] text-[#8c463c]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {state.error}
          </p>
        )}
        <Field label="Contraseña nueva" htmlFor="password" hint="Al menos 8 caracteres.">
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Field label="Repítela" htmlFor="confirm">
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          Guardar contraseña
        </Button>
      </form>
    </div>
  );
}
