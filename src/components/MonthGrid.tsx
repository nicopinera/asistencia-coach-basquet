import Link from "next/link";
import type { GridCell, MonthGrid as MonthGridData } from "@/domain/grid";
import { formatDate } from "@/domain/players";

const badge =
  "rounded-full border px-2 py-0.5 text-xs font-semibold leading-none";

// ✓ / – con el texto para el lector de pantalla; "no aplica" queda vacía (US-303). Una
// presencia de prueba se ve "P" (US-305 AC3) y sigue siendo presente.
function Mark({ cell }: { cell: GridCell }) {
  if (cell.status === "na") return null;
  const present = cell.status === "present";
  return (
    <>
      <span
        aria-hidden="true"
        className={
          present
            ? `text-accent ${cell.trial ? "font-semibold" : ""}`
            : "text-muted"
        }
      >
        {present ? (cell.trial ? "P" : "✓") : "–"}
      </span>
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
 * fija (AC4: usable en 360 px); el encabezado de cada clase abre su toma de asistencia (AC3).
 */
export function MonthGrid({
  grid,
  clubId,
  categoryId,
}: {
  grid: MonthGridData;
  clubId: string;
  categoryId: string;
}) {
  const sessionsPath = `/clubes/${clubId}/categorias/${categoryId}/clases`;
  // sticky necesita fondo: si no, las columnas que pasan por debajo se ven a través.
  const firstColumn =
    "sticky left-0 z-10 border-r border-line bg-surface px-3 text-left";

  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="border-collapse text-sm">
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={`${firstColumn} py-2 font-semibold`}>
              Jugador
            </th>
            {grid.sessions.map((session) => (
              <th key={session.id} scope="col" className="p-0 font-semibold">
                <Link
                  href={`${sessionsPath}/${session.id}`}
                  aria-label={`Tomar asistencia del ${formatDate(session.held_on)}`}
                  className="flex h-11 min-w-10 items-center justify-center px-1"
                >
                  {Number(session.held_on.slice(8, 10))}
                </Link>
              </th>
            ))}
            <th scope="col" className="px-2 font-semibold">
              <span aria-hidden="true">Pres.</span>
              <span className="sr-only">Presentes del mes</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {grid.rows.map((row) => (
            <tr
              key={row.player.id}
              className="border-b border-line last:border-b-0"
            >
              <th scope="row" className={`${firstColumn} py-2 font-normal`}>
                <span className="flex min-w-32 max-w-44 flex-wrap items-center gap-1">
                  <span>
                    {row.player.last_name}, {row.player.first_name}
                  </span>
                  {/* AC2: entró al club este mes (RN-09) / se dio de baja este mes. */}
                  {row.isNew && (
                    <span className={`${badge} border-accent text-accent`}>
                      Nuevo
                    </span>
                  )}
                  {row.hasLeft && (
                    <span className={`${badge} border-line-strong text-muted`}>
                      Baja
                    </span>
                  )}
                </span>
              </th>
              {row.cells.map((cell) => (
                <td key={cell.sessionId} className="px-1 text-center">
                  <Mark cell={cell} />
                </td>
              ))}
              <td className="px-2 text-center font-semibold">
                {row.presentCount}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
