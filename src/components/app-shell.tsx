"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpenText,
  ChevronDown,
  HeartHandshake,
  Home,
  LogOut,
  Menu,
  MessageCircleHeart,
  Mic,
  ShieldCheck,
  TreePine,
  UserRound,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Logo, LogoMark } from "@/components/brand";
import { Avatar } from "@/components/avatar";
import { NotificationsBell } from "@/components/notifications-bell";
import { Sheet } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/primitives";
import { signOutAction } from "@/app/(auth)/actions";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/app", label: "Inicio", icon: Home },
  { href: "/app/arbol", label: "Árbol genealógico", icon: TreePine },
  { href: "/app/familia", label: "Mi familia", icon: Users },
  { href: "/app/muro", label: "Nuestro Muro", icon: HeartHandshake },
  { href: "/app/mensajes", label: "Mensajes", icon: MessageCircleHeart },
  { href: "/app/voz", label: "Mi voz, mi historia", icon: Mic },
  { href: "/app/album", label: "Álbum de recuerdos", icon: BookOpenText },
  { href: "/app/perfil", label: "Mi perfil", icon: UserRound },
  { href: "/app/privacidad", label: "Configuración y privacidad", icon: ShieldCheck },
];

const MOBILE_TABS = [
  { href: "/app", label: "Inicio", icon: Home },
  { href: "/app/arbol", label: "Árbol", icon: TreePine },
  { href: "/app/muro", label: "Muro", icon: HeartHandshake },
  { href: "/app/voz", label: "Mi voz", icon: Mic },
];

function isActive(pathname: string, href: string) {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  userId,
  familyName,
  role,
  me,
  unreadNotifications,
  children,
}: {
  userId: string;
  familyName: string;
  role: "admin" | "member";
  me: { id: string; first_name: string; last_name: string | null; avatar_url: string | null } | null;
  unreadNotifications: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const shellId = useId();

  // Badge de mensajes sin leer a partir de notificaciones de tipo "message"
  useEffect(() => {
    let active = true;
    const supabase = createClient();
    async function countUnread() {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("kind", "message")
        .is("read_at", null);
      if (active) setUnreadMessages(count ?? 0);
    }
    countUnread();
    const channel = supabase
      .channel(`shell-unread-messages-${shellId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => countUnread())
      .subscribe();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [pathname]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const displayName = me ? [me.first_name, me.last_name].filter(Boolean).join(" ") : "Mi cuenta";
  const initialsName = me?.first_name ?? "Mi cuenta";

  const navList = (
    <nav className="space-y-1" aria-label="Secciones de Raíces">
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMenuOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[14px] transition-colors",
              active
                ? "bg-forest text-cream shadow-[0_10px_24px_-16px_rgba(61,79,63,0.9)]"
                : "text-ink/70 hover:bg-sand/55 hover:text-ink",
            )}
          >
            <item.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden />
            <span className="flex-1">{item.label}</span>
            {item.href === "/app/mensajes" && unreadMessages > 0 && (
              <span
                className={cn(
                  "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10.5px] font-medium",
                  active ? "bg-cream text-forest" : "bg-forest text-cream",
                )}
              >
                {unreadMessages > 9 ? "9+" : unreadMessages}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-dvh bg-cream">
      {/* Barra lateral (escritorio) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[268px] flex-col border-r border-line bg-cream px-5 pb-5 pt-6 lg:flex">
        <div className="px-2">
          <Logo />
        </div>

        <div className="mt-7 rounded-2xl border border-line bg-white px-4 py-3">
          <p className="text-[10.5px] uppercase tracking-[0.18em] text-stone/80">Nuestra familia</p>
          <p className="mt-1 truncate font-serif text-[1.15rem] leading-tight text-ink">{familyName}</p>
        </div>

        <div className="mt-5 flex-1 overflow-y-auto pr-1">{navList}</div>

        <div className="mt-4 border-t border-line pt-4">
          <div className="flex items-center gap-3 px-1.5">
            <Avatar name={initialsName} src={me?.avatar_url} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-medium text-ink">{displayName}</p>
              <p className="text-[11.5px] text-stone">{role === "admin" ? "Administras la familia" : "Miembro de la familia"}</p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="grid h-8 w-8 place-items-center rounded-full text-stone transition-colors hover:bg-sand hover:text-ink"
                  aria-label="Opciones de cuenta"
                >
                  <ChevronDown className="h-4 w-4" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuItem asChild>
                  <Link href="/app/perfil"><UserRound className="h-4 w-4" aria-hidden /> Mi perfil</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/app/privacidad"><ShieldCheck className="h-4 w-4" aria-hidden /> Configuración y privacidad</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <form action={signOutAction} className="w-full">
                    <button type="submit" className="flex w-full items-center gap-2.5 text-left">
                      <LogOut className="h-4 w-4" aria-hidden /> Cerrar sesión
                    </button>
                  </form>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </aside>

      {/* Cabecera móvil */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line/70 bg-cream/90 px-4 backdrop-blur-xl lg:hidden">
        <Link href="/app" className="inline-flex items-center gap-2 text-forest" aria-label="Inicio de Raíces">
          <LogoMark className="h-7 w-7" />
          <span className="font-serif text-[1.05rem] font-medium uppercase tracking-[0.22em] text-ink">Raíces</span>
        </Link>
        <div className="flex items-center gap-2">
          <NotificationsBell userId={userId} initialUnread={unreadNotifications} />
          <Link href="/app/perfil" aria-label="Mi perfil" className="rounded-full">
            <Avatar name={initialsName} src={me?.avatar_url} size="sm" />
          </Link>
        </div>
      </header>

      {/* Contenido */}
      <div className="lg:pl-[268px]">
        {/* En escritorio, campana flotante en la esquina superior derecha */}
        <div className="pointer-events-none fixed right-8 top-6 z-20 hidden lg:block">
          <div className="pointer-events-auto">
            <NotificationsBell userId={userId} initialUnread={unreadNotifications} />
          </div>
        </div>
        <main className="mx-auto w-full max-w-[1120px] px-4 pb-28 pt-6 sm:px-7 lg:px-10 lg:pb-16 lg:pt-10">
          {children}
        </main>
      </div>

      {/* Navegación inferior móvil */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
        aria-label="Navegación principal"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around px-2">
          {MOBILE_TABS.map((tab) => {
            const active = isActive(pathname, tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 px-1 py-2.5 text-[10.5px] font-medium transition-colors",
                  active ? "text-forest" : "text-stone",
                )}
              >
                <span
                  className={cn(
                    "grid h-9 w-12 place-items-center rounded-full transition-colors",
                    active && "bg-sage-light text-forest",
                  )}
                >
                  <tab.icon className="h-[19px] w-[19px]" strokeWidth={1.7} aria-hidden />
                </span>
                {tab.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex flex-1 flex-col items-center gap-1 px-1 py-2.5 text-[10.5px] font-medium text-stone"
            aria-label="Ver todas las secciones"
          >
            <span className="relative grid h-9 w-12 place-items-center rounded-full">
              <Menu className="h-[19px] w-[19px]" strokeWidth={1.7} aria-hidden />
              {unreadMessages > 0 && (
                <span className="absolute right-2 top-1 h-2 w-2 rounded-full bg-[#a2554a]" aria-hidden />
              )}
            </span>
            Más
          </button>
        </div>
      </nav>

      {/* Menú completo móvil */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen} side="bottom" title={familyName} description="Todas las secciones de vuestro espacio">
        <div className="grid gap-5 pb-2">
          {navList}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={initialsName} src={me?.avatar_url} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium text-ink">{displayName}</p>
                <p className="text-[11.5px] text-stone">{role === "admin" ? "Administras la familia" : "Miembro de la familia"}</p>
              </div>
            </div>
            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-2 text-[12.5px] font-medium text-ink/75 hover:bg-sand/50"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden /> Salir
              </button>
            </form>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
