import { getShellData } from "@/lib/data";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const data = await getShellData();
  return (
    <AppShell
      userId={data.userId}
      familyName={data.family.name}
      role={data.role}
      me={data.me}
      unreadNotifications={data.unreadNotifications}
    >
      {children}
    </AppShell>
  );
}
