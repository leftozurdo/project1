import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const showDemo = process.env.NEXT_PUBLIC_SHOW_DEMO_HINT === "true";
  return <LoginForm next={next} showDemo={showDemo} />;
}
