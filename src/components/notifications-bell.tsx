"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/primitives";
import type { AppNotification } from "@/lib/types";
import { relativeTime } from "@/lib/utils";

export function NotificationsBell({
  userId,
  initialUnread,
}: {
  userId: string;
  initialUnread: number;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(initialUnread);
  const instanceId = useId();

  async function load() {
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(12);
    setItems((data ?? []) as AppNotification[]);
  }

  useEffect(() => {
    const channel = supabase
      .channel(`notifications-${userId}-${instanceId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        (payload: { new: AppNotification }) => {
          const n = payload.new;
          setItems((prev) => [n, ...prev].slice(0, 12));
          setUnread((u) => u + 1);
          toast(n.title, { description: n.body ?? undefined });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, userId, instanceId]);

  async function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) await load();
  }

  async function markAllRead() {
    const now = new Date().toISOString();
    setUnread(0);
    setItems((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? now })));
    await supabase.from("notifications").update({ read_at: now }).is("read_at", null);
  }

  async function openNotification(n: AppNotification) {
    if (!n.read_at) {
      await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", n.id);
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
      setUnread((u) => Math.max(0, u - 1));
    }
    setOpen(false);
    if (n.link) router.push(n.link);
    router.refresh();
  }

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={unread > 0 ? `Notificaciones, ${unread} sin leer` : "Notificaciones"}
          className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink/70 transition-colors hover:text-ink"
        >
          <Bell className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#a2554a] px-1 text-[10px] font-medium leading-none text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[min(92vw,22rem)] p-0">
        <div className="flex items-center justify-between px-4 pb-2 pt-3.5">
          <p className="font-serif text-[1.1rem] text-ink">Novedades</p>
          {unread > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-forest hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden /> Marcar como leídas
            </button>
          )}
        </div>
        <div className="max-h-[60dvh] overflow-y-auto px-1.5 pb-2">
          {items.length === 0 && (
            <p className="px-3 py-8 text-center text-[13px] text-stone">Todavía no hay novedades.</p>
          )}
          {items.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => openNotification(n)}
              className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-sand/50"
            >
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-forest"}`}
                aria-hidden
              />
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-medium leading-snug text-ink">{n.title}</span>
                {n.body && (
                  <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-snug text-stone">{n.body}</span>
                )}
                <span className="mt-1 block text-[11.5px] text-stone/70">{relativeTime(n.created_at)}</span>
              </span>
            </button>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
