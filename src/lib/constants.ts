import type { Audience, Participation } from "./types";

export const REACTIONS = [
  { emoji: "❤️", label: "Me encanta" },
  { emoji: "🥰", label: "Qué bonito" },
  { emoji: "😂", label: "Me hace reír" },
  { emoji: "👏", label: "Aplausos" },
  { emoji: "🤗", label: "Un abrazo" },
  { emoji: "🎂", label: "Felicidades" },
] as const;

export const CHAPTERS = [
  "Mi infancia",
  "Mis padres y mis abuelos",
  "Mi juventud",
  "Mi primer trabajo",
  "Mi historia de amor",
  "Mis viajes",
  "Mis mejores recuerdos",
  "Las personas que marcaron mi vida",
  "Lo que quiero transmitir a mis hijos y nietos",
] as const;

export const VOICE_PROMPTS: Record<string, string[]> = {
  "Mi infancia": [
    "¿Cómo era la casa donde creciste? Descríbela como si volvieras a caminar por ella.",
    "¿A qué jugabas de niño o de niña? ¿Quiénes eran tus compañeros de juegos?",
    "¿Cuál era tu comida favorita y quién la preparaba?",
    "Cuenta un día que recuerdes con especial claridad de tu infancia.",
  ],
  "Mis padres y mis abuelos": [
    "¿Cómo era tu madre? ¿Qué gestos o frases suyas recuerdas todavía?",
    "¿Qué admirabas de tu padre?",
    "¿Qué recuerdas de tus abuelos y abuelas?",
    "¿Qué historia familiar te contaban cuando eras pequeño?",
  ],
  "Mi juventud": [
    "¿Cómo era la ciudad o el pueblo donde vivías de joven?",
    "¿Quiénes eran tus mejores amigos y qué hacían juntos?",
    "¿Qué música te acompañaba en esa época?",
    "¿Qué soñabas con ser cuando fueras mayor?",
  ],
  "Mi primer trabajo": [
    "¿Cuál fue tu primer trabajo y cómo llegaste a él?",
    "¿Quién fue tu primer jefe y qué aprendiste de esa persona?",
    "¿Cómo era un día cualquiera en tu primer empleo?",
    "¿Qué consejo le darías a alguien que empieza a trabajar?",
  ],
  "Mi historia de amor": [
    "¿Cómo conociste a tu pareja o a la persona que marcó tu vida?",
    "¿Qué recuerdas de vuestra primera cita o del primer día juntos?",
    "¿Cuál fue el momento en que supiste que era alguien importante?",
    "¿Qué consejo le darías a alguien que se enamora?",
  ],
  "Mis viajes": [
    "¿Cuál fue el viaje que más te marcó y por qué?",
    "¿Qué lugar del mundo te gustaría volver a ver?",
    "¿Qué has aprendido de otros países o culturas?",
    "Cuenta una anécdota divertida de alguno de tus viajes.",
  ],
  "Mis mejores recuerdos": [
    "¿Cuál es el recuerdo más feliz que guardas de tu vida?",
    "¿Qué día te gustaría volver a vivir?",
    "¿Qué pequeñas cosas te hacían feliz y sigues disfrutando?",
    "¿Qué momento con tu familia recuerdas con especial cariño?",
  ],
  "Las personas que marcaron mi vida": [
    "¿Quién fue la persona más importante en tu vida? ¿Por qué?",
    "¿Qué maestro, amigo o vecino te enseñó algo que nunca olvidaste?",
    "¿Qué personas te ayudaron cuando más lo necesitabas?",
    "¿De quién te hubiera gustado despedirte o agradecerle algo?",
  ],
  "Lo que quiero transmitir a mis hijos y nietos": [
    "¿Qué valores que te enseñaron quieres que duren en tu familia?",
    "¿Qué consejo le darías a tus nietos o a los jóvenes de tu familia?",
    "¿Qué tradiciones familiares te gustaría que se conservaran?",
    "Si tuvieras que resumir lo que has aprendido en la vida, ¿qué dirías?",
  ],
};

export const PARTICIPATION_OPTIONS: {
  value: Participation;
  title: string;
  description: string;
  detail: string;
}[] = [
  {
    value: "full",
    title: "Quiero un perfil completo",
    description: "Cuento mi historia, comparto fotos y participo en el muro.",
    detail:
      "Tú eliges después, campo por campo, qué se muestra. Podrás cambiar de opinión cuando quieras.",
  },
  {
    value: "photo_name",
    title: "Solo con mi foto y mi nombre",
    description: "Aparezco en el árbol con mi fotografía y mi nombre.",
    detail: "No se muestran apellidos, fechas, ciudad ni biografía. Nada de contacto.",
  },
  {
    value: "name_only",
    title: "Solo con mi nombre y el parentesco",
    description: "Aparezco en el árbol, sin fotografía ni datos personales.",
    detail: "La manera más discreta de formar parte del árbol familiar.",
  },
  {
    value: "none",
    title: "Prefiero no participar por ahora",
    description: "No se mostrarán datos personales sobre mí.",
    detail:
      "Los demás verán únicamente «Perfil reservado». Puedes volver a activar tu participación cuando quieras.",
  },
];

export const AUDIENCE_OPTIONS: {
  value: Audience;
  label: string;
  short: string;
  description: string;
}[] = [
  {
    value: "family",
    label: "Mi familia",
    short: "Mi familia",
    description: "Todas las personas de tu familia con cuenta activa pueden verlo.",
  },
  {
    value: "selected",
    label: "Personas seleccionadas",
    short: "Seleccionadas",
    description: "Solo las personas que elijas.",
  },
  {
    value: "only_me",
    label: "Solo yo",
    short: "Solo yo",
    description: "Privado. Nadie más puede verlo.",
  },
];

export const POST_KINDS: { value: "post" | "memory" | "birthday" | "album"; label: string }[] = [
  { value: "post", label: "Compartir" },
  { value: "memory", label: "Un recuerdo" },
  { value: "birthday", label: "Felicitar" },
  { value: "album", label: "Un álbum" },
];

export const PARTICIPATION_LABEL: Record<Participation, string> = {
  full: "Perfil completo",
  photo_name: "Foto y nombre",
  name_only: "Solo nombre y parentesco",
  none: "No participa",
};

export const AUDIENCE_LABEL: Record<Audience, string> = {
  family: "Mi familia",
  selected: "Personas seleccionadas",
  only_me: "Solo yo",
};

export const SUGGESTED_EMOJIS = ["😊", "❤️", "🥰", "😂", "👏", "🤗", "🎉", "🎂", "🙏", "✨"];

export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
