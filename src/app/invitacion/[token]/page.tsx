import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, HeartHandshake, LinkIcon, ShieldCheck, UserPlus } from "lucide-react";
import { Logo } from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import { AcceptInvite } from "./accept-invite";

export const metadata: Metadata = { title: "Invitación a la familia" };

type InviteStatus = "valid" | "expired" | "revoked" | "accepted";
type InvitePreview = {
  family_name: string | null;
  inviter_name: string | null;
  role: "admin" | "member";
  expires_at: string | null;
  status: InviteStatus;
};

function formatExpiry(value: string | null) {
  if (!value) return null;
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" }).format(new Date(value));
}

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const [{ data: previewRows }, { data: userData }] = await Promise.all([
    supabase.rpc("get_invite_preview", { p_token: token }),
    supabase.auth.getUser(),
  ]);
  const user = userData.user;
  const preview = ((previewRows as InvitePreview[] | null) ?? [])[0] ?? null;
  const status: InviteStatus | "not_found" = preview?.status ?? "not_found";
  // Si el RPC no devolvió fila (token inexistente) el estado válido para mostrar es "not_found"
  const failure: Exclude<InviteStatus, "valid"> | "not_found" = status === "valid" ? "not_found" : status;
  const isLoggedIn = !!user;
  const nextPath = `/invitacion/${token}`;
  const expires = formatExpiry(preview?.expires_at ?? null);

  return (
    <main className="relative min-h-dvh overflow-hidden bg-cream">
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sage-light/70 blur-sm" aria-hidden />
      <div className="pointer-events-none absolute -left-20 bottom-0 h-64 w-64 rounded-full border border-sage/40" aria-hidden />

      <div className="relative mx-auto flex min-h-dvh max-w-xl flex-col px-5 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/" className="text-[12.5px] text-stone transition-colors hover:text-ink">
            Ir a la portada
          </Link>
        </div>

        <div className="flex flex-1 items-center py-10">
          <section className="w-full animate-rise rounded-[2rem] border border-line bg-white p-7 shadow-soft sm:p-9">
            {status === "valid" && preview ? (
              <>
                <div className="mb-5 flex items-center -space-x-3">
                  {["lucia", "carlos", "carmen", "olivia"].map((k) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={k}
                      src={`/avatars/${k}.svg`}
                      alt=""
                      className="h-11 w-11 rounded-full bg-cream ring-[3px] ring-white"
                      aria-hidden
                    />
                  ))}
                  <span className="pl-5 text-[12px] text-stone">Una familia, muchas historias</span>
                </div>
                <p className="kicker inline-flex items-center gap-2">
                  <LinkIcon className="h-3.5 w-3.5" aria-hidden /> Invitación privada
                </p>
                <h1 className="mt-3 font-serif text-[2.25rem] leading-[1.06] text-ink sm:text-[2.5rem]">
                  Te invitan a {preview.family_name}
                </h1>
                <p className="mt-3 text-[15px] leading-relaxed text-stone">
                  <strong className="font-medium text-ink">{preview.inviter_name ?? "Un familiar"}</strong> te ha abierto
                  la puerta de su espacio privado en Raíces, el lugar donde vuestra familia guarda su historia.
                </p>

                <ul className="mt-6 space-y-3 rounded-2xl bg-sage-mist/60 p-4 text-[13.5px] leading-relaxed text-forest-ink">
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
                    <span>Es un espacio privado: solo lo ve quien recibe una invitación como esta.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
                    <span>
                      Tú decides cómo quieres aparecer: con perfil completo, solo foto y nombre, solo nombre y
                      parentesco, o no participar. Podrás cambiarlo cuando quieras.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <UserPlus className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
                    <span>
                      Te unirás como {preview.role === "admin" ? "administrador/a" : "miembro"} y podrás elegir si ya
                      tenías ficha en el árbol o crear la tuya.
                    </span>
                  </li>
                </ul>

                {expires && (
                  <p className="mt-4 inline-flex items-center gap-2 text-[12.5px] text-stone">
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden /> Enlace válido hasta el {expires}
                  </p>
                )}

                <div className="mt-7">
                  {isLoggedIn ? (
                    <AcceptInvite token={token} familyName={preview.family_name ?? "la familia"} />
                  ) : (
                    <div className="space-y-3">
                      <Link
                        href={`/registro?next=${encodeURIComponent(nextPath)}`}
                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-forest px-6 text-[14.5px] font-medium text-cream transition-colors hover:bg-forest-deep"
                      >
                        Crear mi cuenta y unirme
                      </Link>
                      <Link
                        href={`/entrar?next=${encodeURIComponent(nextPath)}`}
                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-white px-6 text-[14.5px] font-medium text-ink transition-colors hover:border-sage"
                      >
                        Ya tengo cuenta: entrar
                      </Link>
                      <p className="pt-1 text-center text-[12.5px] leading-relaxed text-stone">
                        Crear tu cuenta es gratis y solo necesita tu nombre, tu correo y una contraseña.
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="kicker">Invitaciones de Raíces</p>
                <h1 className="mt-3 font-serif text-[2.1rem] leading-[1.08] text-ink">
                  {failure === "expired" && "Esta invitación ha caducado"}
                  {failure === "revoked" && "Esta invitación ha sido revocada"}
                  {failure === "accepted" && "Esta invitación ya se ha utilizado"}
                  {failure === "not_found" && "No encontramos esta invitación"}
                </h1>
                <p className="mt-3 text-[15px] leading-relaxed text-stone">
                  {failure === "expired" &&
                    "Los enlaces de invitación tienen fecha de caducidad por seguridad. Pide a tu familia que te genere uno nuevo desde «Mi familia»."}
                  {failure === "revoked" &&
                    "Quien la creó la ha retirado, así que ya no permite unirse. Si aún deberías entrar, pide a un administrador de tu familia una invitación nueva."}
                  {failure === "accepted" &&
                    "Cada enlace sirve para una sola persona. Si eres tú quien ya se unió, entra en tu cuenta. Si no, pide una invitación nueva."}
                  {failure === "not_found" &&
                    "El enlace puede estar incompleto o no existir. Comprueba que lo has abierto entero o pide una invitación nueva a tu familia."}
                </p>
                <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    href={isLoggedIn ? "/app" : "/entrar"}
                    className="inline-flex h-11 items-center justify-center rounded-full bg-forest px-5 text-[14px] font-medium text-cream transition-colors hover:bg-forest-deep"
                  >
                    {isLoggedIn ? "Ir a mi familia" : "Entrar en mi cuenta"}
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex h-11 items-center justify-center rounded-full border border-line bg-white px-5 text-[14px] font-medium text-ink transition-colors hover:border-sage"
                  >
                    Volver a la portada
                  </Link>
                </div>
              </>
            )}
          </section>
        </div>

        <p className="pb-2 text-center text-[12px] text-stone">
          Participación voluntaria · Cada persona decide qué comparte
        </p>
      </div>
    </main>
  );
}
