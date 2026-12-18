"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Baby,
  Check,
  ChevronRight,
  Download,
  FileCheck2,
  HeartHandshake,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  PencilLine,
  Phone,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/primitives";
import { Field, Input } from "@/components/ui/input";
import { AUDIENCE_OPTIONS, PARTICIPATION_OPTIONS } from "@/lib/constants";
import type { Audience, Participation, Person, PrivacyRequest } from "@/lib/types";
import { cn, formatShortDate } from "@/lib/utils";

type PrivacyRequestWithName = PrivacyRequest & { requester_name?: string; person_name?: string };

const REQUEST_LABEL: Record<PrivacyRequest["type"], string> = {
  export: "Exportación de datos",
  delete_account: "Eliminación de cuenta",
  delete_data: "Eliminación de datos personales",
  withdraw_consent: "Retirada de consentimiento",
};

const STATUS_LABEL: Record<PrivacyRequest["status"], string> = {
  pending: "Pendiente",
  completed: "Completada",
  rejected: "Rechazada",
};

export function PrivacySettings({
  familyId,
  userId,
  email,
  role,
  me,
  requests,
  unclaimedPeople,
}: {
  familyId: string;
  userId: string;
  email: string | null;
  role: "admin" | "member";
  me: Person;
  requests: PrivacyRequestWithName[];
  unclaimedPeople: { id: string; name: string }[];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const [participation, setParticipation] = useState<Participation>(me.participation ?? "full");
  const [showAvatar, setShowAvatar] = useState(me.show_avatar ?? true);
  const [showLastName, setShowLastName] = useState(me.show_last_name ?? true);
  const [showPhone, setShowPhone] = useState(me.show_phone ?? false);
  const [showLocation, setShowLocation] = useState(me.show_location ?? false);
  const [showSocial, setShowSocial] = useState(me.show_social ?? false);
  const [photosAudience, setPhotosAudience] = useState<Audience>(me.photos_audience ?? "family");
  const [postsAudience, setPostsAudience] = useState<Audience>(me.posts_audience ?? "family");
  const [recordingsAudience, setRecordingsAudience] = useState<Audience>(me.recordings_audience ?? "family");
  const [allowMessages, setAllowMessages] = useState(me.allow_messages);
  const [allowEdits, setAllowEdits] = useState(me.allow_profile_edits);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [dataPerson, setDataPerson] = useState<string>("");
  const [dataReason, setDataReason] = useState("");

  const isAdmin = role === "admin";
  const myRequests = requests.filter((r) => r.user_id === userId);
  const familyRequests = requests.filter((r) => r.user_id !== userId);
  const pendingFamily = familyRequests.filter((r) => r.status === "pending");

  async function save(patch: Record<string, unknown>, rollback?: () => void) {
    setSaving(true);
    const { error } = await supabase.from("people").update(patch).eq("id", me.id);
    setSaving(false);
    if (error) {
      rollback?.();
      toast.error("No se pudo guardar el cambio", { description: error.message });
      return false;
    }
    setSavedAt(Date.now());
    router.refresh();
    return true;
  }

  async function changeParticipation(next: Participation) {
    const prev = participation;
    setParticipation(next);
    const patch: Record<string, unknown> = { participation: next };
    // Ajustes coherentes con el grado de participación elegido
    if (next === "full") Object.assign(patch, { allow_messages: true, show_avatar: true, show_last_name: true });
    if (next === "photo_name") Object.assign(patch, { show_avatar: true, show_last_name: false, allow_messages: false });
    if (next === "name_only") Object.assign(patch, { show_avatar: false, show_last_name: false, allow_messages: false });
    if (next === "none") Object.assign(patch, { show_avatar: false, show_last_name: false, allow_messages: false });
    const ok = await save(patch, () => setParticipation(prev));
    if (ok) {
      if (typeof patch.show_avatar === "boolean") setShowAvatar(patch.show_avatar as boolean);
      if (typeof patch.show_last_name === "boolean") setShowLastName(patch.show_last_name as boolean);
      if (typeof patch.allow_messages === "boolean") setAllowMessages(patch.allow_messages as boolean);
      toast.success("Así aparecerás a partir de ahora en el árbol");
    }
  }

  async function toggle(key: string, value: boolean, setter: (v: boolean) => void) {
    setter(value);
    const ok = await save({ [key]: value }, () => setter(!value));
    if (ok) toast.success(value ? "Ajuste activado" : "Ajuste desactivado");
  }

  async function changeAudience(key: string, value: Audience, setter: (v: Audience) => void) {
    const prev = setter;
    void prev;
    setter(value);
    const ok = await save({ [key]: value });
    if (ok) toast.success("Preferencia guardada");
  }

  async function sendPasswordReset() {
    if (!email) return;
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/restablecer`,
    });
    setBusy(false);
    if (error) {
      toast.error("No se pudo enviar el correo");
      return;
    }
    toast.success("Te hemos enviado un enlace para cambiar la contraseña", { description: "Revisa tu bandeja de entrada y también el spam." });
  }

  async function signOutEverywhere() {
    await supabase.auth.signOut({ scope: "global" });
    router.push("/");
    router.refresh();
  }

  async function exportData() {
    setBusy(true);
    try {
      const [profile, meRow, posts, comments, reactions, recordings, album, messages, memberships] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
        supabase.from("people").select("*").eq("id", me.id).maybeSingle(),
        supabase.from("posts").select("*").eq("author_user", userId),
        supabase.from("comments").select("*").eq("author_user", userId),
        supabase.from("reactions").select("*").eq("user_id", userId),
        supabase.from("recordings").select("*").eq("owner_user", userId),
        supabase.from("album_items").select("*").eq("owner_user", userId),
        supabase.from("messages").select("*").eq("sender_id", userId),
        supabase.from("family_members").select("*").eq("user_id", userId),
      ]);
      const payload = {
        aplicacion: "Raíces",
        exportado_el: new Date().toISOString(),
        cuenta: profile.data ?? { id: userId, email },
        nota: "Los archivos originales (fotos, vídeos y audios) no se incluyen en este JSON: desde la propia aplicación puedes descargar cada grabación y cada fotografía.",
        ficha_en_el_arbol: meRow.data ?? null,
        publicaciones: posts.data ?? [],
        comentarios: comments.data ?? [],
        reacciones: reactions.data ?? [],
        grabaciones: recordings.data ?? [],
        album: album.data ?? [],
        mensajes_enviados: messages.data ?? [],
        familias: memberships.data ?? [],
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `raices-mis-datos-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Exportación descargada", { description: "Se ha guardado un archivo JSON con tus datos." });
      await supabase.from("privacy_requests").insert({ user_id: userId, family_id: familyId, type: "export", message: "Exportación generada desde la aplicación" });
    } catch {
      toast.error("No se pudo preparar la exportación");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    setBusy(true);
    const { error } = await supabase.rpc("delete_my_account");
    setBusy(false);
    setConfirmDelete(false);
    if (error) {
      toast.error("No se pudo eliminar la cuenta", { description: error.message });
      return;
    }
    await supabase.auth.signOut().catch(() => undefined);
    toast.success("Tu cuenta y tus datos se han eliminado");
    router.push("/");
    router.refresh();
  }

  async function requestMyDeletion() {
    setBusy(true);
    const { error } = await supabase.from("privacy_requests").insert({
      user_id: userId,
      family_id: familyId,
      person_id: me.id,
      type: "delete_data",
      message: requestMessage.trim() || "Solicito la eliminación de mis datos personales.",
    });
    setBusy(false);
    if (error) {
      toast.error("No se pudo enviar la solicitud");
      return;
    }
    setRequestMessage("");
    toast.success("Solicitud registrada", { description: "Los administradores de tu familia podrán verla y marcarla como resuelta." });
    router.refresh();
  }

  async function requestPersonDeletion(e: React.FormEvent) {
    e.preventDefault();
    if (!dataPerson) {
      toast.error("Elige una ficha");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("privacy_requests").insert({
      user_id: userId,
      family_id: familyId,
      person_id: dataPerson,
      type: "delete_data",
      message: dataReason.trim() || "Solicitud de eliminación de datos de una ficha sin cuenta.",
    });
    setBusy(false);
    if (error) {
      toast.error("No se pudo crear la solicitud");
      return;
    }
    setDataPerson("");
    setDataReason("");
    toast.success("Solicitud registrada");
    router.refresh();
  }

  async function resolveRequest(req: PrivacyRequestWithName, status: "completed" | "rejected") {
    setBusy(true);
    const { error } = await supabase.from("privacy_requests").update({ status, resolved_at: new Date().toISOString() }).eq("id", req.id);
    setBusy(false);
    if (error) {
      toast.error("No se pudo actualizar la solicitud");
      return;
    }
    toast.success(status === "completed" ? "Solicitud marcada como completada" : "Solicitud rechazada");
    router.refresh();
  }

  const fullProfile = participation === "full";

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      <div className="space-y-8">
        {/* Participación */}
        <section className="rounded-[2rem] border border-line bg-white p-6 shadow-soft sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="kicker">Participación voluntaria</p>
              <h2 className="mt-2 font-serif text-[1.7rem] leading-tight text-ink">¿Cómo quieres aparecer en la familia?</h2>
              <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-stone">
                Puedes cambiar de opinión cuando quieras. Nadie de tu familia —tampoco los administradores— puede
                modificar esta elección por ti.
              </p>
            </div>
            {savedAt && (
              <span className="hidden items-center gap-1.5 whitespace-nowrap text-[12px] text-forest sm:inline-flex">
                <Check className="h-3.5 w-3.5" aria-hidden /> Guardado
              </span>
            )}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {PARTICIPATION_OPTIONS.map((opt) => {
              const active = participation === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={saving}
                  onClick={() => changeParticipation(opt.value)}
                  aria-pressed={active}
                  className={cn(
                    "relative rounded-[1.5rem] border p-5 text-left transition-all disabled:opacity-70",
                    active ? "border-forest bg-forest text-cream shadow-lift" : "border-line bg-white text-ink hover:border-sage",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className={cn("font-serif text-[1.2rem] leading-snug", active ? "text-cream" : "text-ink")}>{opt.title}</span>
                    <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border", active ? "border-cream bg-cream text-forest" : "border-sand-deep")} aria-hidden>
                      {active && <Check className="h-3 w-3" />}
                    </span>
                  </span>
                  <span className={cn("mt-2 block text-[12.5px] leading-relaxed", active ? "text-cream/80" : "text-stone")}>{opt.detail}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Qué se muestra */}
        <section className="rounded-[2rem] border border-line bg-white p-6 shadow-soft sm:p-8">
          <p className="kicker">Qué se muestra de ti</p>
          <h2 className="mt-2 font-serif text-[1.7rem] leading-tight text-ink">Tus datos, bajo tu llave</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-stone">
            Estos controles solo se aplican si tienes activo el perfil completo o «foto y nombre». Si eliges solo nombre
            o no participar, los datos ya quedan ocultos.
          </p>

          <div className="mt-5 divide-y divide-line">
            <ToggleRow
              icon={UserCheck}
              title="Mostrar mi fotografía"
              description="Tu foto de perfil en el árbol, el muro y el directorio."
              checked={showAvatar && (fullProfile || participation === "photo_name")}
              disabled={saving || participation === "name_only" || participation === "none"}
              onChange={(v) => toggle("show_avatar", v, setShowAvatar)}
            />
            <ToggleRow
              icon={PencilLine}
              title="Mostrar mis apellidos"
              description="Si lo desactivas, solo se muestra tu nombre de pila."
              checked={showLastName && fullProfile}
              disabled={saving || !fullProfile}
              onChange={(v) => toggle("show_last_name", v, setShowLastName)}
            />
            <ToggleRow
              icon={Phone}
              title="Compartir mi teléfono"
              description="Aparecerá el botón «Llamar» en tu ficha para el resto de la familia."
              checked={showPhone && fullProfile}
              disabled={saving || !fullProfile}
              onChange={(v) => toggle("show_phone", v, setShowPhone)}
            />
            <ToggleRow
              icon={HeartHandshake}
              title="Compartir mi ciudad y país"
              description="Se muestra junto a tu nombre como pista de dónde estás."
              checked={showLocation && fullProfile}
              disabled={saving || !fullProfile}
              onChange={(v) => toggle("show_location", v, setShowLocation)}
            />
            <ToggleRow
              icon={Users}
              title="Mostrar mis redes sociales"
              description="Los enlaces que hayas añadido en tu perfil (Facebook, Instagram…)."
              checked={showSocial && fullProfile}
              disabled={saving || !fullProfile}
              onChange={(v) => toggle("show_social", v, setShowSocial)}
            />
          </div>
        </section>

        {/* Audiencias por defecto */}
        <section className="rounded-[2rem] border border-line bg-white p-6 shadow-soft sm:p-8">
          <p className="kicker">Quién puede ver lo que compartes</p>
          <h2 className="mt-2 font-serif text-[1.7rem] leading-tight text-ink">Tus fotos, publicaciones y grabaciones</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-stone">
            Elige la privacidad por defecto para lo que compartas a partir de ahora. En cada publicación, foto o
            grabación puedes ajustarla de forma individual antes de guardarla.
          </p>

          <div className="mt-5 space-y-4">
            <AudienceRow label="Mis fotografías y recuerdos del álbum" value={photosAudience} onChange={(v) => changeAudience("photos_audience", v, setPhotosAudience)} />
            <AudienceRow label="Mis publicaciones en el muro" value={postsAudience} onChange={(v) => changeAudience("posts_audience", v, setPostsAudience)} />
            <AudienceRow label="Mis grabaciones de voz" value={recordingsAudience} onChange={(v) => changeAudience("recordings_audience", v, setRecordingsAudience)} />
          </div>
        </section>

        {/* Mensajes y edición */}
        <section className="rounded-[2rem] border border-line bg-white p-6 shadow-soft sm:p-8">
          <p className="kicker">Relación con tu familia</p>
          <h2 className="mt-2 font-serif text-[1.7rem] leading-tight text-ink">Mensajes y edición de tu perfil</h2>
          <div className="mt-4 divide-y divide-line">
            <ToggleRow
              icon={MessageCircle}
              title="Aceptar mensajes privados"
              description="Si lo desactivas, nadie podrá iniciar conversaciones contigo ni añadirte a grupos nuevos."
              checked={allowMessages && fullProfile}
              disabled={saving || !fullProfile}
              onChange={(v) => toggle("allow_messages", v, setAllowMessages)}
            />
            <ToggleRow
              icon={PencilLine}
              title="Permitir que mi familia edite mi perfil"
              description="Podrán corregir datos como tu ciudad o tu biografía (nunca tus ajustes de privacidad)."
              checked={allowEdits && fullProfile}
              disabled={saving || !fullProfile}
              onChange={(v) => toggle("allow_profile_edits", v, setAllowEdits)}
            />
          </div>
        </section>
      </div>

      {/* Lateral */}
      <aside className="space-y-8">
        <section className="rounded-[2rem] border border-line bg-white p-6 shadow-soft">
          <p className="kicker">Tu cuenta</p>
          <h2 className="mt-2 font-serif text-[1.6rem] leading-tight text-ink">Acceso y seguridad</h2>
          <p className="mt-3 flex items-center gap-2 text-[13.5px] text-ink/80">
            <Mail className="h-4 w-4 text-forest" aria-hidden /> {email}
          </p>
          <div className="mt-5 space-y-2.5">
            <Button type="button" variant="secondary" size="sm" className="w-full justify-start" onClick={sendPasswordReset} loading={busy}>
              <KeyRound className="h-4 w-4" aria-hidden /> Cambiar mi contraseña
            </Button>
            <Button type="button" variant="secondary" size="sm" className="w-full justify-start" onClick={signOutEverywhere}>
              <LogOut className="h-4 w-4" aria-hidden /> Cerrar sesión en todos los dispositivos
            </Button>
            <Button type="button" variant="secondary" size="sm" className="w-full justify-start" onClick={exportData} loading={busy}>
              <Download className="h-4 w-4" aria-hidden /> Exportar todos mis datos
            </Button>
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-stone">
            La exportación descarga un archivo JSON con tu perfil, publicaciones, comentarios, grabaciones y mensajes.
          </p>
        </section>

        {/* Derechos y solicitudes */}
        <section className="rounded-[2rem] border border-line bg-white p-6 shadow-soft">
          <p className="kicker">Derechos sobre tus datos</p>
          <h2 className="mt-2 font-serif text-[1.6rem] leading-tight text-ink">Retirar el consentimiento</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-stone">
            Puedes pedir que se eliminen tus datos personales sin borrar tu cuenta: tu ficha pasará a mostrarse como
            «Perfil reservado». Registraremos la solicitud para que quede constancia.
          </p>
          <Input
            value={requestMessage}
            onChange={(e) => setRequestMessage(e.target.value)}
            placeholder="Motivo o detalle (opcional)"
            aria-label="Detalle de la solicitud"
            className="mt-3"
          />
          <Button type="button" variant="secondary" size="sm" className="mt-2.5 w-full" onClick={requestMyDeletion} loading={busy}>
            Solicitar eliminación de mis datos
          </Button>

          {myRequests.length > 0 && (
            <ul className="mt-5 space-y-2">
              {myRequests.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl bg-cream/70 px-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-medium text-ink">{REQUEST_LABEL[r.type]}</span>
                    <span className="block text-[11px] text-stone">{formatShortDate(r.created_at)}</span>
                  </span>
                  <Badge variant={r.status === "completed" ? "sage" : r.status === "rejected" ? "outline" : "sand"}>{STATUS_LABEL[r.status]}</Badge>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-6 border-t border-line pt-5">
            <p className="inline-flex items-center gap-2 text-[13px] font-medium text-[#8c463c]">
              <AlertTriangle className="h-4 w-4" aria-hidden /> Eliminar mi cuenta
            </p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-stone">
              Se borrarán tu cuenta, tus publicaciones, comentarios, grabaciones, fotos y mensajes. Tu ficha
              permanecerá en el árbol como «Perfil reservado», sin ningún dato personal.
            </p>
            <Button type="button" variant="ghost" size="sm" className="mt-2.5 text-[#8c463c] hover:bg-[#fbf1ee]" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden /> Eliminar mi cuenta y mis datos
            </Button>
          </div>
        </section>

        {/* Administradores: solicitudes de la familia */}
        {isAdmin && (
          <section className="rounded-[2rem] border border-line bg-white p-6 shadow-soft">
            <p className="kicker">Administración</p>
            <h2 className="mt-2 font-serif text-[1.6rem] leading-tight text-ink">Solicitudes de privacidad</h2>
            {pendingFamily.length === 0 ? (
              <p className="mt-2 text-[13px] text-stone">No hay solicitudes pendientes de otras personas.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {pendingFamily.map((r) => (
                  <li key={r.id} className="rounded-2xl border border-line bg-cream/50 p-3.5">
                    <p className="text-[13px] font-medium text-ink">{r.requester_name ?? "Un familiar"} · {REQUEST_LABEL[r.type]}</p>
                    {r.person_name && <p className="text-[12px] text-stone">Sobre la ficha de {r.person_name}</p>}
                    {r.message && <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink/75">«{r.message}»</p>}
                    <div className="mt-2.5 flex gap-2">
                      <Button type="button" size="sm" variant="secondary" onClick={() => resolveRequest(r, "completed")} disabled={busy}>
                        <FileCheck2 className="h-3.5 w-3.5" aria-hidden /> Completada
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => resolveRequest(r, "rejected")} disabled={busy}>
                        Rechazar
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {unclaimedPeople.length > 0 && (
              <form onSubmit={requestPersonDeletion} className="mt-5 space-y-2.5 border-t border-line pt-5">
                <p className="text-[13px] font-medium text-ink/80">Solicitar eliminación de una ficha sin cuenta</p>
                <p className="text-[12px] leading-relaxed text-stone">
                  Para fichas de personas que no tienen cuenta y que podrían no haber dado su consentimiento.
                </p>
                <Select value={dataPerson} onValueChange={setDataPerson}>
                  <SelectTrigger><SelectValue placeholder="Elige la ficha" /></SelectTrigger>
                  <SelectContent>
                    {unclaimedPeople.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input value={dataReason} onChange={(e) => setDataReason(e.target.value)} placeholder="Motivo (opcional)" aria-label="Motivo de la solicitud" />
                <Button type="submit" variant="secondary" size="sm" className="w-full" loading={busy} disabled={!dataPerson}>
                  Registrar solicitud
                </Button>
              </form>
            )}
          </section>
        )}

        {/* Nota sobre menores y fallecidos */}
        <section className="rounded-[2rem] bg-sage-mist p-6">
          <p className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-forest">
            <ShieldCheck className="h-4 w-4" aria-hidden /> Cuidamos los datos sensibles
          </p>
          <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-forest-ink">
            <li className="flex gap-2.5">
              <Baby className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
              <span>Los datos de menores solo deben añadirse con el consentimiento de sus padres o tutores, y con la mínima información posible.</span>
            </li>
            <li className="flex gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
              <span>Las fichas de personas fallecidas se tratan con especial cuidado: solo datos biográficos y recuerdos, sin contacto ni información sensible.</span>
            </li>
            <li className="flex gap-2.5">
              <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
              <span>Nunca se muestran fotos, teléfonos ni datos de alguien que no haya dado su consentimiento o que haya elegido no participar.</span>
            </li>
          </ul>
        </section>
      </aside>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="¿Eliminar tu cuenta y todos tus datos?"
        description="Se borrarán tu cuenta, publicaciones, comentarios, grabaciones, fotos y mensajes. Tu ficha en el árbol quedará como «Perfil reservado». Esta acción es irreversible."
        confirmLabel="Sí, eliminar mi cuenta"
        destructive
        loading={busy}
        onConfirm={deleteAccount}
      />
    </div>
  );
}

function ToggleRow({
  icon: Icon,
  title,
  description,
  checked,
  disabled,
  onChange,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 py-4", disabled && "opacity-55")}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sage-mist text-forest">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <div>
          <p className="text-[14px] font-medium leading-snug text-ink">{title}</p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-stone">{description}</p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors disabled:cursor-not-allowed",
          checked ? "bg-forest" : "bg-sand-deep",
        )}
      >
        <span className={cn("block h-5 w-5 rounded-full bg-white shadow-sm transition-transform", checked ? "translate-x-5" : "translate-x-0")} />
      </button>
    </div>
  );
}

function AudienceRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Audience;
  onChange: (v: Audience) => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-line bg-cream/40 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[13.5px] font-medium text-ink">{label}</p>
      <Select value={value} onValueChange={(v) => onChange(v as Audience)}>
        <SelectTrigger className="h-10 w-full rounded-full sm:w-[230px]"><SelectValue /></SelectTrigger>
        <SelectContent>
          {AUDIENCE_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
