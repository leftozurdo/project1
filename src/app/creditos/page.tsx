import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand";

export const metadata: Metadata = { title: "Créditos de imágenes" };

interface Credit {
  name: string;
  title: string;
  source: string;
  license: string;
  artist: string;
}

const FALLBACK: Credit[] = [];

export default async function CreditsPage() {
  let credits: Credit[] = FALLBACK;
  try {
    const mod = await import("@/../seed-assets/credits.json");
    credits = (mod.default ?? mod) as Credit[];
  } catch {
    credits = [];
  }

  return (
    <div className="min-h-dvh bg-cream">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <Link href="/" className="text-[13px] text-stone hover:text-ink">Volver al inicio</Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-20 sm:px-8">
        <p className="kicker">Créditos</p>
        <h1 className="mt-3 font-serif text-[2.4rem] leading-[1.06] text-ink sm:text-[2.8rem]">
          Ilustraciones propias
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-stone">
          Todas las ilustraciones de Raíces son creación original del proyecto: ilustración vectorial editorial,
          con trazo cálido y paleta pastel. No se usan fotografías de stock, imágenes 3D ni bancos de imágenes en
          la interfaz. La familia de demostración y sus recuerdos se muestran con estas ilustraciones propias.
        </p>
        <p className="mt-3 text-[13.5px] leading-relaxed text-stone">
          Las fotografías de archivo que usó la semilla en versiones anteriores proceden de Wikimedia Commons y se
          conservan únicamente como material interno de la semilla, sin mostrarse en la aplicación. Cada una
          mantiene su licencia original:
        </p>

        <ul className="mt-8 divide-y divide-line overflow-hidden rounded-[1.5rem] border border-line bg-white">
          {credits.map((c) => (
            <li key={c.name} className="flex flex-wrap items-start justify-between gap-2 px-5 py-4">
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-ink">{c.name.replace(/-/g, " ")}</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-stone">
                  {c.artist ? `${c.artist} · ` : ""}
                  {c.title}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-[12px]">
                <span className="rounded-full bg-sand px-2.5 py-1 font-medium text-ink/70">{c.license ?? "Ver licencia"}</span>
                {c.source && (
                  <a href={c.source} target="_blank" rel="noopener noreferrer" className="font-medium text-forest underline underline-offset-2">
                    Origen
                  </a>
                )}
              </div>
            </li>
          ))}
          {credits.length === 0 && (
            <li className="px-5 py-6 text-[13.5px] text-stone">No se encontró el archivo de créditos de la semilla.</li>
          )}
        </ul>
      </main>
    </div>
  );
}
