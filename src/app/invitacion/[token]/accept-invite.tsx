"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export function AcceptInvite({ token, familyName }: { token: string; familyName: string }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secondaryFamily, setSecondaryFamily] = useState(false);

  async function accept() {
    setBusy(true);
    setError(null);
    const { data, error: rpcError } = await supabase.rpc("accept_family_invite", { p_token: token });
    if (rpcError || !data) {
      setBusy(false);
      setError(rpcError?.message ?? "No se pudo aceptar la invitación. Inténtalo de nuevo.");
      return;
    }
    const familyId = data as string;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: memberships } = await supabase
      .from("family_members")
      .select("family_id, joined_at")
      .eq("user_id", user?.id ?? "")
      .order("joined_at", { ascending: true });
    const firstFamily = ((memberships as { family_id: string }[] | null) ?? [])[0]?.family_id;

    if (firstFamily === familyId) {
      // Familia activa = la que acaba de aceptar: seguimos con la elección de ficha y participación
      router.push("/bienvenida?recien=1");
      router.refresh();
      return;
    }
    // Ya pertenecía a otra familia (que sigue siendo su espacio activo)
    setBusy(false);
    setSecondaryFamily(true);
  }

  if (secondaryFamily) {
    return (
      <div className="rounded-2xl border border-sage bg-sage-mist/70 p-4 text-[13.5px] leading-relaxed text-forest-ink">
        <p className="inline-flex items-center gap-2 font-medium">
          <CheckCircle2 className="h-4 w-4 text-forest" aria-hidden /> Ya formas parte de {familyName}
        </p>
        <p className="mt-1.5">
          Como ya tienes tu propio espacio familiar activo, tu familia principal no cambia. Si quieres que {familyName}{" "}
          sea tu familia activa, pide a un administrador que lo ajuste.
        </p>
        <Link
          href="/app"
          className="mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-forest px-4 text-[13px] font-medium text-cream transition-colors hover:bg-forest-deep"
        >
          Ir a mi familia <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#e5c9c2] bg-[#fbf1ee] px-4 py-3 text-[13.5px] leading-relaxed text-[#8c463c]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {error}
        </div>
      )}
      <Button type="button" size="lg" className="w-full" onClick={accept} loading={busy}>
        Unirme a {familyName} <ArrowRight className="h-4 w-4" aria-hidden />
      </Button>
      <p className="text-center text-[12.5px] leading-relaxed text-stone">
        Después podrás indicar si ya tenías ficha en el árbol y cómo quieres aparecer.
      </p>
    </div>
  );
}
