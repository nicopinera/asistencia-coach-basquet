import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BallChart } from "@/components/BallChart";
import { buttonClasses } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { BigNumber, Kpis, monthKpis } from "@/components/Kpis";
import { MonthPicker } from "@/components/MonthPicker";
import { PerfectCards } from "@/components/PerfectCards";
import { RankingList } from "@/components/RankingList";
import { Segmented } from "@/components/Segmented";
import { LoadingRegion, SkeletonBlock } from "@/components/Skeleton";
import { MonthsTable, SeasonsTable } from "@/components/StatsTables";
import { getMonthGrid } from "@/data/attendances";
import { getCategory, type Category } from "@/data/categories";
import { getSeasonReport } from "@/data/season-report";
import { getCategoryMonths, getMonthRanking } from "@/data/stats";
import { heldSessions, presentBySession } from "@/domain/grid";
import {
  dayOfMonth,
  monthName,
  parseMonth,
  previousMonth,
} from "@/domain/months";
import { formatDate } from "@/domain/players";
import { todayInArgentina } from "@/domain/season";
import { percent, percentLabel, signed, sumBy } from "@/domain/stats";

type Props = PageProps<"/clubes/[clubId]/categorias/[categoryId]/estadisticas">;

const NO_DATA = {
  title: "Todavía no hay estadísticas",
  description: "Cuando tomes asistencia, las estadísticas se van a ver acá.",
};

const COLUMNS =
  "grid gap-x-14 gap-y-7 md:grid-cols-[13rem_minmax(0,1fr)] md:items-start";

async function MonthStats({
  category,
  month,
  today,
}: {
  category: Category;
  month: string;
  today: string;
}) {
  const [grid, months, ranking] = await Promise.all([
    getMonthGrid(category.id, month),
    getCategoryMonths(category.id),
    getMonthRanking(category.id, month),
  ]);
  const held = heldSessions(grid, today);
  const stats = months.find((m) => m.month.startsWith(month));
  if (!stats || held.length === 0) {
    return (
      <EmptyState
        title="Sin clases dadas este mes"
        description="Elegí otro mes o cargá las clases en la pestaña Clases."
      />
    );
  }
  const before = months.find((m) => m.month.startsWith(previousMonth(month)));
  const beforeValue = before && percent(before.present, before.applicable);
  const totals = presentBySession(grid);
  return (
    <>
      <div className={COLUMNS}>
        <div className="flex flex-col gap-5">
          <BigNumber
            value={percentLabel(percent(stats.present, stats.applicable))}
            label={
              beforeValue == null
                ? "asistencia del mes"
                : `asistencia del mes. En ${monthName(previousMonth(month))}, ${beforeValue}%.`
            }
          />
          <Kpis items={monthKpis(stats)} />
        </div>
        <BallChart
          title="Presentes por clase"
          bars={held.map((session) => ({
            label: String(dayOfMonth(session.held_on)),
            value: totals[session.id],
          }))}
        />
      </div>
      <PerfectCards ranking={ranking} sessionsHeld={held.length} />
      <section className="flex flex-col gap-2">
        <h2 className="text-xl">Ranking del mes</h2>
        <RankingList
          rows={ranking}
          sessionsHeld={held.length}
          clubId={category.club_id}
        />
      </section>
    </>
  );
}

async function YearStats({
  category,
  today,
}: {
  category: Category;
  today: string;
}) {
  const { months, season, ranking } = await getSeasonReport(category, today);
  if (months.length === 0) return <EmptyState {...NO_DATA} />;
  const sessions = sumBy(months, (m) => m.sessions);
  return (
    <>
      <div className={COLUMNS}>
        <BigNumber
          value={String(sessions)}
          label={`${sessions === 1 ? "clase" : "clases"} en el año, con ${percentLabel(percent(season.present, season.applicable))} de asistencia`}
        />
        <BallChart
          title="Jugadores activos por mes"
          bars={months.map((m) => ({
            label: monthName(m.month.slice(0, 7), "short"),
            value: m.active,
          }))}
        />
      </div>
      <section className="flex flex-col gap-2">
        <h2 className="text-xl">Mes a mes</h2>
        <MonthsTable months={months} season={season} />
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-xl">Ranking del año</h2>
        <RankingList
          rows={ranking}
          sessionsHeld={0}
          clubId={category.club_id}
        />
      </section>
    </>
  );
}

async function InterannualStats({
  category,
  today,
}: {
  category: Category;
  today: string;
}) {
  const { season, previous, seasons, comparison } = await getSeasonReport(
    category,
    today,
  );
  const year = category.season_year;
  if (!previous) {
    return (
      <EmptyState
        title={`No hay una ${category.name} en ${year - 1}`}
        description="El interanual compara la categoría con la del mismo nombre del año anterior, en el mismo club."
      />
    );
  }
  const now = percent(season.present, season.applicable);
  const before = percent(previous.present, previous.applicable);
  return (
    <>
      <div className={COLUMNS}>
        <BigNumber
          value={now === null || before === null ? "–" : signed(now - before)}
          label={`puntos de asistencia contra ${year - 1}`}
        />
        {comparison.length > 0 && (
          <BallChart
            title="Asistencia de cada mes, en porcentaje"
            compare={[String(year - 1), String(year)]}
            bars={comparison.map((m) => ({
              label: monthName(m.month.slice(0, 7), "short"),
              value: m.value,
              previous: m.previous,
            }))}
          />
        )}
      </div>
      <section className="flex flex-col gap-2">
        <h2 className="text-xl">Año contra año</h2>
        <SeasonsTable seasons={seasons} />
        <p className="text-sm text-muted">
          Cambio: {year} contra {year - 1}.
          {today.startsWith(String(year)) &&
            ` ${year} llega hasta el ${formatDate(today)}.`}
        </p>
      </section>
    </>
  );
}

// US-402 y US-403. Lee la URL y la base (datos del request): va dentro de <Suspense>.
async function Stats({ params, searchParams }: Props) {
  const { clubId, categoryId } = await params;
  const { ver, mes } = await searchParams;
  // El layout ya da 404 en estos casos, pero la página se renderiza en paralelo con él.
  const category = await getCategory(categoryId);
  if (!category || category.club_id !== clubId) notFound();

  const today = todayInArgentina();
  const month = parseMonth(mes, category.season_year, today);
  const basePath = `/clubes/${clubId}/categorias/${categoryId}`;
  const statsPath = `${basePath}/estadisticas`;
  const view = ver === "anio" || ver === "interanual" ? ver : "mes";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Período"
            options={[
              { href: statsPath, label: "Mes", active: view === "mes" },
              {
                href: `${statsPath}?ver=anio`,
                label: "Año",
                active: view === "anio",
              },
              {
                href: `${statsPath}?ver=interanual`,
                label: "Interanual",
                active: view === "interanual",
              },
            ]}
          />
          {view === "mes" ? (
            <MonthPicker
              basePath={statsPath}
              month={month}
              seasonYear={category.season_year}
            />
          ) : (
            <strong className="text-lg font-semibold">
              Temporada {category.season_year}
            </strong>
          )}
        </div>
        <Link
          href={
            view === "mes"
              ? `${basePath}/informe/mes?mes=${month}`
              : `${basePath}/informe/anio`
          }
          className={`${buttonClasses("secondary")} max-sm:w-full`}
        >
          Descargar PDF
        </Link>
      </div>
      {view === "mes" ? (
        <MonthStats category={category} month={month} today={today} />
      ) : view === "anio" ? (
        <YearStats category={category} today={today} />
      ) : (
        <InterannualStats category={category} today={today} />
      )}
    </>
  );
}

function StatsSkeleton() {
  return (
    <LoadingRegion className="flex flex-col gap-7">
      <SkeletonBlock className="h-12 w-72 max-w-full" />
      <div className={COLUMNS}>
        <SkeletonBlock className="h-24 w-44" />
        <SkeletonBlock className="h-60 w-full" />
      </div>
      <SkeletonBlock className="h-72 w-full" />
    </LoadingRegion>
  );
}

// El fallback es parte del shell prefetcheado: al tocar la pestaña se ve al instante.
export default function CategoryStatsPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<StatsSkeleton />}>
      <Stats params={params} searchParams={searchParams} />
    </Suspense>
  );
}
