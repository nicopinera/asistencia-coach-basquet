// Presentación de las estadísticas. Los conteos vienen de las vistas (0012_stats_views); acá sólo
// se pasan a porcentaje y se eligen los que se destacan.

/** Clases tomadas que tiene que tener el mes para hablar de "vino a todas". */
export const MIN_PERFECT_SESSIONS = 4;

export type RankingRow = {
  player_id: string;
  first_name: string;
  last_name: string;
  has_left: boolean;
  present: number;
  applicable: number;
};

/** Porcentaje entero, o null si no hay clases aplicables (sección 2.1: no se muestra). */
export function percent(part: number, total: number): number | null {
  return total === 0 ? null : Math.round((part / total) * 100);
}

/** "78%", o "–" si no hay dato. */
export function percentLabel(value: number | null): string {
  return value === null ? "–" : `${value}%`;
}

/** Vino a TODAS las clases dadas en el mes: quien entró a mitad de mes no cuenta. */
export function isPerfect(
  row: { present: number },
  sessionsHeld: number,
): boolean {
  return sessionsHeld >= MIN_PERFECT_SESSIONS && row.present === sessionsHeld;
}

/**
 * Los que menos vinieron, del peor al mejor. Sólo activos que faltaron alguna vez, y desde
 * MIN_PERFECT_SESSIONS clases propias: con una o dos, una falta no dice nada.
 */
export function lowestAttendance<T extends RankingRow>(
  ranking: T[],
  count: number,
): T[] {
  return ranking
    .filter(
      (row) =>
        !row.has_left &&
        row.applicable >= MIN_PERFECT_SESSIONS &&
        row.present < row.applicable,
    )
    .sort((a, b) => a.present / a.applicable - b.present / b.applicable)
    .slice(0, count);
}

/** Diferencia con signo: 3 → "+3", -2 → "−2", 0 → "0". */
export function signed(value: number): string {
  if (value === 0) return "0";
  return value > 0 ? `+${value}` : `−${-value}`;
}

type MonthCounts = {
  /** "AAAA-MM-01". */
  month: string;
  active: number;
  sessions: number;
  present: number;
  applicable: number;
};

/** Los meses para mostrar: sin los que todavía no llegaron ni los vacíos de las puntas. */
export function visibleMonths<
  T extends Pick<MonthCounts, "month" | "active" | "sessions">,
>(months: T[], today: string): T[] {
  const started = months.filter((m) => m.month <= today);
  const hasData = (m: T) => m.active > 0 || m.sessions > 0;
  const first = started.findIndex(hasData);
  return first === -1
    ? []
    : started.slice(first, started.findLastIndex(hasData) + 1);
}

/** Interanual: el % de cada mes en las dos temporadas. Sólo los meses con dato en alguna. */
export function compareMonths(
  current: MonthCounts[],
  previous: MonthCounts[],
): { month: string; value: number | null; previous: number | null }[] {
  return current
    .map((m) => {
      const before = previous.find(
        (p) => p.month.slice(5) === m.month.slice(5),
      );
      return {
        month: m.month,
        value: percent(m.present, m.applicable),
        previous: before ? percent(before.present, before.applicable) : null,
      };
    })
    .filter((m) => m.value !== null || m.previous !== null);
}

/** Suma del año. Los activos no se suman: la misma persona está en varios meses. */
export function sumBy<T>(rows: T[], count: (row: T) => number): number {
  return rows.reduce((total, row) => total + count(row), 0);
}
