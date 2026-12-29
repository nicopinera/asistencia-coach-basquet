import { Fragment, type ReactNode } from "react";
import type { PeriodCounts, SeasonCounts } from "@/data/stats";
import { monthName } from "@/domain/months";
import { formatDate } from "@/domain/players";
import { percent, percentLabel, signed, sumBy } from "@/domain/stats";
import { withCategoryTotals, type PlayerSeason } from "@/domain/trajectory";

const TABLE =
  "w-full border-collapse text-[15px] tabular-nums [&_td]:h-11 [&_td]:border-b [&_td]:border-line [&_td]:px-2 [&_td]:text-center [&_th]:h-11 [&_th]:border-b [&_th]:border-line [&_th]:px-2 [&_th:first-child]:pl-0 [&_th:first-child]:text-left [&_thead_th]:border-b-[1.5px] [&_thead_th]:border-foreground [&_thead_th]:font-semibold print:text-sm print:[&_td]:h-[26px] print:[&_td]:px-1 print:[&_th]:h-[26px] print:[&_th]:px-1";

function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto print:overflow-visible">
      <table className={TABLE}>{children}</table>
    </div>
  );
}

/** US-402: mes a mes y la fila del año. `season` trae las personas distintas del año. */
export function MonthsTable({
  months,
  season,
}: {
  months: (PeriodCounts & { month: string; active: number })[];
  season: SeasonCounts;
}) {
  return (
    <Table>
      <thead>
        <tr>
          {[
            "Mes",
            "Activos",
            "Nuevos",
            "% nuevos",
            "Dejaron",
            "Clases",
            "Asistencia",
          ].map((title) => (
            <th key={title} scope="col">
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {months.map((m) => (
          <tr key={m.month}>
            <th scope="row" className="font-normal capitalize">
              {monthName(m.month.slice(0, 7))}
            </th>
            <td>{m.active}</td>
            <td>{m.new}</td>
            <td>{percentLabel(percent(m.new, m.active))}</td>
            <td>{m.left_count}</td>
            <td>{m.sessions}</td>
            <td className="font-semibold">
              {percentLabel(percent(m.present, m.applicable))}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot className="font-semibold">
        <tr>
          <th scope="row">Año</th>
          <td>{season.players}</td>
          <td>{season.new}</td>
          <td>{percentLabel(percent(season.new, season.players))}</td>
          <td>{season.left_count}</td>
          <td>{sumBy(months, (m) => m.sessions)}</td>
          <td>{percentLabel(percent(season.present, season.applicable))}</td>
        </tr>
      </tfoot>
    </Table>
  );
}

const attendance = (s: SeasonCounts) => percent(s.present, s.applicable);

/** Interanual: las últimas temporadas, y el cambio de la última contra la anterior. */
export function SeasonsTable({ seasons }: { seasons: SeasonCounts[] }) {
  const rows: [string, (s: SeasonCounts) => number | null, string][] = [
    ["Jugadores en el año", (s) => s.players, ""],
    ["Nuevos", (s) => s.new, ""],
    ["Dejaron", (s) => s.left_count, ""],
    ["Clases", (s) => s.sessions, ""],
    ["Asistencia", attendance, "%"],
  ];
  const [before, now] = seasons.slice(-2);
  return (
    <Table>
      <thead>
        <tr>
          <th scope="col">Temporada</th>
          {seasons.map((s) => (
            <th key={s.season_year} scope="col">
              {s.season_year}
            </th>
          ))}
          <th scope="col">Cambio</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, read, unit]) => {
          const [from, to] = [read(before), read(now)];
          return (
            <tr key={label}>
              <th scope="row" className="font-normal">
                {label}
              </th>
              {seasons.map((s) => {
                const value = read(s);
                return (
                  <td
                    key={s.season_year}
                    className={s === now ? "font-semibold" : ""}
                  >
                    {value === null ? "–" : `${value}${unit}`}
                  </td>
                );
              })}
              <td>
                {from === null || to === null
                  ? "–"
                  : `${signed(to - from)}${unit && " puntos"}`}
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

// Día y mes: el año ya está junto a la categoría, y así entra en 360 px.
const dayAndMonth = (isoDate: string) => formatDate(isoDate).slice(0, 5);

/** US-405: una fila por pertenencia, y el total de la categoría si hubo más de una. */
export function TrajectoryTable({ seasons }: { seasons: PlayerSeason[] }) {
  return (
    <Table>
      <thead>
        <tr>
          {["Categoría", "Alta", "Baja", "Vino", "%"].map((title) => (
            <th key={title} scope="col">
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {withCategoryTotals(seasons).map(({ season, total }) => (
          <Fragment key={season.id}>
            <tr>
              <th scope="row" className="font-normal">
                {season.category_name} {season.season_year}
              </th>
              <td>{dayAndMonth(season.joined_on)}</td>
              <td>{season.left_on ? dayAndMonth(season.left_on) : "–"}</td>
              <td className="whitespace-nowrap">
                {season.present} de {season.applicable}
              </td>
              <td className="font-semibold">
                {percentLabel(percent(season.present, season.applicable))}
              </td>
            </tr>
            {total && (
              <tr className="font-semibold">
                <th scope="row" colSpan={3}>
                  Total {season.category_name} {season.season_year}
                </th>
                <td className="whitespace-nowrap">
                  {total.present} de {total.applicable}
                </td>
                <td>
                  {percentLabel(percent(total.present, total.applicable))}
                </td>
              </tr>
            )}
          </Fragment>
        ))}
      </tbody>
    </Table>
  );
}
