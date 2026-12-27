import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses } from "@/components/Button";
import { CategoryRows } from "@/components/CategoryRows";
import { EmptyState } from "@/components/EmptyState";
import { Logo } from "@/components/Logo";
import { NameForm } from "@/components/NameForm";
import {
  CardListSkeleton,
  LoadingRegion,
  SkeletonBlock,
} from "@/components/Skeleton";
import { listSeasonCategories } from "@/data/categories";
import { listClubs } from "@/data/clubs";
import { createClub } from "@/data/clubs-actions";
import { listSessionsOn } from "@/data/sessions";
import { getMonthByCategory } from "@/data/stats";
import { dayOfMonth, monthName, weekday } from "@/domain/months";
import { currentSeasonYear, todayInArgentina } from "@/domain/season";

function NewClubForm() {
  return (
    <NameForm
      action={createClub}
      id="club-name"
      label="Nombre del club"
      submitLabel="Crear club"
      pendingLabel="Creando…"
    />
  );
}

// Lo primero que busca un entrenador al abrir la app: la clase de hoy.
function Today({
  today,
  sessions,
}: {
  today: string;
  sessions: Awaited<ReturnType<typeof listSessionsOn>>;
}) {
  return (
    <section className="rounded-2xl bg-accent px-5 pb-2 pt-5 text-white">
      <h1 className="text-[32px]">
        Hoy, {weekday(today)} {dayOfMonth(today)}
      </h1>
      {sessions.length === 0 ? (
        <p className="pb-3 pt-2">
          No tenés clases cargadas para hoy. Se agregan en la pestaña Clases de
          cada categoría.
        </p>
      ) : (
        <ul className="mt-2.5 grid gap-x-10 sm:grid-cols-2">
          {sessions.map(({ id, category }) => (
            <li
              key={id}
              className="flex min-h-19 min-w-0 items-center gap-2.5 border-t border-white/30 py-2"
            >
              <span className="max-[400px]:hidden">
                <Logo size={30} />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <strong className="block truncate text-xl font-semibold">
                  {category.name}
                </strong>
                <span className="block truncate text-[15px]">
                  {category.club.name}
                </span>
              </span>
              <Link
                href={`/clubes/${category.club.id}/categorias/${category.id}/clases/${id}`}
                aria-label={`Tomar asistencia de ${category.name}`}
                className="flex min-h-12 items-center whitespace-nowrap rounded-[10px] bg-white px-3.5 font-semibold text-foreground no-underline"
              >
                Tomar asistencia
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Lee la base con la sesión (dato del request): va dentro de <Suspense>.
async function Clubs() {
  const clubs = await listClubs();
  if (clubs.length === 0) {
    return (
      <>
        <h1 className="text-4xl">Clubes</h1>
        <EmptyState
          title="Todavía no tenés clubes"
          description="Creá el primero para cargar sus categorías y jugadores."
        >
          <div className="w-full max-w-sm text-left">
            <NewClubForm />
          </div>
        </EmptyState>
      </>
    );
  }

  const today = todayInArgentina();
  const [categories, month, sessions] = await Promise.all([
    listSeasonCategories(currentSeasonYear()),
    getMonthByCategory(today.slice(0, 7)),
    listSessionsOn(today),
  ]);

  return (
    <>
      <Today today={today} sessions={sessions} />
      <div className="grid gap-x-14 gap-y-8 sm:grid-cols-2">
        {clubs.map((club) => {
          const own = categories.filter((c) => c.club_id === club.id);
          return (
            <section key={club.id}>
              <h2 className="border-b-[1.5px] border-foreground pb-2 text-2xl">
                <Link href={`/clubes/${club.id}`} className="text-foreground">
                  {club.name}
                </Link>
              </h2>
              {own.length > 0 ? (
                <CategoryRows categories={own} month={month} />
              ) : (
                <p className="py-4 text-muted">
                  Sin categorías este año.{" "}
                  <Link href={`/clubes/${club.id}`}>Entrá para crearlas</Link>
                </p>
              )}
            </section>
          );
        })}
      </div>
      <p className="text-sm text-muted">
        Porcentaje: asistencia de {monthName(today.slice(0, 7))}.
      </p>
      <details>
        <summary
          className={`${buttonClasses("secondary")} cursor-pointer list-none`}
        >
          Nuevo club
        </summary>
        <div className="mt-4 max-w-sm">
          <NewClubForm />
        </div>
      </details>
    </>
  );
}

export default function ClubesPage() {
  return (
    <Suspense
      fallback={
        <LoadingRegion className="flex flex-col gap-7">
          <SkeletonBlock className="h-36 w-full rounded-2xl" />
          <CardListSkeleton />
        </LoadingRegion>
      }
    >
      <Clubs />
    </Suspense>
  );
}
