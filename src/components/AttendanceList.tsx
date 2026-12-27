"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AttendanceToggle } from "@/components/AttendanceToggle";
import { Button, buttonClasses } from "@/components/Button";
import { FormError } from "@/components/FormError";
import { Logo } from "@/components/Logo";
import { PlayerCard } from "@/components/PlayerCard";
import { Sheet } from "@/components/Sheet";
import { Tag } from "@/components/Tag";
import { TrialBadge, trialLabel } from "@/components/TrialBadge";
import type { AttendanceRow } from "@/data/attendances";
import type { AttendanceFormState } from "@/data/attendances-actions";
import type { GridCellStatus } from "@/domain/grid";
import { isPerfect } from "@/domain/stats";

const BALL = 28;

// ["Ana Paz", "Leo Gil"] → "Faltaron Ana Paz y Leo Gil."
function absentText(names: string[]): string {
  if (names.length === 0) return "Vinieron todos.";
  const list = new Intl.ListFormat("es", { type: "conjunction" }).format(names);
  return `${names.length === 1 ? "Faltó" : "Faltaron"} ${list}.`;
}

// Client Component: el contador "X de Y" cambia en cada toque, sin ir al servidor.
export function AttendanceList({
  rows,
  action,
  history = {},
  newPlayerIds = [],
  dayLabel = "Hoy",
  monthHref,
  addPlayer,
}: {
  rows: AttendanceRow[];
  // saveSessionAttendance con el sessionId ya fijado con .bind.
  action: (
    prevState: AttendanceFormState,
    formData: FormData,
  ) => Promise<AttendanceFormState>;
  /** player_id → sus clases anteriores del mes. */
  history?: Record<string, GridCellStatus[]>;
  /** RN-09: entraron al club este mes. */
  newPlayerIds?: string[];
  dayLabel?: string;
  monthHref?: string;
  /** Botón "Agregar jugador". Va fuera del <form>: trae el suyo y no se pueden anidar. */
  addPlayer?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const titleId = useId();
  const savedRef = useRef<HTMLDialogElement>(null);
  // Cada guardado devuelve un estado nuevo: el resumen se abre todas las veces.
  useEffect(() => {
    if (state.saved) savedRef.current?.showModal();
  }, [state]);
  // Los jugadores que estaban al abrir la página. useState con función: se calcula una sola
  // vez y no cambia cuando el servidor manda filas nuevas.
  const [initialIds] = useState(
    () => new Set(rows.map((row) => row.player.id)),
  );
  // Sólo lo que el entrenador tocó; el resto sale de lo guardado. Sobrevive a los re-render que
  // provoca agregar un jugador (B: no se pierden los toques sin guardar).
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // AC4: un jugador que apareció después de abrir la página lo agregaron desde esta clase:
  // arranca presente.
  const isPresent = (row: AttendanceRow) =>
    touched[row.player.id] ?? (row.present || !initialIds.has(row.player.id));
  // Vino a todas las del mes contando ésta.
  const cameToAll = (row: AttendanceRow) => {
    const before = history[row.player.id] ?? [];
    const present =
      before.filter((status) => status === "present").length +
      (isPresent(row) ? 1 : 0);
    return isPerfect({ present }, before.length + 1);
  };

  const presentCount = rows.filter(isPresent).length;
  const unsaved = rows.some((row) => isPresent(row) !== row.present);
  const fraction = rows.length === 0 ? 0 : presentCount / rows.length;
  const perfect = rows.filter(cameToAll);
  const absent = rows
    .filter((row) => !isPresent(row))
    .map((row) => `${row.player.first_name} ${row.player.last_name}`);

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-5 pb-1">
        {/* aria-live: el lector de pantalla anuncia el contador cuando cambia. */}
        <p aria-live="polite" className="shrink-0">
          <span className="sr-only">
            {presentCount} de {rows.length} presentes
          </span>
          <span aria-hidden="true" className="text-muted">
            <strong className="text-[38px] font-semibold leading-none tracking-tighter text-foreground tabular-nums">
              {presentCount}
            </strong>{" "}
            de {rows.length}
          </span>
        </p>
        {/* La pelota rueda por la línea: el envoltorio mide el recorrido y se corre un % de él. */}
        <div aria-hidden="true" className="relative h-7 min-w-0 flex-1">
          <div className="absolute inset-x-0 top-[11px] h-1.5 overflow-hidden rounded-full bg-track">
            <div
              className="h-full origin-left bg-accent transition-transform duration-500"
              style={{ transform: `scaleX(${fraction})` }}
            />
          </div>
          <div
            className="absolute left-0 transition-transform duration-500 ease-[cubic-bezier(.3,1.3,.5,1)]"
            style={{
              width: `calc(100% - ${BALL}px)`,
              transform: `translateX(${fraction * 100}%)`,
            }}
          >
            <div
              className="transition-transform duration-500"
              style={{
                width: BALL,
                transform: `rotate(${presentCount * 60}deg)`,
              }}
            >
              <Logo size={BALL} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex min-h-11 items-center gap-3 border-b-[1.5px] border-foreground text-[13px] text-muted">
        <div className="flex-1">{addPlayer}</div>
        {Object.values(history).some((cells) => cells.length > 0) && (
          <span>Antes</span>
        )}
        <span className="min-w-9 text-center font-semibold text-foreground">
          {dayLabel}
        </span>
      </div>

      {/* onSubmit y no action={formAction}: con action, React llama a form.reset() al terminar,
          y el reset nativo vuelve cada checkbox a su defaultChecked (false) sin que el estado de
          React cambie: los tildes desaparecían y un segundo Guardar mandaba la lista vacía. */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          // En una transición, para que useActionState marque `pending`.
          startTransition(() => formAction(formData));
        }}
      >
        {rows.map((row) => {
          const isNew = newPlayerIds.includes(row.player.id);
          return (
            <AttendanceToggle
              key={row.player.id}
              playerId={row.player.id}
              name={{
                first: row.player.first_name,
                last: row.player.last_name,
              }}
              checked={isPresent(row)}
              onChange={(checked) =>
                setTouched((prev) => ({ ...prev, [row.player.id]: checked }))
              }
              history={history[row.player.id]}
              shiny={cameToAll(row)}
              // US-305: "En prueba · k de N" (k = presencias guardadas en el club).
              badge={
                trialLabel(row.trial) ? (
                  <TrialBadge trial={row.trial} />
                ) : isNew ? (
                  <Tag>Nuevo</Tag>
                ) : undefined
              }
            />
          );
        })}

        {/* sticky: con 20 jugadores el botón queda siempre a mano, sin scrollear hasta el final. */}
        <div className="sticky bottom-0 z-10 flex flex-col gap-2 border-t border-line bg-background py-3">
          <FormError message={state.error} />
          <div className="flex items-center justify-between gap-3">
            <p aria-live="polite" className="text-sm text-muted">
              {unsaved
                ? "Cambios sin guardar"
                : state.saved
                  ? "Todo guardado"
                  : "Tocá un nombre para cambiarlo"}
            </p>
            <Button type="submit" disabled={pending} className="px-7">
              {pending ? "Guardando…" : "Guardar"}
            </Button>
          </div>
        </div>
      </form>

      <Sheet ref={savedRef} titleId={titleId} title="Asistencia guardada">
        <p className="-mt-2">{absentText(absent)}</p>
        {perfect.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="font-semibold">Vinieron a todas las clases del mes</p>
            <ul className="flex gap-3 overflow-x-auto p-1.5">
              {perfect.map((row) => (
                <li key={row.player.id}>
                  <PlayerCard
                    firstName={row.player.first_name}
                    lastName={row.player.last_name}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex gap-2.5">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={() => savedRef.current?.close()}
          >
            Corregir
          </Button>
          {monthHref && (
            <Link href={monthHref} className={`${buttonClasses()} flex-1`}>
              Ver el mes
            </Link>
          )}
        </div>
      </Sheet>
    </div>
  );
}
