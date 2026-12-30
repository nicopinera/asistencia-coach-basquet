import { BallChart } from "@/components/BallChart";
import { BigNumber, Kpis } from "@/components/Kpis";
import { MonthsTable, SeasonsTable } from "@/components/StatsTables";
import type { ClubMonth, ClubSeason } from "@/data/stats";
import { monthName } from "@/domain/months";
import { formatDate } from "@/domain/players";
import {
  compareMonths,
  percent,
  percentLabel,
  signed,
  sumBy,
  visibleMonths,
} from "@/domain/stats";

// Las tres vistas de la página del club. Personas distintas: quien está en dos categorías cuenta
// una vez, así que no es la suma de la lista de categorías.

const playersByMonth = (months: ClubMonth[]) => (
  <BallChart
    title="Jugadores por mes"
    bars={months.map((m) => ({
      label: monthName(m.month.slice(0, 7), "short"),
      value: m.active,
    }))}
  />
);

const newLabel = (count: number, total: number) =>
  `${count === 1 ? "nuevo" : "nuevos"} (${percentLabel(percent(count, total))})`;

/** US-406: la temporada hasta hoy. */
export function ClubSeasonStats({
  season,
  months,
  today,
}: {
  season: ClubSeason;
  months: ClubMonth[];
  today: string;
}) {
  const chart = visibleMonths(months, today);
  const current = today.startsWith(String(season.season_year));
  return (
    <>
      <BigNumber
        value={String(season.players)}
        label={`${season.players === 1 ? "jugador" : "jugadores"} en la temporada ${season.season_year}${current ? ", hasta hoy" : ""}`}
      />
      <Kpis
        items={[
          [season.new, newLabel(season.new, season.players)],
          [season.left_count, season.left_count === 1 ? "dejó" : "dejaron"],
          [
            season.sessions,
            season.sessions === 1 ? "clase dada" : "clases dadas",
          ],
        ]}
      />
      <p>
        <strong className="font-semibold">
          {percentLabel(percent(season.present, season.applicable))}
        </strong>{" "}
        de asistencia
      </p>
      {chart.length > 0 && playersByMonth(chart)}
    </>
  );
}

/** US-406: la tabla mes a mes, a todo el ancho. */
export function ClubMonthsTable({
  season,
  months,
  today,
}: {
  season: ClubSeason;
  months: ClubMonth[];
  today: string;
}) {
  const visible = visibleMonths(months, today);
  if (visible.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-2xl">Mes a mes</h2>
      <MonthsTable months={visible} season={season} />
    </section>
  );
}

/** US-404: el club en un mes. */
export function ClubMonthStats({
  stats,
  months,
  month,
  categories,
  today,
}: {
  stats: ClubMonth;
  months: ClubMonth[];
  month: string;
  /** Cuántas categorías tiene la temporada. */
  categories: number;
  today: string;
}) {
  const chart = visibleMonths(months, today);
  return (
    <>
      <BigNumber
        value={String(stats.active)}
        label={`${stats.active === 1 ? "jugador" : "jugadores"} en ${monthName(month)}, en ${categories} ${categories === 1 ? "categoría" : "categorías"}`}
      />
      <Kpis
        items={[
          [stats.new, newLabel(stats.new, stats.active)],
          [stats.left_count, stats.left_count === 1 ? "dejó" : "dejaron"],
          [stats.sessions, "clases del mes"],
          [sumBy(months, (m) => m.sessions), "clases del año"],
        ]}
      />
      {chart.length > 0 && playersByMonth(chart)}
    </>
  );
}

/** US-406: el club contra la temporada anterior. `seasons` termina en la temporada elegida. */
export function ClubInterannualStats({
  seasons,
  months,
  previousMonths,
  today,
}: {
  seasons: ClubSeason[];
  months: ClubMonth[];
  previousMonths: ClubMonth[];
  today: string;
}) {
  const season = seasons.at(-1)!;
  const year = season.season_year;
  const previous = seasons.find((s) => s.season_year === year - 1);
  if (!previous) {
    return (
      <p className="text-muted">
        No hay categorías en {year - 1}: no se puede comparar.
      </p>
    );
  }
  const now = percent(season.present, season.applicable);
  const before = percent(previous.present, previous.applicable);
  const comparison = compareMonths(months, previousMonths);
  return (
    <>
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
      <SeasonsTable seasons={seasons.slice(-3)} />
      <p className="text-sm text-muted">
        Cambio: {year} contra {year - 1}.
        {today.startsWith(String(year)) &&
          ` ${year} llega hasta el ${formatDate(today)}.`}
      </p>
    </>
  );
}
