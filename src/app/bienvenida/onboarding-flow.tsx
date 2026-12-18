"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  HeartHandshake,
  KeyRound,
  Loader2,
  Plus,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Logo } from "@/components/brand";
import { PARTICIPATION_OPTIONS } from "@/lib/constants";
import type { Participation } from "@/lib/types";
import { cn } from "@/lib/utils";

type Mode = "choice" | "create" | "join" | "claim" | "participation";
type PersonLite = { id: string; first_name: string; last_name: string | null; birth_date: string | null; user_id: string | null };

export function OnboardingFlow({
  userId,
  firstName,
  initialCode,
  initialFamily,
}: {
  userId: string;
  firstName: string;
  initialCode?: string | null;
  /** Ya se unió a una familia (p. ej. aceptó una invitación): arranca en el paso de elegir ficha */
  initialFamily?: { id: string; name: string; unclaimed: PersonLite[] } | null;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [mode, setMode] = useState<Mode>(initialFamily ? "claim" : initialCode ? "join" : "choice");
  const [familyName, setFamilyName] = useState("");
  const [joinedFamilyName] = useState(initialFamily?.name ?? null);
  const [joinCode, setJoinCode] = useState((initialCode ?? "").toUpperCase().slice(0, 12));
  const [familyId, setFamilyId] = useState<string | null>(initialFamily?.id ?? null);
  const [personId, setPersonId] = useState<string | null>(null);
  const [unclaimed, setUnclaimed] = useState<PersonLite[]>(initialFamily?.unclaimed ?? []);
  const [participation, setParticipation] = useState<Participation>("full");
  const [busy, setBusy] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (familyName.trim().length < 2) {
      setError("Ponle un nombre a tu familia (por ejemplo, «Familia García»).");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("create_family", { p_name: familyName.trim() });
    if (error || !data) {
      setBusy(false);
      setError(error?.message ?? "No hemos podido crear la familia. Inténtalo de nuevo.");
      return;
    }
    const fid = data as string;
    const { data: me } = await supabase.from("people_visible").select("id").eq("family_id", fid).eq("user_id", userId).maybeSingle();
    setBusy(false);
    setFamilyId(fid);
    setPersonId(me?.id ?? null);
    setMode("participation");
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      setError("Escribe el código que te ha compartido tu familia.");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("join_family", { p_code: code });
    if (error || !data) {
      setBusy(false);
      setError(error?.message ?? "El código no es válido. Revísalo e inténtalo otra vez.");
      return;
    }
    const fid = data as string;
    setFamilyId(fid);
    const { data: people } = await supabase
      .from("people_visible")
      .select("id, first_name, last_name, birth_date, user_id")
      .eq("family_id", fid)
      .is("user_id", null)
      .order("first_name");
    setUnclaimed((people ?? []) as PersonLite[]);
    setBusy(false);
    setMode("claim");
  }

  async function handleClaim(selected: PersonLite | "new") {
    setError(null);
    setBusy(true);
    if (selected === "new") {
      // ¿Ya tengo ficha en esta familia por un join anterior?
      const { data: existing } = await supabase.from("people_visible").select("id").eq("family_id", familyId!).eq("user_id", userId).maybeSingle();
      if (existing?.id) {
        setBusy(false);
        setPersonId(existing.id);
        setMode("participation");
        return;
      }
      const { data, error } = await supabase
        .from("people")
        .insert({ family_id: familyId, user_id: userId, first_name: firstName || "Yo", created_by: userId, participation: "full", allow_messages: true })
        .select("id")
        .single();
      if (error || !data) {
        setBusy(false);
        setError(error?.message ?? "No hemos podido crear tu ficha.");
        return;
      }
      setPersonId(data.id);
    } else {
      const { error } = await supabase.rpc("claim_person", { p_person: selected.id });
      if (error) {
        setBusy(false);
        setError(error.message);
        return;
      }
      setPersonId(selected.id);
    }
    setBusy(false);
    setMode("participation");
  }

  async function handleParticipation() {
    setError(null);
    if (personId) {
      setBusy(true);
      const patch: Record<string, unknown> = { participation };
      if (participation === "full") Object.assign(patch, { allow_messages: true, show_avatar: true, show_last_name: true });
      if (participation === "photo_name") Object.assign(patch, { show_avatar: true, show_last_name: false, allow_messages: false });
      if (participation === "name_only") Object.assign(patch, { show_avatar: false, show_last_name: false, allow_messages: false });
      if (participation === "none") Object.assign(patch, { show_avatar: false, show_last_name: false, allow_messages: false });
      const { error } = await supabase.from("people").update(patch).eq("id", personId);
      if (error) {
        setBusy(false);
        setError(error.message);
        return;
      }
    }
    toast.success("Todo listo. Bienvenido/a a casa.");
    startTransition(() => {
      router.push("/app");
      router.refresh();
    });
  }

  const stepNumber = mode === "choice" || mode === "create" || mode === "join" ? 1 : mode === "claim" ? 2 : 3;

  return (
    <div className="relative min-h-dvh overflow-hidden bg-cream">
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sage-light/70 blur-sm" aria-hidden />
      <div className="pointer-events-none absolute -left-20 bottom-0 h-64 w-64 rounded-full border border-sage/40" aria-hidden />

      <div className="relative mx-auto flex min-h-dvh max-w-2xl flex-col px-5 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="text-[12px] uppercase tracking-[0.18em] text-stone">Paso {stepNumber} de 3</span>
        </div>

        <div className="flex flex-1 items-center py-10">
          <div className="w-full">
            {mode === "choice" && (
              <div className="animate-rise">
                <p className="kicker">Hola, {firstName || "bienvenido/a"}</p>
                <h1 className="mt-3 font-serif text-[2.3rem] leading-[1.06] text-ink sm:text-[2.8rem]">
                  ¿Creamos vuestro espacio o te unes a una familia?
                </h1>
                <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-stone">
                  Si eres la primera persona de tu familia en llegar, crea el espacio y después invita
                  a quien quieras. Si alguien ya te ha pasado un código, únete.
                </p>

                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setMode("create")}
                    className="group rounded-[1.75rem] border border-line bg-white p-6 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-sage"
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-sage-mist text-forest">
                      <Plus className="h-5 w-5" aria-hidden />
                    </span>
                    <h2 className="mt-5 font-serif text-[1.45rem] leading-snug text-ink">Crear una familia nueva</h2>
                    <p className="mt-2 text-[14px] leading-relaxed text-stone">
                      Empieza tú. Podrás invitar a tus familiares con un código.
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-forest">
                      Empezar <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode("join")}
                    className="group rounded-[1.75rem] border border-line bg-white p-6 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-sage"
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-sage-mist text-forest">
                      <KeyRound className="h-5 w-5" aria-hidden />
                    </span>
                    <h2 className="mt-5 font-serif text-[1.45rem] leading-snug text-ink">Tengo un código de invitación</h2>
                    <p className="mt-2 text-[14px] leading-relaxed text-stone">
                      Alguien de tu familia ya creó el espacio y te ha invitado.
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-forest">
                      Unirme <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </button>
                </div>
              </div>
            )}

            {mode === "create" && (
              <form onSubmit={handleCreate} className="animate-rise max-w-lg">
                <button type="button" onClick={() => setMode("choice")} className="inline-flex items-center gap-1.5 text-[13px] text-stone hover:text-ink">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Atrás
                </button>
                <p className="kicker mt-6">Vuestro rincón</p>
                <h1 className="mt-3 font-serif text-[2.3rem] leading-[1.06] text-ink">¿Cómo se llama tu familia?</h1>
                <p className="mt-3 text-[15px] leading-relaxed text-stone">
                  Puedes cambiarlo más adelante. Por ejemplo: «Familia García», «Los de la casa del pueblo».
                </p>
                <div className="mt-7 space-y-5">
                  <Field label="Nombre de la familia" htmlFor="family-name">
                    <Input
                      id="family-name"
                      autoFocus
                      value={familyName}
                      onChange={(e) => setFamilyName(e.target.value)}
                      placeholder="Familia Herrera"
                      maxLength={80}
                    />
                  </Field>
                  {error && <p role="alert" className="text-[13.5px] text-[#8c463c]">{error}</p>}
                  <Button type="submit" size="lg" loading={busy}>
                    Crear nuestra familia <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </form>
            )}

            {mode === "join" && (
              <form onSubmit={handleJoin} className="animate-rise max-w-lg">
                <button type="button" onClick={() => setMode("choice")} className="inline-flex items-center gap-1.5 text-[13px] text-stone hover:text-ink">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Atrás
                </button>
                <p className="kicker mt-6">Te estaban esperando</p>
                <h1 className="mt-3 font-serif text-[2.3rem] leading-[1.06] text-ink">Escribe tu código de invitación</h1>
                <p className="mt-3 text-[15px] leading-relaxed text-stone">
                  Es el código de 8 letras y números que te ha compartido tu familia.
                </p>
                <div className="mt-7 space-y-5">
                  <Field label="Código" htmlFor="join-code">
                    <Input
                      id="join-code"
                      autoFocus
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="ABCD2345"
                      maxLength={12}
                      className="font-mono text-lg uppercase tracking-[0.28em]"
                    />
                  </Field>
                  {error && <p role="alert" className="text-[13.5px] text-[#8c463c]">{error}</p>}
                  <Button type="submit" size="lg" loading={busy}>
                    Unirme a mi familia <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </form>
            )}

            {mode === "claim" && (
              <div className="animate-rise">
                <p className="kicker">Qué ilusión</p>
                <h1 className="mt-3 font-serif text-[2.2rem] leading-[1.08] text-ink sm:text-[2.6rem]">
                  ¿Eres tú alguna de estas personas?
                </h1>
                <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-stone">
                  {joinedFamilyName
                    ? `Ya formas parte de «${joinedFamilyName}». Seguramente alguien ya te incluyó en el árbol: si te reconoces, elige tu ficha. Si no, crea una nueva.`
                    : "Seguramente alguien ya te incluyó en el árbol familiar. Si te reconoces, elige tu ficha para gestionar tu perfil y tu privacidad. Si no, crea una nueva."}
                </p>

                <div className="mt-7 space-y-2.5">
                  {unclaimed.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={busy}
                      onClick={() => handleClaim(p)}
                      className="flex w-full items-center justify-between gap-4 rounded-2xl border border-line bg-white px-5 py-4 text-left transition-all hover:border-sage disabled:opacity-60"
                    >
                      <span className="flex items-center gap-3.5">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-sage-light font-serif text-[15px] text-forest-ink">
                          {p.first_name.slice(0, 1).toUpperCase()}
                        </span>
                        <span>
                          <span className="block font-medium text-ink">{p.first_name} {p.last_name ?? ""}</span>
                          <span className="block text-[12.5px] text-stone">{p.birth_date ? `Nacimiento: ${p.birth_date.slice(0, 4)}` : "Sin fecha de nacimiento"}</span>
                        </span>
                      </span>
                      <span className="text-[13px] font-medium text-forest">Soy yo</span>
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleClaim("new")}
                    className="flex w-full items-center gap-3.5 rounded-2xl border border-dashed border-sage bg-sage-mist/50 px-5 py-4 text-left transition-colors hover:bg-sage-mist disabled:opacity-60"
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-forest">
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <UserPlus className="h-4.5 w-4.5" aria-hidden />}
                    </span>
                    <span>
                      <span className="block font-medium text-ink">No soy ninguna de estas personas</span>
                      <span className="block text-[12.5px] text-stone">Crear mi propia ficha en el árbol</span>
                    </span>
                  </button>
                  {error && <p role="alert" className="pt-2 text-[13.5px] text-[#8c463c]">{error}</p>}
                </div>
              </div>
            )}

            {mode === "participation" && (
              <div className="animate-rise">
                <p className="kicker">Tú decides</p>
                <h1 className="mt-3 font-serif text-[2.2rem] leading-[1.08] text-ink sm:text-[2.6rem]">
                  ¿Cómo quieres aparecer en la familia?
                </h1>
                <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-stone">
                  Elige lo que te resulte cómodo. No hay una opción mejor que otra, y podrás cambiarla
                  cuando quieras desde «Configuración y privacidad».
                </p>

                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {PARTICIPATION_OPTIONS.map((opt) => {
                    const active = participation === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setParticipation(opt.value)}
                        aria-pressed={active}
                        className={cn(
                          "rounded-[1.5rem] border p-5 text-left transition-all",
                          active
                            ? "border-forest bg-forest text-cream shadow-lift"
                            : "border-line bg-white text-ink hover:border-sage",
                        )}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className={cn("font-serif text-[1.25rem] leading-snug", active ? "text-cream" : "text-ink")}>
                            {opt.title}
                          </span>
                          <span
                            className={cn(
                              "grid h-5 w-5 shrink-0 place-items-center rounded-full border",
                              active ? "border-cream bg-cream text-forest" : "border-sand-deep",
                            )}
                            aria-hidden
                          >
                            {active && <Check className="h-3 w-3" />}
                          </span>
                        </span>
                        <span className={cn("mt-2 block text-[13px] leading-relaxed", active ? "text-cream/80" : "text-stone")}>
                          {opt.detail}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {error && <p role="alert" className="mt-4 text-[13.5px] text-[#8c463c]">{error}</p>}

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button type="button" size="lg" onClick={handleParticipation} loading={busy || pending}>
                    Entrar en Raíces <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                  <p className="inline-flex items-center gap-2 text-[12.5px] text-stone">
                    <Sparkles className="h-3.5 w-3.5 text-sage" aria-hidden />
                    Podrás invitar a tu familia en el siguiente paso.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 pb-2 text-[12px] text-stone">
          <Users className="h-3.5 w-3.5" aria-hidden />
          <span>Participación voluntaria · Tú decides qué compartes</span>
          <HeartHandshake className="h-3.5 w-3.5 text-sage" aria-hidden />
        </div>
      </div>
    </div>
  );
}
