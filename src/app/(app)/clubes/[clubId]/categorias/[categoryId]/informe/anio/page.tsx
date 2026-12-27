import { Suspense } from "react";
import { BallChart } from "@/components/BallChart";
import { EmptyState } from "@/components/EmptyState";
import { BigNumber } from "@/components/Kpis";
import { RankingList } from "@/components/RankingList";
import { Report, ReportSheet } from "@/components/Report";
import { MonthsTable, SeasonsTable } from "@/components/StatsTables";
import { getSeasonReport } from "@/data/season-report";
import { monthName } from "@/domain/months";
import { paginate } from "@/domain/pages";
import { formatDate } from "@/domain/players";
import { todayInArgentina } from "@/domain/season";
import { percent, percentLabel, sumBy } from "@/domain/stats";
import { loadReport } from "../load";
import { SheetSkeleton } from "../loading-sheet";

type Props = PageProps<"/clubes/[clubId]/categorias/[categoryId]/informe/anio">;

// US-503: la temporada en hojas A4 apaisadas, con el interanual si hay con qué comparar.
async function YearReport({ params }: Pick<Props, "params">) {
  const { category, subtitle, basePath } = await loadReport(params);
  const today = todayInArgentina();
  const { months, season, previous, seasons, comparison, ranking } =
    await getSeasonReport(category, today);
  if (months.length === 0) {
    return (
      <EmptyState
        title="Todavía no hay nada para imprimir"
        description="El informe necesita jugadores o clases en la temporada."
      />
    );
  }

  const year = category.season_year;
  const sessions = sumBy(months, (m) => m.sessions);
  const rankingPages = paginate(ranking, 40);
  const sheet = {
    title: `${category.name}, temporada ${year}`,
    subtitle,
    pages: 1 + rankingPages.length,
    date: formatDate(today),
  };
  const label = (month: string) => monthName(month.slice(0, 7), "short");

  return (
    <Report
      backHref={`${basePath}/estadisticas?ver=anio`}
      orientation="landscape"
    >
      <ReportSheet {...sheet} page={1}>
        <div className="grid grid-cols-[190px_minmax(0,1fr)] gap-10">
          <BigNumber
            value={percentLabel(percent(season.present, season.applicable))}
            label={`de asistencia, ${sessions} ${sessions === 1 ? "clase" : "clases"}`}
          />
          {comparison.length > 0 ? (
            <BallChart
              title="Asistencia de cada mes, en porcentaje"
              height={200}
              compare={[String(year - 1), String(year)]}
              bars={comparison.map((m) => ({ ...m, label: label(m.month) }))}
            />
          ) : (
            <BallChart
              title="Jugadores activos por mes"
              height={200}
              bars={months.map((m) => ({
                label: label(m.month),
                value: m.active,
              }))}
            />
          )}
        </div>
        <div
          className={`grid items-start gap-11 ${previous ? "grid-cols-[1.35fr_1fr]" : ""}`}
        >
          <section>
            <h2 className="mb-1 text-lg">Mes a mes</h2>
            <MonthsTable months={months} season={season} />
          </section>
          {previous && (
            <section>
              <h2 className="mb-1 text-lg">Año contra año</h2>
              <SeasonsTable seasons={seasons} />
              <p className="mt-2 text-[13px] text-muted">
                Cambio: {year} contra {year - 1}.
              </p>
            </section>
          )}
        </div>
      </ReportSheet>
      {rankingPages.map((rows, i) => (
        <ReportSheet key={i} {...sheet} page={i + 2}>
          <section>
            <h2 className="mb-1 text-lg">Ranking del año</h2>
            <RankingList rows={rows} sessionsHeld={0} />
          </section>
        </ReportSheet>
      ))}
    </Report>
  );
}

export default function YearReportPage({ params }: Props) {
  return (
    <Suspense fallback={<SheetSkeleton />}>
      <YearReport params={params} />
    </Suspense>
  );
}
