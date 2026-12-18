import Image from "next/image";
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
        <div className="relative h-full min-h-[680px] overflow-hidden rounded-[2.5rem]">
          <Image
            src="/images/madre-recien-nacido.jpg"
            alt="Una madre sostiene a su bebé recién nacido"
            fill
            sizes="50vw"
            className="object-cover object-[center_28%]"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-ink/80 via-forest-ink/10 to-transparent" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 p-10 xl:p-14">
            <p className="max-w-md font-serif text-[2rem] italic leading-[1.2] text-cream xl:text-[2.4rem]">
              «Cada familia tiene una historia. Cada persona decide cómo quiere formar parte de ella.»
            </p>
            <p className="mt-4 text-[12px] uppercase tracking-[0.22em] text-cream/70">
              Una memoria compartida, privada y para siempre
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
