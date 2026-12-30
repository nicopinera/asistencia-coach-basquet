import Link from "next/link";
import { Bar } from "@/components/Bar";
import { Tag } from "@/components/Tag";
import {
  heldSessions,
  presentBySession,
  type GridCell,
  type MonthGrid as MonthGridData,
} from "@/domain/grid";
import { dayOfMonth, weekday } from "@/domain/months";
import { formatDate } from "@/domain/players";
import {
  isPerfect,
  percent,
  percentLabel,
  type RankingRow,
} from "@/domain/stats";

// Lleno = vino, raya = faltó, vacío con borde = clase de prueba (US-305 AC3), nada = no aplica.
export function Mark({ cell }: { cell: GridCell }) {
  if (cell.status === "na") return null;
  const present = cell.status === "present";
  return (
    <>
      <span
        aria-hidden="true"
        className={`inline-block align-middle ${
          !present
            ? "h-0.5 w-2.5 bg-[#8d989d]"
            : cell.trial
              ? "size-5 rounded-[5px] border-[2.5px] border-accent"
              : "size-5 rounded-[5px] bg-accent"
        }`}
      />
      <span className="sr-only">
        {present
          ? cell.trial
            ? "presente (clase de prueba)"
            : "presente"
          : "ausente"}
      </span>
    </>
  );
}

/**
 * Grilla del mes, de sólo lectura: jugadores × clases. Scroll horizontal con la primera columna
 * fija (AC4: usable en 360 px); el encabezado de cada clase abre SU toma de asistencia (AC3).
 */
export function MonthGrid({
  grid,
  ranking,
  today,
  clubId,
  categoryId,
}: {
  grid: MonthGridData;
  /** El % sale de la base (attendance_ranking), no de la grilla. */
  ranking: RankingRow[];
  today: string;
  clubId: string;
  categoryId: string;
}) {
  const sessionsPath = `/clubes/${clubId}/categorias/${categoryId}/clases`;
  const stats = new Map(ranking.map((row) => [row.player_id, row]));
  const totals = presentBySession(grid);
  // D-45: a una clase sin cargar no faltó nadie.
  const heldIds = new Set(heldSessions(grid, today).map((s) => s.id));
  // sticky necesita fondo: si no, las columnas que pasan por debajo se ven a través.
  const firstColumn =
    "sticky left-0 z-10 w-44 min-w-44 border-r border-line bg-background pr-2 text-left sm:w-64 sm:border-r-0";

  return (
    // relative: los textos sr-only son absolutos y sin esto ensanchan la página.
    <div className="relative overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-[15px] [&_td]:border-b [&_td]:border-line [&_th]:border-b [&_th]:border-line">
        <thead className="[&_th]:border-b-[1.5px] [&_th]:border-foreground">
          <tr>
            <th scope="col" className={`${firstColumn} font-semibold`}>
              Jugador
            </th>
            {grid.sessions.map((session) => (
              <th key={session.id} scope="col" className="p-0">
                <Link
                  href={`${sessionsPath}/${session.id}`}
                  aria-label={`Tomar asistencia del ${formatDate(session.held_on)}`}
                  className="flex min-h-14 min-w-11 flex-col items-center justify-center leading-tight text-foreground no-underline hover:bg-tint/50"
                >
                  <span className="text-[13px] font-normal text-muted">
                    {weekday(session.held_on, "short")}
                  </span>
                  <span className="font-semibold">
                    {dayOfMonth(session.held_on)}
                  </span>
                </Link>
              </th>
            ))}
            <th
              scope="col"
              className="pl-5 text-left font-semibold max-sm:hidden"
            >
              Asistencia
            </th>
          </tr>
        </thead>
        <tbody>
          {grid.rows.map((row) => {
            const stat = stats.get(row.player.id);
            const value = percent(stat?.present ?? 0, stat?.applicable ?? 0);
            return (
              <tr key={row.player.id}>
                <th scope="row" className={`${firstColumn} h-11 font-normal`}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2">
                      <Link
                        href={`/clubes/${clubId}/jugadores/${row.player.id}`}
                        className="flex min-h-11 items-center"
                      >
                        {row.player.last_name}, {row.player.first_name}
                      </Link>
                      {/* AC2: entró al club este mes (RN-09) / se dio de baja este mes. */}
                      {row.isNew && <Tag>Nuevo</Tag>}
                      {row.hasLeft && <Tag tone="neutral">Baja</Tag>}
                    </span>
                    <strong className="font-semibold sm:hidden">
                      {percentLabel(value)}
                    </strong>
                  </span>
                </th>
                {row.cells.map((cell) => (
                  <td key={cell.sessionId} className="px-1 text-center">
                    {heldIds.has(cell.sessionId) && <Mark cell={cell} />}
                  </td>
                ))}
                <td className="pl-5 max-sm:hidden">
                  <span className="grid grid-cols-[minmax(5rem,1fr)_2.75rem_3.5rem] items-center gap-3">
                    <Bar
                      value={value}
                      shiny={
                        stat !== undefined && isPerfect(stat, heldIds.size)
                      }
                    />
                    <strong className="text-right font-semibold">
                      {percentLabel(value)}
                    </strong>
                    <span className="text-right text-[13px] text-muted">
                      {stat?.present ?? 0} de {stat?.applicable ?? 0}
                    </span>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="font-semibold [&_td]:border-b-0 [&_th]:border-b-0">
          <tr>
            <th scope="row" className={`${firstColumn} h-11 font-semibold`}>
              Presentes
            </th>
            {grid.sessions.map(({ id, held_on }) => (
              <td key={id} className="text-center">
                {heldIds.has(id)
                  ? totals[id]
                  : held_on <= today && (
                      <span className="text-xs font-normal text-muted">
                        sin cargar
                      </span>
                    )}
              </td>
            ))}
            <td className="max-sm:hidden" />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
