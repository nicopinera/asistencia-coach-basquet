import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DateForm } from "@/components/DateForm";
import { EmptyState } from "@/components/EmptyState";
import { LinkList } from "@/components/LinkList";
import { MonthPicker } from "@/components/MonthPicker";
import {
  CardListSkeleton,
  FieldSkeleton,
  LoadingRegion,
  SkeletonBlock,
} from "@/components/Skeleton";
import { getCategory } from "@/data/categories";
import { listSessions } from "@/data/sessions";
import { createSession } from "@/data/sessions-actions";
import { parseMonth, weekday } from "@/domain/months";
import { formatDate } from "@/domain/players";
import { defaultDateInSeason, todayInArgentina } from "@/domain/season";

type Props = PageProps<"/clubes/[clubId]/categorias/[categoryId]/clases">;

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

// Lee la URL y la base (datos del request): va dentro de <Suspense>.
async function Sessions({ params, searchParams }: Props) {
  const { clubId, categoryId } = await params;
  const { mes } = await searchParams;

  // El layout ya da 404 en estos casos, pero la página se renderiza en paralelo con él.
  // getCategory usa cache(): comparte la consulta con el layout. listSessions necesita la
  // temporada para elegir el mes por defecto, así que va después.
  const category = await getCategory(categoryId);
  if (!category || category.club_id !== clubId) notFound();

  const today = todayInArgentina();
  const month = parseMonth(mes, category.season_year, today);
  const sessions = await listSessions(category.id, month);
  const basePath = `/clubes/${clubId}/categorias/${categoryId}/clases`;

  // AC5: el navegador no deja elegir fuera de la temporada; la base lo vuelve a validar.
  const min = `${category.season_year}-01-01`;
  const max = `${category.season_year}-12-31`;

  return (
    <>
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl">Clases</h2>
        <MonthPicker
          basePath={basePath}
          month={month}
          seasonYear={category.season_year}
        />
        {sessions.length === 0 ? (
          <EmptyState
            title="No hay clases este mes"
            description="Agregá la primera con el formulario de abajo."
          />
        ) : (
          // US-302: tocar la clase abre su toma de asistencia (cambiar fecha y eliminar, ahí).
          <LinkList
            items={sessions.map((session) => ({
              href: `${basePath}/${session.id}`,
              label: `${capitalize(weekday(session.held_on))} ${formatDate(session.held_on)}`,
              // US-306 AC4: cuáles tienen plan.
              detail: [
                session.present > 0
                  ? `${session.present} ${session.present === 1 ? "presente" : "presentes"}`
                  : session.held_on < today
                    ? "Sin cargar"
                    : "Tomar asistencia",
                session.plan !== null && "Con plan",
              ]
                .filter(Boolean)
                .join(" · "),
            }))}
          />
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl">Agregar clase</h2>
        <DateForm
          action={createSession.bind(null, category.id)}
          id="new-session"
          name="held_on"
          label="Fecha"
          defaultValue={defaultDateInSeason(category.season_year, today)}
          min={min}
          max={max}
          submitLabel="Agregar clase"
          pendingLabel="Agregando…"
        />
      </section>
    </>
  );
}

// Forma de la página (selector de mes, lista y alta) mientras llegan los datos.
function SessionsSkeleton() {
  return (
    <LoadingRegion className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl">Clases</h2>
        <div className="flex items-center gap-3">
          <SkeletonBlock className="size-11 rounded-lg" />
          <SkeletonBlock className="h-8 w-40" />
          <SkeletonBlock className="size-11 rounded-lg" />
        </div>
        <CardListSkeleton count={4} />
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl">Agregar clase</h2>
        <FieldSkeleton />
      </section>
    </LoadingRegion>
  );
}

// El fallback es parte del shell prefetcheado: al tocar la pestaña se ve al instante.
export default function CategorySessionsPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<SessionsSkeleton />}>
      <Sessions params={params} searchParams={searchParams} />
    </Suspense>
  );
}
