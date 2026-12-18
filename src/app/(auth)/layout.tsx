import Link from "next/link";
import { Logo } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-cream lg:grid-cols-[1.02fr_0.98fr]">
      <div className="flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/" className="text-[13px] text-stone transition-colors hover:text-ink">
            Volver al inicio
          </Link>
        </div>
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[420px]">{children}</div>
        </main>
        <p className="text-center text-[12px] text-stone/80 lg:text-left">
          © {new Date().getFullYear()} Raíces · Hecho con calma para familias que se quieren lejos y cerca.
        </p>
      </div>

      <div className="relative hidden p-3 lg:block">
        <div className="relative h-full min-h-[680px] overflow-hidden rounded-[2.5rem] bg-[#C9D4BD]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/ilustraciones/bienvenida-familia.svg"
            alt="Ilustración de unos abuelos, una madre y sus hijos"
            className="h-full w-full object-cover object-[center_40%]"
          />
          <div className="absolute inset-x-4 bottom-4 rounded-[1.6rem] bg-forest-ink/88 px-6 py-5 backdrop-blur-sm xl:inset-x-6 xl:bottom-6 xl:px-8 xl:py-6">
            <p className="font-serif text-[1.35rem] italic leading-[1.2] text-cream xl:text-[1.6rem]">
              «Cada familia tiene una historia. Cada persona decide cómo quiere formar parte de ella.»
            </p>
            <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-cream/70">
              Una memoria compartida, privada y para siempre
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
