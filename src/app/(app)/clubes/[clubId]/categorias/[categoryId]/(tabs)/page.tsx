import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BallChart } from "@/components/BallChart";
import { buttonClasses } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { BigNumber, Kpis, monthKpis } from "@/components/Kpis";
import { MonthGrid } from "@/components/MonthGrid";
import { MonthPicker } from "@/components/MonthPicker";
import { PerfectCards } from "@/components/PerfectCards";
import { Segmented } from "@/components/Segmented";
import { LoadingRegion, SkeletonBlock } from "@/components/Skeleton";
import { getMonthGrid } from "@/data/attendances";
import { getCategory } from "@/data/categories";
import { getCategoryMonths, getMonthRanking } from "@/data/stats";
import { heldSessions, presentBySession } from "@/domain/grid";
import { dayOfMonth, parseMonth, weekday } from "@/domain/months";
import { todayInArgentina } from "@/domain/season";
import { lowestAttendance, percent, percentLabel } from "@/domain/stats";

type Props = PageProps<"/clubes/[clubId]/categorias/[categoryId]">;

// US-303: el mes de la categoría. Lee la URL y la base (datos del request): va en <Suspense>.
async function Month({ params, searchParams }: Props) {
  const { clubId, categoryId } = await params;
  const { mes, orden } = await searchParams;

  // El layout ya da 404 en estos casos, pero la página se renderiza en paralelo con él.
  // getCategory usa cache(): comparte la consulta con el layout (una sola por request).
  const category = await getCategory(categoryId);
  if (!category || category.club_id !== clubId) notFound();

  const today = todayInArgentina();
  const month = parseMonth(mes, category.season_year, today);
  const byName = orden === "apellido";
  const [grid, months, ranking] = await Promise.all([
    getMonthGrid(category.id, month),
    getCategoryMonths(category.id),
    getMonthRanking(category.id, month),
  ]);
  const basePath = `/clubes/${clubId}/categorias/${categoryId}`;
  const stats = months.find((m) => m.month.startsWith(month));
  const held = heldSessions(grid, today);
  // Incluye la de hoy aunque falte tomarla.
  const last = grid.sessions.findLast((s) => s.held_on <= today);
  const totals = presentBySession(grid);
  const lowest = lowestAttendance(ranking, 3);
  // La grilla viene por apellido; el orden del ranking lo da la base.
  const position = new Map(ranking.map((row, i) => [row.player_id, i]));
  const rows = byName
    ? grid.rows
    : grid.rows.toSorted(
        (a, b) =>
          (position.get(a.player.id) ?? 0) - (position.get(b.player.id) ?? 0),
      );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthPicker
          basePath={byName ? `${basePath}?orden=apellido` : basePath}
          month={month}
          seasonYear={category.season_year}
        />
        {grid.sessions.length > 0 && grid.rows.length > 0 && (
          <div className="flex gap-2.5 max-sm:w-full max-sm:[&>*]:flex-1 max-sm:[&>*]:px-2">
            <Link
              href={`${basePath}/informe/mes?mes=${month}`}
              className={buttonClasses("secondary")}
            >
              Descargar PDF
            </Link>
            {last && (
              <Link
                href={`${basePath}/clases/${last.id}`}
                className={buttonClasses()}
              >
                {last.held_on === today
                  ? "Tomar asistencia"
                  : `Clase del ${weekday(last.held_on, "short")} ${dayOfMonth(last.held_on)}`}
              </Link>
            )}
          </div>
        )}
      </div>

      {grid.sessions.length === 0 ? (
        <EmptyState
          title="No hay clases este mes"
          description="Cargá las clases del mes para tomar asistencia."
        >
          <Link
            href={`${basePath}/clases?mes=${month}`}
            className={buttonClasses("secondary")}
          >
            Ir a Clases
          </Link>
        </EmptyState>
      ) : grid.rows.length === 0 ? (
        <EmptyState
          title="No hay jugadores este mes"
          description="Dá de alta a los jugadores para ver su asistencia."
        >
          <Link
            href={`${basePath}/jugadores`}
            className={buttonClasses("secondary")}
          >
            Ir a Jugadores
          </Link>
        </EmptyState>
      ) : (
        <>
          {stats && (
            <div className="grid gap-x-12 gap-y-7 md:grid-cols-[13rem_minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)_17rem]">
              <div className="flex flex-col gap-5">
                <BigNumber
                  value={percentLabel(percent(stats.present, stats.applicable))}
                  label="asistencia del mes"
                />
                <Kpis items={monthKpis(stats)} />
              </div>
              {held.length > 0 && (
                <BallChart
                  title="Presentes por clase"
                  bars={held.map((session) => ({
                    label: String(dayOfMonth(session.held_on)),
                    value: totals[session.id],
                  }))}
                />
              )}
              <div className="flex min-w-0 flex-col gap-5 md:max-lg:col-span-2">
                <PerfectCards ranking={ranking} sessionsHeld={held.length} />
                {lowest.length > 0 && (
                  <section>
                    <h2 className="text-base">Los que menos vinieron</h2>
                    <ul>
                      {lowest.map((row) => (
                        <li
                          key={row.player_id}
                          className="flex min-h-11 items-center justify-between gap-3 border-b border-line"
                        >
                          <span className="min-w-0 truncate">
                            {row.first_name} {row.last_name}
                          </span>
                          <span className="whitespace-nowrap text-muted">
                            {row.present} de {row.applicable}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            </div>
          )}

          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl">Clase por clase</h2>
              <Segmented
                label="Orden"
                options={[
                  {
                    href: `${basePath}?mes=${month}&orden=apellido`,
                    label: "Por apellido",
                    active: byName,
                  },
                  {
                    href: `${basePath}?mes=${month}`,
                    label: "Ranking",
                    active: !byName,
                  },
                ]}
              />
            </div>
            <MonthGrid
              grid={{ ...grid, rows }}
              ranking={ranking}
              today={today}
              clubId={clubId}
              categoryId={categoryId}
            />
            <p className="text-sm text-muted">
              Tocá el día de una clase para tomar o corregir su asistencia.
              Recuadro vacío: clase de prueba.
            </p>
          </section>
        </>
      )}
    </>
  );
}

// Forma de la página (selector, números, gráfico y filas) mientras llegan los datos.
function MonthSkeleton() {
  return (
    <LoadingRegion className="flex flex-col gap-7">
      <SkeletonBlock className="h-12 w-60" />
      <div className="grid gap-7 md:grid-cols-[13rem_minmax(0,1fr)]">
        <SkeletonBlock className="h-24 w-44" />
        <SkeletonBlock className="h-60 w-full" />
      </div>
      <div className="flex flex-col gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <SkeletonBlock key={i} className="h-10 w-full" />
        ))}
      </div>
    </LoadingRegion>
  );
}

// El fallback es parte del shell prefetcheado: al tocar la pestaña se ve al instante.
export default function CategoryMonthPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<MonthSkeleton />}>
      <Month params={params} searchParams={searchParams} />
    </Suspense>
  );
}
