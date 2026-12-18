"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  Check,
  Clock,
  Copy,
  Crown,
  Link2,
  Mail,
  RefreshCw,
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
import { ConfirmDialog, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/primitives";
import { kinshipLabel } from "@/lib/genealogy";
import type { Family, FamilyInvite, FamilyMember, Person, Profile, Relationship } from "@/lib/types";
import { cn, displayName } from "@/lib/utils";

type MemberWithProfile = FamilyMember & { profile?: Profile };
type InviteStatus = "active" | "expired" | "revoked" | "accepted";

const EXPIRY_OPTIONS = [
  { value: "1", label: "1 día" },
  { value: "7", label: "7 días" },
  { value: "14", label: "14 días" },
  { value: "30", label: "30 días" },
];

function inviteStatus(inv: FamilyInvite): InviteStatus {
  if (inv.accepted_at) return "accepted";
  if (inv.expires_at && new Date(inv.expires_at).getTime() <= Date.now()) return "expired";
  if (inv.revoked_at) return "revoked";
  return "active";
}

const STATUS_LABEL: Record<InviteStatus, string> = {
  active: "Activa",
  expired: "Caducada",
  revoked: "Revocada",
  accepted: "Aceptada",
};

function formatDate(value: string | null) {
  if (!value) return "Sin caducidad";
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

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
  const [copied, setCopied] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [expiryDays, setExpiryDays] = useState("14");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ token: string; expires_at: string | null; email: string | null } | null>(null);
  const [removing, setRemoving] = useState<FamilyInvite | null>(null);
  const [confirmRegen, setConfirmRegen] = useState(false);

  const isAdmin = role === "admin";
  // El origen solo existe en el navegador: se calcula tras montar para evitar desajustes de hidratación
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const linkFor = (token: string) => `${origin}/invitacion/${token}`;
  const activeInvites = invites.filter((i) => inviteStatus(i) === "active");
  const activeOpen = activeInvites.find((i) => i.email === null) ?? null;
  const featured = created ?? (activeOpen ? { token: activeOpen.token, expires_at: activeOpen.expires_at, email: activeOpen.email } : null);

  const normalized = query.trim().toLowerCase();
  const filtered = people.filter((p) =>
    !normalized
      ? true
      : `${p.first_name} ${p.last_name ?? ""} ${p.nickname ?? ""} ${p.city ?? ""}`.toLowerCase().includes(normalized),
  );

  function whatsappText(token: string) {
    return (
      `Te invito a ${family.name} en Raíces 🌿\n` +
      "Es nuestro espacio privado de familia para compartir fotos, recuerdos y voces.\n" +
      `Únete aquí: ${linkFor(token)}`
    );
  }

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      toast.success(key === "link" || key.startsWith("invite:") ? "Enlace copiado" : "Código copiado");
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("No se pudo copiar. Selecciónalo manualmente.");
    }
  }

  async function shareInvite(token: string) {
    const url = linkFor(token);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `Únete a ${family.name} en Raíces`, text: whatsappText(token), url });
        return;
      } catch {
        // el usuario canceló: seguimos con las opciones manuales
      }
    }
    await copy(url, "link");
  }

  async function createInvite(e: React.FormEvent) {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      toast.error("Escribe un correo válido o déjalo vacío para crear un enlace abierto.");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("create_family_invite", {
      p_family: family.id,
      p_email: email || null,
      p_expires_days: Number(expiryDays),
    });
    setBusy(false);
    if (error || !data) {
      toast.error("No se pudo crear la invitación", { description: error?.message });
      return;
    }
    const row = (Array.isArray(data) ? data[0] : data) as {
      invite_token: string;
      invite_expires_at: string | null;
      invite_email: string | null;
    };
    setCreated({ token: row.invite_token, expires_at: row.invite_expires_at, email: row.invite_email });
    setInviteEmail("");
    toast.success(email ? "Invitación creada" : "Enlace de invitación listo", {
      description: email
        ? "Compártelo con esa persona por el medio que prefieras."
        : "Compártelo por WhatsApp o copia el enlace.",
    });
    router.refresh();
  }

  async function revokeInvite(invite: FamilyInvite) {
    const { error } = await supabase
      .from("family_invites")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", invite.id);
    setRemoving(null);
    if (error) {
      toast.error("No se pudo revocar la invitación", { description: error.message });
      return;
    }
    if (created?.token === invite.token) setCreated(null);
    toast.success("Invitación revocada", { description: "Ese enlace ya no sirve para unirse." });
    router.refresh();
  }

  async function regenerateCode() {
    const { data, error } = await supabase.rpc("regenerate_family_code", { p_family: family.id });
    setConfirmRegen(false);
    if (error || !data) {
      toast.error("No se pudo cambiar el código", { description: error?.message });
      return;
    }
    toast.success("Código renovado", { description: "El código anterior ya no funciona." });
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
          <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-sage">Invitar a la familia</p>
              <h2 className="mt-3 font-serif text-[1.9rem] leading-tight text-cream">
                Comparte un enlace privado con quien quieras.
              </h2>
              <p className="mt-2 max-w-md text-[14px] leading-relaxed text-cream/75">
                Cada enlace es único, tiene fecha de caducidad y puedes revocarlo cuando quieras. Quien lo abra verá una
                bienvenida y podrá crear su cuenta o entrar para unirse a la familia.
              </p>

              <form onSubmit={createInvite} className="mt-6 space-y-2.5" aria-label="Crear enlace de invitación">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <Select value={expiryDays} onValueChange={setExpiryDays}>
                    <SelectTrigger
                      aria-label="Caducidad del enlace"
                      className="h-11 w-full rounded-xl border-cream/25 bg-cream/10 text-[13.5px] text-cream sm:w-[176px]"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPIRY_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          Caduca en {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Correo (opcional)"
                    aria-label="Correo de la persona invitada (opcional)"
                    className="h-11 flex-1 rounded-xl border border-cream/25 bg-cream/10 px-3.5 text-[14px] text-cream placeholder:text-cream/45 focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage/20"
                  />
                  <Button type="submit" variant="secondary" size="md" loading={busy} className="shrink-0">
                    Crear enlace de invitación
                  </Button>
                </div>
                <p className="text-[11.5px] leading-relaxed text-cream/55">
                  Si indicas un correo, solo esa cuenta podrá aceptar la invitación. Sin correo, el enlace sirve para una
                  persona (se usa una sola vez).
                </p>
              </form>

              {featured ? (
                <div
                  data-testid="invite-featured"
                  className={cn(
                    "mt-5 rounded-[1.25rem] border p-4",
                    created ? "border-sage bg-cream/15" : "border-cream/20 bg-cream/10",
                  )}
                >
                  <p className="flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-sage">
                    <Link2 className="h-3.5 w-3.5" aria-hidden />
                    {featured.email ? `Enlace para ${featured.email}` : "Enlace de invitación"}
                  </p>
                  <p className="mt-2 break-all font-mono text-[12.5px] leading-relaxed text-cream/90" data-testid="invite-link">
                    {origin ? linkFor(featured.token) : "…"}
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] text-cream/60">
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden /> Caduca el {formatDate(featured.expires_at)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => copy(linkFor(featured.token), "link")}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-cream px-4 text-[13px] font-medium text-forest transition-colors hover:bg-white"
                      aria-label="Copiar enlace de invitación"
                    >
                      {copied === "link" ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                      Copiar enlace
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(whatsappText(featured.token))}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-[#d9f2e0] px-4 text-[13px] font-medium text-[#1f5136] transition-colors hover:bg-[#c8ecd3]"
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.13c-.25.7-1.45 1.34-2.03 1.42-.52.07-1.18.1-1.9-.12-.44-.14-1-.32-1.72-.63-3.03-1.31-5.01-4.36-5.16-4.56-.15-.2-1.23-1.64-1.23-3.12 0-1.48.78-2.21 1.05-2.51.27-.3.6-.38.8-.38.2 0 .4 0 .58.01.18.01.43-.07.67.51.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.32-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.77 1.27 1.66 2.06 1.14 1.02 2.1 1.33 2.4 1.48.3.15.47.13.65-.08.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.35.07.13.07.75-.18 1.45Z" />
                      </svg>
                      Compartir por WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => shareInvite(featured.token)}
                      className="inline-flex h-10 items-center gap-2 rounded-full border border-cream/25 px-4 text-[13px] font-medium text-cream transition-colors hover:bg-cream/10"
                    >
                      <Share2 className="h-4 w-4" aria-hidden /> Compartir…
                    </button>
                    {activeOpen && featured.token === activeOpen.token && (
                      <button
                        type="button"
                        onClick={() => setRemoving(activeOpen)}
                        className="inline-flex h-10 items-center gap-2 rounded-full border border-cream/25 px-4 text-[13px] font-medium text-cream/85 transition-colors hover:bg-cream/10"
                        aria-label="Revocar enlace de invitación"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden /> Revocar
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="mt-5 rounded-[1.25rem] border border-dashed border-cream/25 px-4 py-4 text-[13px] leading-relaxed text-cream/70">
                  No hay ningún enlace activo ahora mismo. Crea uno arriba y compártelo por WhatsApp.
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-[1.5rem] bg-cream/10 p-5">
                <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-sage">Invitaciones</p>
                {invites.length === 0 ? (
                  <p className="mt-2 text-[13px] leading-relaxed text-cream/70">
                    Todavía no se ha creado ninguna invitación.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2" data-testid="invite-list">
                    {invites.map((inv) => {
                      const status = inviteStatus(inv);
                      return (
                        <li key={inv.id} className="rounded-xl bg-cream/10 px-3 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-[12.5px] text-cream/95">
                                {inv.email ?? inv.label ?? "Enlace abierto"}
                              </p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-cream/60">
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 font-medium",
                                    status === "active" ? "text-[#cfe9c4]" : "text-cream/55",
                                  )}
                                >
                                  <Clock className="h-3 w-3" aria-hidden /> {STATUS_LABEL[status]}
                                </span>
                                <span>
                                  {status === "active"
                                    ? `Caduca el ${formatDate(inv.expires_at)}`
                                    : status === "accepted"
                                      ? `Aceptada el ${formatDate(inv.accepted_at)}`
                                      : status === "revoked"
                                        ? `Revocada el ${formatDate(inv.revoked_at)}`
                                        : `Caducó el ${formatDate(inv.expires_at)}`}
                                </span>
                              </p>
                            </div>
                            {status === "active" && (
                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => copy(linkFor(inv.token), `invite:${inv.id}`)}
                                  className="grid h-8 w-8 place-items-center rounded-full text-cream/75 hover:bg-cream/15 hover:text-cream"
                                  aria-label={`Copiar enlace de invitación de ${inv.email ?? "enlace abierto"}`}
                                >
                                  {copied === `invite:${inv.id}` ? (
                                    <Check className="h-3.5 w-3.5" aria-hidden />
                                  ) : (
                                    <Link2 className="h-3.5 w-3.5" aria-hidden />
                                  )}
                                </button>
                                <a
                                  href={`https://wa.me/?text=${encodeURIComponent(whatsappText(inv.token))}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="grid h-8 w-8 place-items-center rounded-full text-cream/75 hover:bg-cream/15 hover:text-cream"
                                  aria-label={`Compartir por WhatsApp la invitación de ${inv.email ?? "enlace abierto"}`}
                                >
                                  <Share2 className="h-3.5 w-3.5" aria-hidden />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => setRemoving(inv)}
                                  className="grid h-8 w-8 place-items-center rounded-full text-cream/75 hover:bg-cream/15 hover:text-cream"
                                  aria-label="Revocar invitación"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                                </button>
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="rounded-[1.5rem] bg-cream/10 p-5">
                <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-sage">Código manual</p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-cream/70">
                  Para quien prefiera dictarlo por teléfono: se escribe en «Tengo un código de invitación».
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copy(family.invite_code, "code")}
                    className="inline-flex items-center gap-2.5 rounded-xl border border-cream/25 bg-cream/10 px-4 py-2 font-mono text-[1.1rem] tracking-[0.24em] text-cream transition-colors hover:bg-cream/15"
                    aria-label={`Copiar código ${family.invite_code}`}
                  >
                    {family.invite_code}
                    {copied === "code" ? <Check className="h-4 w-4 text-sage" aria-hidden /> : <Copy className="h-4 w-4 text-sage" aria-hidden />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRegen(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-cream/25 px-3.5 text-[12.5px] font-medium text-cream transition-colors hover:bg-cream/10"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Renovar código
                  </button>
                </div>
              </div>

              <p className="px-1 text-[12px] leading-relaxed text-cream/60">
                Los enlaces caducan y se pueden revocar; el código manual solo cambia si lo renuevas. Quien se una decidirá
                después cómo quiere aparecer en el árbol.
              </p>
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
        description="El enlace dejará de funcionar inmediatamente y nadie podrá unirse con él. Podrás crear uno nuevo cuando quieras."
        confirmLabel="Revocar"
        destructive
        onConfirm={() => removing && revokeInvite(removing)}
      />

      <ConfirmDialog
        open={confirmRegen}
        onOpenChange={setConfirmRegen}
        title="¿Renovar el código manual?"
        description="El código actual dejará de funcionar para unirse a la familia. Los enlaces de invitación no se ven afectados."
        confirmLabel="Renovar código"
        onConfirm={regenerateCode}
      />
    </div>
  );
}
