import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Privacidad" };

const SECTIONS = [
  {
    title: "Quién trata tus datos",
    body: "Raíces es una plataforma privada de memoria familiar. Los datos que introduces se guardan en una base de datos PostgreSQL gestionada con Supabase, con acceso restringido a las personas de tu propia familia. Este texto describe el compromiso de la aplicación; si la despliegas para una organización, esa organización será la responsable del tratamiento y deberá adaptar esta página.",
  },
  {
    title: "Qué datos guardamos",
    body: "Los datos que tú decides aportar: tu nombre, correo y contraseña (cifrada), y los datos opcionales de tu ficha (fotografía, apellidos, fechas, ciudad, biografía, teléfono, enlaces), tus publicaciones, comentarios, reacciones, mensajes, grabaciones de voz, fotografías, vídeos y documentos. No pedimos datos de salud, ideología, religión ni origen étnico, y te pedimos que no los incluyas en textos o grabaciones. Las fichas de menores o de personas fallecidas deben crearse solo con el consentimiento de sus padres, tutores o allegados y con la mínima información.",
  },
  {
    title: "Participación voluntaria y consentimiento",
    body: "Nadie está obligado a aparecer con fotografía ni a compartir datos. Cada persona elige entre perfil completo, aparecer solo con foto y nombre, aparecer solo con nombre y parentesco, o no participar. Esa elección puede cambiarse en cualquier momento desde «Configuración y privacidad». Los administradores de la familia pueden invitar y gestionar roles, pero no pueden modificar las preferencias de privacidad de otra persona.",
  },
  {
    title: "Cómo protegemos la información",
    body: "Aplicamos Row Level Security en todas las tablas: cada familia solo puede leer sus propios datos, y dentro de ella cada recurso solo es visible para quien su autor autorice (toda la familia, personas concretas o solo el propio autor). Las fotografías, vídeos y audios se guardan en un almacén privado y se sirven mediante enlaces firmados temporales. Las preferencias de privacidad se protegen además con reglas en la base de datos para que ninguna persona pueda cambiarlas en nombre de otra.",
  },
  {
    title: "Con quién se comparten",
    body: "Con nadie fuera de tu familia. No vendemos datos, no mostramos publicidad y no usamos rastreadores de terceros. Solo se comparten los datos estrictamente necesarios con el proveedor de alojamiento (Supabase) para prestar el servicio.",
  },
  {
    title: "Tus derechos",
    body: "Puedes acceder a tus datos, corregirlos, exportarlos en un archivo JSON, oponerte a su publicación, retirar tu consentimiento y eliminar tu cuenta y todo lo que hayas creado. La exportación y la eliminación están disponibles directamente en «Configuración y privacidad». También puedes registrar una solicitud de eliminación de datos sin borrar tu cuenta, o pedir la retirada de una ficha de una persona sin cuenta. Si consideras que no hemos atendido tus derechos, puedes reclamar ante la autoridad de protección de datos de tu país.",
  },
  {
    title: "Conservación",
    body: "Los datos se conservan mientras tu cuenta siga activa. Si eliminas tu cuenta, se borran de forma inmediata tus datos, publicaciones, grabaciones, fotos y mensajes; tu ficha en el árbol —si tenía vínculo genealógico— permanece como «Perfil reservado» sin ningún dato personal, para no romper la estructura del árbol familiar.",
  },
  {
    title: "Menores y personas fallecidas",
    body: "Las fichas de menores solo deben incluir la información mínima y con el consentimiento de quienes ejerzan su patria potestad. Las fichas de personas fallecidas se limitan a datos biográficos y recuerdos; no se muestran teléfonos, direcciones ni redes sociales y cualquier familiar puede solicitar su retirada.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-dvh bg-cream">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <Link href="/" className="text-[13px] text-stone hover:text-ink">Volver al inicio</Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-20 sm:px-8">
        <p className="kicker">Política de privacidad</p>
        <h1 className="mt-3 font-serif text-[2.5rem] leading-[1.05] text-ink sm:text-[3rem]">
          Tus recuerdos son tuyos. Y de nadie más.
        </h1>
        <p className="mt-4 text-[16px] leading-relaxed text-stone">
          Última actualización: diciembre de 2026. Escrito en lenguaje claro, sin letra pequeña.
        </p>

        <div className="mt-10 space-y-8">
          {SECTIONS.map((s) => (
            <section key={s.title} className="border-t border-line pt-6">
              <h2 className="font-serif text-[1.5rem] leading-snug text-ink">{s.title}</h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-ink/80 text-pretty">{s.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link href="/registro" className={buttonVariants({ size: "md" })}>Crear el espacio de mi familia</Link>
          <Link href="/entrar" className={buttonVariants({ variant: "secondary", size: "md" })}>Entrar</Link>
        </div>
      </main>
    </div>
  );
}
