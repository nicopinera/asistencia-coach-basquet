import { useId, type ReactNode } from "react";

// Fila grande para tocar con el dedo en la cancha (AC5). Es un checkbox de verdad dentro de un
// <label>: tocar cualquier parte de la fila lo cambia, el lector de pantalla lo anuncia, y el
// form manda su value (el id del jugador) sólo si está tildado.
export function AttendanceToggle({
  playerId,
  name,
  checked,
  onChange,
  badge,
}: {
  playerId: string;
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Marca junto al nombre (US-305: "En prueba · k de N"). */
  badge?: ReactNode;
}) {
  const id = useId();
  const nameId = `${id}-name`;
  const badgeId = `${id}-badge`;
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-lg border border-line-strong bg-surface px-4 has-checked:border-accent has-checked:bg-accent has-checked:text-white">
      {badge ? (
        // Con marca, el nombre del checkbox sigue siendo sólo el del jugador y la marca queda
        // como su descripción (aria-describedby).
        <span className="flex flex-col gap-1 py-2">
          <span id={nameId} className="font-semibold">
            {name}
          </span>
          <span id={badgeId} className="flex">
            {badge}
          </span>
        </span>
      ) : (
        <span className="font-semibold">{name}</span>
      )}
      <input
        type="checkbox"
        name="present"
        value={playerId}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        aria-labelledby={badge ? nameId : undefined}
        aria-describedby={badge ? badgeId : undefined}
        className="size-6 accent-accent-strong"
      />
    </label>
  );
}
