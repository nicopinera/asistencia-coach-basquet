import { Suspense } from "react";
import { BallChart } from "@/components/BallChart";
import { EmptyState } from "@/components/EmptyState";
import { BigNumber, monthKpis } from "@/components/Kpis";
import { Mark } from "@/components/MonthGrid";
import { PerfectCards } from "@/components/PerfectCards";
import { RankingList } from "@/components/RankingList";
import { Report, ReportSheet } from "@/components/Report";
import { getMonthGrid } from "@/data/attendances";
import { getCategoryMonths, getMonthRanking } from "@/data/stats";
import { heldSessions, presentBySession } from "@/domain/grid";
import { dayOfMonth, monthLabel, parseMonth, weekday } from "@/domain/months";
import { paginate } from "@/domain/pages";
import { formatDate } from "@/domain/players";
import { todayInArgentina } from "@/domain/season";
import { percent, percentLabel } from "@/domain/stats";
import { loadReport } from "../load";
import { SheetSkeleton } from "../loading-sheet";

type Props = PageProps<"/clubes/[clubId]/categorias/[categoryId]/informe/mes">;

// US-503: el mes en hojas A4 apaisadas. Mismas lecturas que la pantalla (AC2).
async function MonthReport({ params, searchParams }: Props) {
  const { category, subtitle, basePath } = await loadReport(params);
  const { mes } = await searchParams;
  const today = todayInArgentina();
  const month = parseMonth(mes, category.season_year, today);
  const [grid, months, ranking] = await Promise.all([
    getMonthGrid(category.id, month),
    getCategoryMonths(category.id),
    getMonthRanking(category.id, month),
  ]);
  const stats = months.find((m) => m.month.startsWith(month));
  const held = heldSessions(grid, today);
  const backHref = `${basePath}?mes=${month}`;
  if (!stats || held.length === 0 || grid.rows.length === 0) {
    return (
      <EmptyState
        title="Todavía no hay nada para imprimir"
        description="El informe necesita al menos una clase dada en el mes."
      />
    );
  }

  const totals = presentBySession(grid);
  const heldIds = new Set(held.map((session) => session.id));
  const byPlayer = new Map(ranking.map((row) => [row.player_id, row]));
  const rankingPages = paginate(ranking, 16, 40);
  // AC3: 25 jugadores entran en una hoja.
  const gridPages = paginate(grid.rows, 25);
  const pages = rankingPages.length + gridPages.length;
  const sheet = {
    title: `${category.name}, ${monthLabel(month)}`,
    subtitle,
    pages,
    date: formatDate(today),
  };

  return (
    <Report backHref={backHref} orientation="landscape">
      {rankingPages.map((rows, i) => (
        <ReportSheet key={`r${i}`} {...sheet} page={i + 1}>
          {i === 0 && (
            <div className="grid grid-cols-[190px_minmax(0,1fr)_auto] gap-10">
              <div className="flex flex-col gap-3">
                <BigNumber
                  value={percentLabel(percent(stats.present, stats.applicable))}
                  label={`de asistencia en ${held.length} ${held.length === 1 ? "clase" : "clases"}`}
                />
                <ul>
                  {monthKpis(stats).map(([value, label]) => (
                    <li key={label}>
                      {value} {label}
                    </li>
                  ))}
                </ul>
              </div>
              <BallChart
                title="Presentes por clase"
                height={220}
                bars={held.map((session) => ({
                  label: `${weekday(session.held_on, "short")} ${dayOfMonth(session.held_on)}`,
                  value: totals[session.id],
                }))}
              />
              <div className="max-w-64">
                <PerfectCards
                  ranking={ranking}
                  sessionsHeld={held.length}
                  limit={2}
                />
              </div>
            </div>
          )}
          <section>
            <h2 className="mb-1 text-lg">Ranking del mes</h2>
            <RankingList rows={rows} sessionsHeld={held.length} />
          </section>
        </ReportSheet>
      ))}
      {gridPages.map((rows, i) => (
        <ReportSheet
          key={`g${i}`}
          {...sheet}
          page={rankingPages.length + i + 1}
        >
          <table className="w-full border-collapse text-[13px] tabular-nums [&_td]:h-[21px] [&_td]:border-b [&_td]:border-line [&_td]:text-center [&_th]:h-[21px] [&_th]:border-b [&_th]:border-line [&_thead_th]:border-b-[1.5px] [&_thead_th]:border-foreground [&_thead_th]:font-semibold">
            <thead>
              <tr>
                <th scope="col" className="text-left">
                  Jugador
                </th>
                {held.map((s) => (
                  <th key={s.id} scope="col">
                    {weekday(s.held_on, "short")} {dayOfMonth(s.held_on)}
                  </th>
                ))}
                <th scope="col">Vino</th>
                <th scope="col">%</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const stat = byPlayer.get(row.player.id);
                return (
                  <tr key={row.player.id}>
                    <th scope="row" className="text-left font-normal">
                      {row.player.last_name}, {row.player.first_name}
                      {(row.isNew || row.hasLeft) && (
                        <span className="text-muted">
                          {" "}
                          {[row.isNew && "nuevo", row.hasLeft && "baja"]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      )}
                    </th>
                    {row.cells
                      .filter((cell) => heldIds.has(cell.sessionId))
                      .map((cell) => (
                        <td
                          key={cell.sessionId}
                          className="[&_.size-5]:size-3.5 [&_.size-5]:rounded-[4px]"
                        >
                          <Mark cell={cell} />
                        </td>
                      ))}
                    <td>
                      {stat?.present ?? 0} de {stat?.applicable ?? 0}
                    </td>
                    <td className="font-semibold">
                      {percentLabel(
                        percent(stat?.present ?? 0, stat?.applicable ?? 0),
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {i === gridPages.length - 1 && (
              <tfoot className="font-semibold">
                <tr>
                  <th scope="row" className="text-left">
                    Presentes
                  </th>
                  {held.map((s) => (
                    <td key={s.id}>{totals[s.id]}</td>
                  ))}
                  <td>
                    {stats.present} de {stats.applicable}
                  </td>
                  <td>
                    {percentLabel(percent(stats.present, stats.applicable))}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
          <p className="-mt-3 text-[13px] text-muted">
            Lleno: presente. Raya: ausente. Recuadro vacío: clase de prueba. En
            blanco: no estaba en la categoría.
          </p>
        </ReportSheet>
      ))}
    </Report>
  );
}

export default function MonthReportPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<SheetSkeleton />}>
      <MonthReport params={params} searchParams={searchParams} />
    </Suspense>
  );
}
