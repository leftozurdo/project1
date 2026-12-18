import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default async function ResetPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="animate-rise">
        <p className="kicker">Enlace caducado</p>
        <h1 className="mt-3 font-serif text-[2.3rem] leading-[1.05] text-ink">Este enlace ya no sirve</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-stone">
          Los enlaces para cambiar la contraseña caducan en 1 hora y solo pueden usarse una vez. Pide uno
          nuevo y podrás elegir tu contraseña en el momento.
        </p>
        <div className="mt-7 flex flex-col gap-3">
          <Link
            href="/recuperar"
            className="inline-flex h-12 items-center justify-center rounded-full bg-forest px-6 text-[15px] font-medium text-cream transition-colors hover:bg-forest-ink"
          >
            Pedir un enlace nuevo
          </Link>
          <Link
            href="/entrar"
            className="inline-flex h-11 items-center justify-center text-[14px] font-medium text-forest underline-offset-4 hover:underline"
          >
            Volver a entrar
          </Link>
        </div>
      </div>
    );
  }

  return <ResetForm email={user.email ?? ""} />;
}
