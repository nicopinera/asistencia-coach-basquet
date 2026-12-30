import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/Button";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Guía de uso" };

// Sin sesión ni base: estática, se genera en el build.
const STEPS = [
  {
    title: "Creá tu club",
    text: "En Clubes, escribí el nombre en “Nuevo club” y tocá Crear club. Si dirigís en varios clubes o escuelitas, creá uno por cada uno.",
  },
  {
    title: "Creá las categorías",
    text: "Entrá al club. Las categorías son por temporada (año): elegí el año arriba, escribí el nombre en “Nueva categoría” (por ejemplo, U13) y tocá Crear categoría.",
  },
  {
    title: "Dá de alta a los jugadores",
    text: "Entrá a la categoría, pestaña Jugadores. Completá nombre, apellido, año de nacimiento (opcional) y la fecha de alta, y tocá Agregar jugador. La fecha de alta es el día que empezó: así la app sabe quién es nuevo.",
  },
  {
    title: "Planificá las clases del mes",
    text: "En la categoría, pestaña Clases, elegí el mes con las flechas y agregá cada día que hubo (o va a haber) entrenamiento. Si te equivocaste de fecha, entrá a la clase y usá “Cambiar fecha o eliminar la clase”.",
  },
  {
    title: "Planificá la clase",
    text: "Entrá a la clase y abrí “Plan de la clase”: escribí qué vas a trabajar (un renglón por ejercicio) y tocá Guardar plan. Lo tenés a mano en la cancha, arriba de la asistencia. En la lista de clases, las que tienen plan dicen “Con plan”.",
  },
  {
    title: "Tomá asistencia",
    text: "Al abrir la app, “Hoy” te muestra las clases del día: tocá Tomar asistencia y marcá a los que vinieron (los demás quedan ausentes). Los cuadraditos son sus clases anteriores del mes: lleno si vino, vacío si faltó. Si vino un chico nuevo, usá “Agregar jugador”: con nombre y apellido alcanza, y el resto se completa después en su ficha. Al terminar, tocá Guardar.",
  },
  {
    title: "Revisá el mes",
    text: "Al entrar a la categoría ves el mes: el porcentaje de asistencia, quiénes vinieron a todas y quiénes menos, y la tabla clase por clase (cuadrado lleno si vino, raya si faltó). “Nuevo” marca a quien entró al club ese mes y “Baja” a quien dejó. Cambiá de mes con las flechas y tocá el día de una clase para corregir su asistencia. Una clase sin ningún presente dice “sin cargar” y no cuenta como falta de nadie.",
  },
  {
    title: "Mirá las estadísticas",
    text: "En la pestaña Estadísticas elegí Mes, Año o Interanual. El interanual compara la categoría con la del mismo nombre del año anterior, así que conviene no cambiarle el nombre de un año a otro.",
  },
  {
    title: "Mirá el club entero",
    text: "Al entrar al club ves la temporada hasta hoy: cuántos jugadores pasaron, cuántos son nuevos o dejaron, las clases dadas y la asistencia, en total y por categoría. Quien está en dos categorías cuenta una sola vez. Con Mes ves un mes puntual y con Interanual lo comparás con la temporada anterior.",
  },
  {
    title: "Mirá la trayectoria de un jugador",
    text: "Tocá su nombre en la tabla del mes o en el ranking, o buscalo por apellido en “Jugadores del club y su historial”, en la página del club. Ves cada categoría por la que pasó, cuándo entró, cuándo dejó y a cuántas clases vino. También podés llegar con “Ver historial”, desde la ficha del jugador.",
  },
  {
    title: "Guardá o imprimí un PDF",
    text: "“Descargar PDF” (en el mes y en las estadísticas) y “Descargar listado” (en Jugadores) arman la hoja. Tocá Guardar como PDF y, en la ventana de impresión, elegí “Guardar como PDF” como destino. El listado trae casilleros para marcar a mano.",
  },
  {
    title: "Controlá los aptos médicos",
    text: "En la ficha del jugador cargá la fecha de vencimiento. Cuando se vence, el plantel lo marca solo; con el filtro “Sin apto” ves a quiénes pedírselo.",
  },
  {
    title: "Si vienen chicos a probar",
    text: "En la página del club, en “Clases de prueba”, poné a cuántas clases tiene que venir un chico para dejar de estar a prueba (0 = el club no usa prueba) y tocá Guardar clases de prueba. Al agregar un jugador, marcá “Viene a probar” (desde una clase ya viene marcada). Cuentan las clases a las que vino, en cualquier categoría del club; las faltas no suman. Mientras tanto ves “En prueba · 2 de 3” en el plantel y en la asistencia, y sus clases de prueba con un cuadrado vacío en el mes. Al llegar al número queda confirmado. Si deja durante la prueba, dalo de baja igual: no cuenta como abandono.",
  },
  {
    title: "Si un jugador deja",
    text: "Tocá su nombre en el plantel y usá Dar de baja con la fecha. Cuenta como abandono en las estadísticas. Si vuelve, usá Volver a cargar.",
  },
  {
    title: "Cuando empieza un año nuevo",
    text: "En la página del club, tocá “Iniciar la temporada…”: copiás las categorías del año anterior y pasás a cada jugador a su categoría nueva.",
  },
];

export default function GuiaPage() {
  return (
    <>
      <div className="bg-accent px-6 pb-6 pt-10 text-white">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
          <Link
            href="/"
            className="flex items-center gap-2 self-start text-lg font-bold text-white no-underline"
          >
            <Logo />
            Asistencia a Entrenamientos
          </Link>
          <h1 className="text-4xl">Guía de uso</h1>
        </div>
      </div>
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <p className="text-muted">
          El orden es: club → categorías → jugadores → clases → asistencia.
        </p>
        <ol className="flex flex-col gap-4">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="flex gap-4 border-t border-line pt-4"
            >
              <span
                aria-hidden="true"
                className="w-8 shrink-0 text-3xl font-semibold leading-none text-accent"
              >
                {index + 1}
              </span>
              <div>
                <h2 className="text-xl">{step.title}</h2>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link href="/clubes" className={`${buttonClasses()} self-start`}>
          Empezar
        </Link>
      </main>
    </>
  );
}
