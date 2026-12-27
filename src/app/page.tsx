import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { getCurrentUserEmail } from "@/data/user";

// Lee la sesión (dato del request): va dentro de <Suspense> para que el resto se prerenderice.
async function Actions() {
  const email = await getCurrentUserEmail();
  if (email) {
    return (
      <Link href="/clubes" className={buttonClasses("onAccent")}>
        Ir a mis clubes
      </Link>
    );
  }
  return (
    <>
      <Link href="/registro" className={buttonClasses("onAccent")}>
        Crear cuenta
      </Link>
      <Link href="/login" className={buttonClasses("onDark")}>
        Ingresar
      </Link>
    </>
  );
}

// TODO(nico): revisar y ajustar los textos; son un borrador armado a partir del CLAUDE.md.
const FEATURES = [
  {
    title: "Tus clubes y categorías",
    text: "Organizá cada club con sus categorías y el plantel de cada una.",
  },
  {
    title: "Asistencia por clase",
    text: "Cargá las clases del mes y marcá quién vino, quién faltó y quién empezó.",
  },
  {
    title: "Estadísticas automáticas",
    text: "Jugadores por mes, nuevos, abandonos, clases dadas y ranking de asistencia.",
  },
];

export default function LandingPage() {
  return (
    <>
      <section className="bg-accent px-6 pb-12 pt-14 text-white">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          <Logo size={48} />
          <h1 className="text-5xl leading-none">
            Asistencia a
            <br />
            Entrenamientos
          </h1>
          <p className="max-w-xl text-lg">
            Bienvenido, entrenador. Dejá la planilla de Excel: tomá asistencia
            en tus clases de básquet y obtené las estadísticas de tus planteles
            sin hacer cuentas.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Suspense>
              <Actions />
            </Suspense>
          </div>
          <Link href="/guia" className="self-start text-white">
            ¿Primera vez? Mirá la guía de uso
          </Link>
        </div>
      </section>
      <main className="mx-auto grid w-full max-w-3xl gap-4 px-6 py-10 sm:grid-cols-3 sm:gap-8">
        {FEATURES.map((feature) => (
          <article
            key={feature.title}
            className="border-t-[1.5px] border-foreground pt-3"
          >
            <h2 className="text-xl">{feature.title}</h2>
            <p className="text-muted">{feature.text}</p>
          </article>
        ))}
      </main>
    </>
  );
}
