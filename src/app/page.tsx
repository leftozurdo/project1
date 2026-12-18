import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  Check,
  HeartHandshake,
  Lock,
  MessageCircleHeart,
  Mic,
  ShieldCheck,
  Sprout,
  TreePine,
  Users,
  AudioLines,
} from "lucide-react";
import { Logo } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    icon: TreePine,
    title: "Un árbol que crece con vosotros",
    text: "Añade padres, hijos, hermanos y parejas. Todas las generaciones, con sus fotos y sus historias, en un mapa familiar que no deja a nadie fuera.",
  },
  {
    icon: HeartHandshake,
    title: "Nuestro Muro",
    text: "La red social privada de la familia: fotos, recuerdos, felicitaciones de cumpleaños y esas conversaciones que antes se perdían en un grupo.",
  },
  {
    icon: Mic,
    title: "Mi voz, mi historia",
    text: "Graba tu biografía con tu propia voz. Por capítulos, con calma, con preguntas que te ayudan a recordar. Para escucharla dentro de veinte años.",
  },
  {
    icon: BookOpenText,
    title: "Álbum de recuerdos",
    text: "Fotografías antiguas, vídeos, documentos y momentos recientes, ordenados por fecha y por las personas que aparecen en ellos.",
  },
  {
    icon: MessageCircleHeart,
    title: "Mensajes privados",
    text: "Habla con un familiar o con un grupo pequeño. Con fotos, con calma, sin depender de otras aplicaciones.",
  },
  {
    icon: Users,
    title: "Cada persona, a su ritmo",
    text: "Aparecer solo con tu nombre. Con foto. Con perfil completo. O no aparecer. Nadie debería sentirse obligado a participar.",
  },
];

const PRIVACY_ITEMS = [
  "Mostrar u ocultar tu fotografía y tus apellidos",
  "Compartir tu teléfono, tu ciudad o tus redes solo si quieres",
  "Elegir quién puede ver tus fotos, publicaciones y grabaciones",
  "Decidir si aceptas mensajes o si otros pueden editar tu perfil",
  "Retirar tu consentimiento y pedir que se borren tus datos",
];

const STEPS = [
  {
    n: "01",
    title: "Crea el espacio de tu familia",
    text: "Un nombre y tu correo. En menos de un minuto tendrás vuestro rincón privado listo para crecer.",
  },
  {
    n: "02",
    title: "Invita a quien tú quieras",
    text: "Comparte un código o un enlace. Cada familiar elige cómo quiere aparecer, y puede cambiar de opinión después.",
  },
  {
    n: "03",
    title: "Compartid lo que cada uno elija",
    text: "Una foto antigua, un recuerdo en el muro, una historia grabada con voz propia. Sin prisa: la memoria se construye despacio.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-cream">
      {/* Cabecera */}
      <header className="sticky top-0 z-40 border-b border-line/60 bg-cream/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm text-ink/70 md:flex" aria-label="Principal">
            <a href="#todos" className="transition-colors hover:text-ink">Qué incluye</a>
            <a href="#privacidad" className="transition-colors hover:text-ink">Privacidad</a>
            <a href="#como" className="transition-colors hover:text-ink">Cómo funciona</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/entrar" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              Entrar
            </Link>
            <Link href="/registro" className={cn(buttonVariants({ size: "sm" }), "hidden sm:inline-flex")}>
              Crear nuestra familia
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-24 lg:pt-20">
            <div className="relative z-10">
              <p className="kicker animate-rise">Memoria familiar · Privada por diseño</p>
              <h1 className="mt-5 animate-rise font-serif text-[2.85rem] leading-[1.02] text-ink delay-1 sm:text-[3.9rem] lg:text-[4.35rem]">
                Cada familia tiene una historia.
              </h1>
              <p className="mt-5 max-w-xl animate-rise font-serif text-[1.5rem] italic leading-snug text-forest delay-2 sm:text-[1.85rem]">
                Cada persona decide cómo quiere formar parte de ella.
              </p>
              <p className="mt-6 max-w-md animate-rise text-[16.5px] leading-relaxed text-stone delay-3">
                Raíces es un espacio privado para compartir el presente, conservar el pasado y dejar tu voz
                a quienes vienen después. Sin prisas. Sin obligaciones.
              </p>
              <div className="mt-8 flex animate-rise flex-col gap-3 delay-4 sm:flex-row sm:items-center">
                <Link href="/registro" className={buttonVariants({ size: "lg" })}>
                  Crear el espacio de mi familia
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link href="/entrar" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                  Ya tengo una cuenta
                </Link>
              </div>
              <ul className="mt-7 flex animate-rise flex-wrap gap-x-5 gap-y-2 text-[13px] text-stone delay-5">
                <li className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-forest" aria-hidden /> Solo entra vuestra familia
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-forest" aria-hidden /> Tú decides qué se ve de ti
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-forest" aria-hidden /> Tus grabaciones son tuyas
                </li>
              </ul>
            </div>

            {/* Composición visual */}
            <div className="relative mx-auto w-full max-w-[440px] animate-fade sm:max-w-[500px] lg:max-w-none">
              <div className="absolute -right-6 top-4 h-44 w-44 rounded-full bg-sage-light/80 sm:-right-10 sm:h-56 sm:w-56" aria-hidden />
              <div className="absolute -left-4 bottom-16 h-28 w-28 rounded-full border border-sage/50" aria-hidden />

              <div className="relative mx-auto w-[82%] overflow-hidden rounded-t-full rounded-b-[2rem] shadow-lift">
                <div className="relative aspect-[4/5] w-full">
                  <Image
                    src="/images/abuela-con-ninos.jpg"
                    alt="Una abuela sostiene en brazos a su nieto y le sonríe"
                    fill
                    priority
                    sizes="(min-width: 1024px) 420px, 80vw"
                    className="object-cover object-[38%_center]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-ink/25 via-transparent to-transparent" aria-hidden />
                </div>
              </div>

              {/* Polaroid vintage */}
              <div className="absolute -left-1 bottom-6 hidden w-40 -rotate-[5deg] rounded-[1.1rem] border border-line bg-white p-2.5 pb-3 shadow-lift sm:block lg:-left-4">
                <div className="relative aspect-square overflow-hidden rounded-[0.7rem]">
                  <Image
                    src="/images/familia-antigua-grupo.jpg"
                    alt=""
                    fill
                    sizes="160px"
                    className="object-cover object-center saturate-[0.8] sepia-[0.2]"
                  />
                </div>
                <p className="mt-2 text-center font-serif text-[12px] italic text-ink/70">Cuatro generaciones</p>
              </div>

              {/* Tarjeta de voz */}
              <div className="absolute -right-1 bottom-8 flex w-[228px] items-center gap-3 rounded-[1.3rem] border border-line bg-white/95 px-4 py-3 shadow-lift backdrop-blur sm:-right-2 lg:-right-6">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-cream">
                  <AudioLines className="h-4.5 w-4.5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-[15px] text-ink">Mi voz, mi historia</p>
                  <p className="truncate text-[11px] text-stone">Abuela Carmen · 2:14</p>
                  <div className="mt-1.5 flex h-4 items-end gap-[3px]" aria-hidden>
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((i) => (
                      <span
                        key={i}
                        className="w-[3px] origin-bottom rounded-full bg-sage"
                        style={{
                          height: `${[9, 14, 7, 16, 11, 6, 13, 8, 15, 10, 6, 12, 9, 14, 7][i]}px`,
                          animation: `wave 1.8s ease-in-out ${i * 0.11}s infinite`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <p className="mt-5 text-center font-serif text-[1.02rem] italic text-stone">
                «Lo que recordamos juntos, nunca se pierde.»
              </p>
            </div>
          </div>

          {/* Cinta de secciones */}
          <div className="border-y border-line/70 bg-cream">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-5 py-4 text-[12px] uppercase tracking-[0.16em] text-stone/80 sm:px-8">
              <span>Árbol genealógico</span><span aria-hidden>·</span>
              <span>Nuestro Muro</span><span aria-hidden>·</span>
              <span>Mi voz, mi historia</span><span aria-hidden>·</span>
              <span>Álbum de recuerdos</span><span aria-hidden>·</span>
              <span>Mensajes privados</span>
            </div>
          </div>
        </section>

        {/* Qué incluye */}
        <section id="todos" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20 sm:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="kicker">Todo lo que os une</p>
            <h2 className="mt-3 font-serif text-[2.3rem] leading-[1.08] text-ink sm:text-[3rem]">
              Un lugar para el presente, el pasado y lo que está por venir.
            </h2>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-stone">
              No es una red social más ni un panel lleno de botones. Es el álbum familiar de siempre,
              con la sencillez de hoy y la privacidad por delante.
            </p>
          </div>

          <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="border-t border-line pt-6">
                <span className="inline-grid h-11 w-11 place-items-center rounded-full bg-sage-mist text-forest">
                  <f.icon className="h-[21px] w-[21px]" strokeWidth={1.6} aria-hidden />
                </span>
                <h3 className="mt-5 font-serif text-[1.35rem] leading-snug text-ink">{f.title}</h3>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-stone text-pretty">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Muro */}
        <section className="mx-auto max-w-6xl px-5 pb-8 sm:px-8 lg:pb-16">
          <div className="grid items-center gap-10 rounded-[2.5rem] border border-line bg-white p-5 sm:p-8 lg:grid-cols-2 lg:gap-16 lg:p-12">
            <div className="relative order-2 aspect-[4/5] overflow-hidden rounded-[2rem] sm:aspect-[5/4] lg:order-1 lg:aspect-[4/5]">
              <Image
                src="/images/madre-e-hijo.jpg"
                alt="Una madre pasea a su hijo a hombros junto a un molino antiguo"
                fill
                sizes="(min-width: 1024px) 480px, 90vw"
                className="object-cover"
              />
            </div>
            <div className="order-1 lg:order-2">
              <p className="kicker">Nuestro Muro</p>
              <h2 className="mt-3 font-serif text-[2.1rem] leading-[1.1] text-ink sm:text-[2.6rem]">
                Como una sobremesa que no se acaba nunca.
              </h2>
              <p className="mt-4 text-[16px] leading-relaxed text-stone">
                Publica una foto, cuenta un recuerdo, felicita un cumpleaños. Los demás responden con
                un corazón, una sonrisa o un comentario. Y tú eliges quién puede ver cada cosa.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {["❤️", "🥰", "😂", "👏", "🤗", "🎂"].map((e, i) => (
                  <span
                    key={e}
                    className="grid h-10 w-10 place-items-center rounded-full border border-line bg-cream text-lg"
                    style={{ transform: `rotate(${[-6, 4, -3, 5, -2, 6][i]}deg)` }}
                    aria-hidden
                  >
                    {e}
                  </span>
                ))}
              </div>
              <p className="mt-5 font-serif text-[1.05rem] italic text-forest">
                «Abuela, mira lo que encontré en el cajón.»
              </p>
            </div>
          </div>
        </section>

        {/* Voz */}
        <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
            <div>
              <p className="kicker">Mi voz, mi historia</p>
              <h2 className="mt-3 font-serif text-[2.1rem] leading-[1.1] text-ink sm:text-[2.6rem]">
                Que tu voz no se pierda con el tiempo.
              </h2>
              <p className="mt-4 text-[16px] leading-relaxed text-stone">
                Un diario de vida en audio, sencillo y emocionante. Graba desde el móvil, por capítulos:
                tu infancia, tus viajes, las personas que te marcaron. Escúchalo antes de guardarlo y
                vuelve a grabarlo si quieres. El audio original siempre queda en tu poder.
              </p>
              <ul className="mt-6 space-y-3 text-[15px] text-ink/85">
                {[
                  "Grabar, pausar y continuar cuando te apetezca",
                  "Títulos y capítulos que ordenan tu historia",
                  "«Preguntas para recordar» cuando no sepas por dónde empezar",
                  "Privacidad a tu medida: solo tú, personas elegidas o tu familia",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative rounded-[2.5rem] bg-forest px-6 py-8 text-cream sm:px-10 sm:py-10">
              <div className="grain pointer-events-none absolute inset-0 rounded-[2.5rem]" aria-hidden />
              <p className="text-[11px] uppercase tracking-[0.22em] text-sage">Capítulo 3 · Mi juventud</p>
              <h3 className="mt-2 font-serif text-[1.9rem] leading-tight text-cream">
                «El día que cogí el tren a Barcelona»
              </h3>
              <div className="mt-7 flex items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-cream text-forest" aria-hidden>
                  <AudioLines className="h-5 w-5" />
                </span>
                <div className="flex h-12 flex-1 items-center gap-[3px]" aria-hidden>
                  {Array.from({ length: 44 }).map((_, i) => (
                    <span
                      key={i}
                      className="flex-1 rounded-full bg-sage/80"
                      style={{ height: `${10 + ((i * 7) % 9) * 3.6}px`, opacity: i < 17 ? 1 : 0.4 }}
                    />
                  ))}
                </div>
                <span className="text-[13px] tabular-nums text-cream/75">4:02</span>
              </div>
              <div className="mt-7 space-y-2">
                {[
                  ["01", "Mi infancia", "8:41"],
                  ["02", "Mis padres y mis abuelos", "6:15"],
                  ["03", "Mi juventud", "4:02"],
                ].map(([n, t, d], i) => (
                  <div
                    key={n}
                    className={cn(
                      "flex items-center justify-between rounded-2xl px-4 py-3 text-sm",
                      i === 2 ? "bg-cream/15 text-cream" : "bg-white/[0.06] text-cream/70",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <span className="font-serif text-sage">{n}</span>
                      {t}
                    </span>
                    <span className="text-[12px] tabular-nums">{d}</span>
                  </div>
                ))}
              </div>
              <p className="mt-6 text-center text-[12px] italic text-cream/60">
                «Para mis nietos: si algún día queréis saber cómo era yo de joven, dadle al play.»
              </p>
            </div>
          </div>
        </section>

        {/* Privacidad */}
        <section id="privacidad" className="scroll-mt-20 px-5 sm:px-8">
          <div className="mx-auto max-w-6xl rounded-[2.75rem] bg-forest px-6 py-14 text-cream sm:px-12 sm:py-16 lg:px-16">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-sage">
                  Privacidad y participación voluntaria
                </p>
                <h2 className="mt-4 font-serif text-[2.1rem] leading-[1.1] text-cream sm:text-[2.7rem]">
                  La privacidad no es un ajuste escondido.
                  <span className="block italic text-sage-soft">Es la forma en que te tratamos.</span>
                </h2>
                <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-cream/80">
                  Aquí nadie está obligado a nada. Puedes aparecer solo con tu nombre y tu parentesco,
                  o no aparecer. Puedes no subir ni una foto. Y todo lo que decidas se puede cambiar.
                </p>
                <div className="mt-7 flex items-start gap-3 rounded-3xl bg-cream/10 p-5">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sage" aria-hidden />
                  <p className="text-[14.5px] leading-relaxed text-cream/90">
                    <strong className="font-medium text-cream">Ni los administradores de tu familia</strong>{" "}
                    pueden anular tus preferencias de privacidad. Solo tú decides qué se muestra de ti.
                  </p>
                </div>
              </div>
              <ul className="space-y-3 self-center">
                {PRIVACY_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-2xl bg-cream/[0.07] px-4 py-3.5 text-[15px] leading-snug text-cream/90"
                  >
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sage text-forest-ink" aria-hidden>
                      <Check className="h-3 w-3" />
                    </span>
                    {item}
                  </li>
                ))}
                <li className="flex items-start gap-3 px-4 pt-2 text-[13.5px] leading-relaxed text-cream/65">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden />
                  Tus fotos, audios y mensajes se guardan en almacenamiento privado. Nunca son públicos.
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20 sm:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="kicker">Empezar es sencillo</p>
            <h2 className="mt-3 font-serif text-[2.3rem] leading-[1.08] text-ink sm:text-[2.9rem]">
              Tres pasos y vuestra historia ya está en marcha.
            </h2>
          </div>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n}>
                <span className="font-serif text-[2.6rem] leading-none text-sage">{s.n}</span>
                <h3 className="mt-4 font-serif text-[1.5rem] leading-snug text-ink">{s.title}</h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-stone text-pretty">{s.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-10 flex items-start gap-2.5 rounded-2xl border border-line bg-white px-5 py-4 text-[14px] leading-relaxed text-stone">
            <Sprout className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
            <span>
              <strong className="font-medium text-ink">No hace falta que nadie tenga cuenta.</strong> Quien
              prefiera quedarse fuera de la red puede aparecer en el árbol como vínculo genealógico,
              solo con su nombre y su parentesco.
            </span>
          </p>
        </section>

        {/* Llamada final */}
        <section className="px-5 pb-20 sm:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <p className="mx-auto max-w-3xl font-serif text-[2rem] italic leading-[1.2] text-ink sm:text-[2.7rem]">
              «Preservar la memoria de una familia es la forma más bonita de cuidarla.»
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/registro" className={buttonVariants({ size: "lg" })}>
                Empezar nuestro espacio
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/entrar" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                Entrar en mi familia
              </Link>
            </div>
            <p className="mt-4 text-[13px] text-stone">
              Puedes empezar solo con tu nombre. Añadir el resto, cuando quieras.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo compact />
            <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-stone">
              Un lugar privado para que las familias compartan su presente y conserven su memoria.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-stone">
            <Link href="/privacidad" className="hover:text-ink">Privacidad</Link>
            <Link href="/creditos" className="hover:text-ink">Créditos de imágenes</Link>
            <Link href="/entrar" className="hover:text-ink">Entrar</Link>
            <span>© {new Date().getFullYear()} Raíces</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
