import { useId, type ReactNode } from "react";
import type { GridCellStatus } from "@/domain/grid";

const SQUARES: Record<GridCellStatus, string> = {
  present: "bg-[#7fa9b4]",
  absent: "border-[1.5px] border-[#a9b3b7]",
  na: "",
};

// Fila para tocar con el dedo en la cancha (AC5). Es un checkbox de verdad dentro de un <label>:
// tocar cualquier parte de la fila lo cambia, el lector de pantalla lo anuncia, y el form manda
// su value (el id del jugador) sólo si está tildado.
export function AttendanceToggle({
  playerId,
  name,
  checked,
  onChange,
  badge,
  history = [],
  shiny = false,
}: {
  playerId: string;
  name: { first: string; last: string };
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Marcas junto al nombre: "Nuevo", "En prueba · k de N" (US-305). */
  badge?: ReactNode;
  /** Sus clases anteriores del mes, en orden. */
  history?: GridCellStatus[];
  /** Vino a todas las del mes, con esta. */
  shiny?: boolean;
}) {
  const id = useId();
  const nameId = `${id}-name`;
  const badgeId = `${id}-badge`;
  const historyId = `${id}-history`;
  const applicable = history.filter((status) => status !== "na");
  const came = applicable.filter((status) => status === "present").length;
  // El nombre del checkbox es sólo el del jugador; lo demás lo describe (aria-describedby).
  const describedBy = [
    badge && badgeId,
    applicable.length > 0 && historyId,
  ].filter(Boolean);

  return (
    <label className="group flex min-h-12 cursor-pointer items-center gap-3 border-b border-line py-1 has-focus-visible:outline-3 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent">
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
        <span
          id={nameId}
          className="text-muted group-has-checked:text-foreground"
        >
          <span className="font-semibold">{name.last}</span>, {name.first}
        </span>
        {badge && (
          <span id={badgeId} className="flex gap-1.5">
            {badge}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className="flex max-w-20 flex-wrap justify-end gap-[2.5px]"
      >
        {history.map((status, i) => (
          <span
            key={i}
            className={`size-[9px] rounded-[2.5px] ${SQUARES[status]}`}
          />
        ))}
      </span>
      {applicable.length > 0 && (
        <span id={historyId} className="sr-only">
          Antes, este mes: {came} de {applicable.length}
        </span>
      )}
      <input
        type="checkbox"
        name="present"
        value={playerId}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        aria-labelledby={nameId}
        aria-describedby={describedBy.join(" ") || undefined}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={`relative flex size-9 shrink-0 scale-90 items-center justify-center overflow-hidden rounded-[9px] border-[1.5px] border-line-strong transition-transform duration-200 ease-[cubic-bezier(.3,1.6,.5,1)] group-has-checked:scale-100 ${
          shiny
            ? "group-has-checked:border-foreground"
            : "group-has-checked:border-accent group-has-checked:bg-accent"
        }`}
      >
        {shiny && <span className="foil" />}
        <svg
          width="20"
          height="20"
          viewBox="0 0 16 16"
          fill="none"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`relative hidden group-has-checked:block ${shiny ? "stroke-foreground" : "stroke-white"}`}
        >
          <path d="M3 8.5l3.3 3.3L13 4.8" />
        </svg>
      </span>
    </label>
  );
}
