"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Copy,
  Crown,
  Mail,
  Search,
  Share2,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { ConfirmDialog, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/primitives";
import { kinshipLabel } from "@/lib/genealogy";
import type { Family, FamilyInvite, FamilyMember, Person, Profile, Relationship } from "@/lib/types";
import { cn, displayName, formatShortDate } from "@/lib/utils";

type MemberWithProfile = FamilyMember & { profile?: Profile };

export function FamilyDirectory({
  family,
  role,
  userId,
  meId,
  people,
  relationships,
  members,
  invites,
}: {
  family: Family;
  role: "admin" | "member";
  userId: string;
  meId: string | null;
  people: Person[];
  relationships: Relationship[];
  members: MemberWithProfile[];
  invites: FamilyInvite[];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<FamilyInvite | null>(null);

  const isAdmin = role === "admin";
  // El origen solo existe en el navegador: se calcula tras montar para evitar desajustes de hidratación
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const inviteLink = `${origin}/bienvenida?codigo=${family.invite_code}`;

  const normalized = query.trim().toLowerCase();
  const filtered = people.filter((p) =>
    !normalized
      ? true
      : `${p.first_name} ${p.last_name ?? ""} ${p.nickname ?? ""} ${p.city ?? ""}`.toLowerCase().includes(normalized),
  );

  async function copy(text: string, kind: "code" | "link") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      toast.success(kind === "code" ? "Código copiado" : "Enlace copiado");
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("No se pudo copiar. Selecciónalo manualmente.");
    }
  }

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Únete a ${family.name} en Raíces`,
          text: `Te invito a nuestro espacio privado de familia en Raíces. Usa este código: ${family.invite_code}`,
          url: inviteLink,
        });
        return;
      } catch {
        // el usuario canceló: seguimos con las opciones manuales
      }
    }
    await copy(inviteLink, "link");
  }

  async function createEmailInvite(e: React.FormEvent) {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      toast.error("Escribe un correo válido");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("family_invites").insert({
      family_id: family.id,
      email,
      role: "member",
      invited_by: userId,
      expires_at: new Date(Date.now() + 30 * 86400000).toISOString(),
    });
    setBusy(false);
    if (error) {
      toast.error("No se pudo crear la invitación", { description: error.message });
      return;
    }
    setInviteEmail("");
    toast.success("Invitación creada", {
      description: "Comparte el código con esa persona por el medio que prefieras.",
    });
    router.refresh();
  }

  async function revokeInvite(invite: FamilyInvite) {
    const { error } = await supabase.from("family_invites").delete().eq("id", invite.id);
    setRemoving(null);
    if (error) {
      toast.error("No se pudo revocar la invitación");
      return;
    }
    toast.success("Invitación revocada");
    router.refresh();
  }

  async function changeRole(member: MemberWithProfile, newRole: "admin" | "member") {
    const { error } = await supabase.from("family_members").update({ role: newRole }).eq("family_id", family.id).eq("user_id", member.user_id);
    if (error) {
      toast.error("No se pudo cambiar el rol", { description: error.message });
      return;
    }
    toast.success(newRole === "admin" ? "Ahora es administrador/a" : "Ahora es miembro");
    router.refresh();
  }

  return (
    <div className="space-y-10">
      {/* Invitaciones (solo administradores) */}
      {isAdmin && (
        <section className="relative overflow-hidden rounded-[2rem] bg-forest p-6 text-cream sm:p-8">
          <div className="grain pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-sage">Invitar a la familia</p>
              <h2 className="mt-3 font-serif text-[1.9rem] leading-tight text-cream">
                Comparte este código con quien quieras.
              </h2>
              <p className="mt-2 max-w-md text-[14px] leading-relaxed text-cream/75">
                Cada persona decidirá después cómo quiere aparecer en el árbol. Puedes cambiar el código
                cuando quieras o crear invitaciones individuales.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => copy(family.invite_code, "code")}
                  className="group inline-flex items-center gap-3 rounded-2xl border border-cream/25 bg-cream/10 px-5 py-3.5 font-mono text-[1.55rem] tracking-[0.3em] text-cream transition-colors hover:bg-cream/15"
                  aria-label={`Copiar código ${family.invite_code}`}
                >
                  {family.invite_code}
                  {copied === "code" ? <Check className="h-4 w-4 text-sage" aria-hidden /> : <Copy className="h-4 w-4 text-sage" aria-hidden />}
                </button>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={share}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-cream px-4 text-[13px] font-medium text-forest transition-colors hover:bg-white"
                  >
                    <Share2 className="h-4 w-4" aria-hidden /> Compartir invitación
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`Únete a nuestra familia en Raíces. Entra en ${inviteLink} y usa el código ${family.invite_code}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-cream/25 px-4 text-[13px] font-medium text-cream transition-colors hover:bg-cream/10"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`mailto:?subject=${encodeURIComponent(`Te invito a ${family.name} en Raíces`)}&body=${encodeURIComponent(`Hola,\n\nTe invito a nuestro espacio privado de familia en Raíces.\n\n1. Entra en ${inviteLink}\n2. Crea tu cuenta o inicia sesión.\n3. Escribe el código: ${family.invite_code}\n\nPuedes elegir cómo quieres aparecer: con perfil completo, con foto y nombre, solo con tu nombre, o no aparecer.\n\nUn abrazo.`)}`}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-cream/25 px-4 text-[13px] font-medium text-cream transition-colors hover:bg-cream/10"
                  >
                    <Mail className="h-4 w-4" aria-hidden /> Correo
                  </a>
                </div>
              </div>
              <p className="mt-3 text-[12px] text-cream/60">
                Enlace: <span className="break-all text-cream/80">{inviteLink}</span>
              </p>
            </div>

            <div className="rounded-[1.5rem] bg-cream/10 p-5">
              <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-sage">Invitación individual (opcional)</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-cream/70">
                Crea un código de un solo uso asociado a un correo. Raíces no envía correos automáticamente:
                comparte el código con esa persona.
              </p>
              <form onSubmit={createEmailInvite} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="su@correo.com"
                  aria-label="Correo de la persona invitada"
                  className="h-11 flex-1 rounded-xl border border-cream/25 bg-cream/10 px-3.5 text-[14px] text-cream placeholder:text-cream/45 focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage/20"
                />
                <Button type="submit" variant="secondary" size="md" loading={busy} className="shrink-0">
                  Crear invitación
                </Button>
              </form>

              {invites.filter((i) => !i.accepted_at).length > 0 && (
                <ul className="mt-4 space-y-2">
                  {invites
                    .filter((i) => !i.accepted_at)
                    .map((inv) => (
                      <li key={inv.id} className="flex items-center justify-between gap-2 rounded-xl bg-cream/10 px-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] text-cream/90">{inv.email ?? "Invitación abierta"}</p>
                          <p className="font-mono text-[11.5px] tracking-[0.18em] text-sage">{inv.code}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => copy(inv.code, "code")} className="grid h-8 w-8 place-items-center rounded-full text-cream/70 hover:bg-cream/15 hover:text-cream" aria-label="Copiar código de la invitación">
                            <Copy className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <button type="button" onClick={() => setRemoving(inv)} className="grid h-8 w-8 place-items-center rounded-full text-cream/70 hover:bg-cream/15 hover:text-cream" aria-label="Revocar invitación">
                            <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          </button>
                        </div>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Cuentas de la familia */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="kicker">Cuentas activas</p>
            <h2 className="mt-1.5 font-serif text-[1.6rem] text-ink">{members.length} {members.length === 1 ? "persona" : "personas"} con acceso</h2>
          </div>
        </div>
        <ul className="divide-y divide-line overflow-hidden rounded-[1.75rem] border border-line bg-white">
          {members.map((m) => {
            const person = people.find((p) => p.user_id === m.user_id);
            const isMe = m.user_id === userId;
            return (
              <li key={m.user_id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
                <Avatar name={person ? displayName(person) : m.profile?.display_name ?? "Familiar"} src={person?.avatar_url ?? null} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-ink">
                    {person ? displayName(person) : m.profile?.display_name ?? "Familiar"}{" "}
                    {isMe && <span className="font-normal text-stone">(tú)</span>}
                  </p>
                  <p className="truncate text-[12px] text-stone">{m.profile?.email ?? "—"}</p>
                </div>
                {isAdmin && !isMe ? (
                  <Select value={m.role} onValueChange={(v) => changeRole(m, v as "admin" | "member")}>
                    <SelectTrigger className="h-9 w-[132px] rounded-full text-[12.5px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Administra</SelectItem>
                      <SelectItem value="member">Miembro</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <Badge variant={m.role === "admin" ? "forest" : "sand"}>
                    {m.role === "admin" && <Crown className="h-3 w-3" aria-hidden />}
                    {m.role === "admin" ? "Administra" : "Miembro"}
                  </Badge>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-[12.5px] leading-relaxed text-stone">
          Un administrador puede invitar y gestionar roles, pero <strong className="font-medium text-ink/80">nunca</strong> cambiar
          la privacidad ni los datos de otra persona.
        </p>
      </section>

      {/* Directorio del árbol */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="kicker">Directorio familiar</p>
            <h2 className="mt-1.5 font-serif text-[1.6rem] text-ink">Todas las personas del árbol</h2>
          </div>
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o ciudad…"
              aria-label="Buscar en el directorio familiar"
              className="h-10 w-full rounded-full border border-line bg-white pl-10 pr-4 text-[13.5px] text-ink placeholder:text-stone/60 focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage/15"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-sand-deep px-4 py-8 text-center text-[13.5px] text-stone">
            No hay nadie que coincida con esa búsqueda.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p) => {
              const hidden = p.participation === "none" || p.first_name === "Perfil reservado";
              const kin = kinshipLabel(meId, p.id, people, relationships);
              return (
                <Link
                  key={p.id}
                  href={`/app/arbol/${p.id}`}
                  className="group flex items-center gap-3.5 rounded-[1.5rem] border border-line bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-sage"
                >
                  {hidden ? (
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-sand text-stone">
                      <UserX className="h-5 w-5" aria-hidden />
                    </span>
                  ) : (
                    <Avatar name={displayName(p)} src={p.avatar_url} size="md" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate font-serif text-[1.1rem] leading-tight", hidden ? "text-stone" : "text-ink")}>
                      {hidden ? "Perfil reservado" : displayName(p)}
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] text-stone">
                      {hidden ? "Prefiere no participar" : [kin, p.city].filter(Boolean).join(" · ")}
                    </span>
                    <span className="mt-1.5 flex items-center gap-1.5">
                      {p.user_id ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-forest">
                          <UserCheck className="h-3 w-3" aria-hidden /> Tiene cuenta
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-stone/80">
                          <Users className="h-3 w-3" aria-hidden /> Solo en el árbol
                        </span>
                      )}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-stone transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(v) => !v && setRemoving(null)}
        title="¿Revocar esta invitación?"
        description={`El código ${removing?.code ?? ""} dejará de funcionar para unirse a la familia.`}
        confirmLabel="Revocar"
        destructive
        onConfirm={() => removing && revokeInvite(removing)}
      />
    </div>
  );
}
