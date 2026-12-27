/** Barra de porcentaje, decorativa: el número va siempre al lado. Brillante = vino a todas. */
export function Bar({
  value,
  shiny = false,
}: {
  value: number | null;
  shiny?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className="block h-2.5 w-full overflow-hidden rounded-full bg-track print:[print-color-adjust:exact]"
    >
      <span
        className="relative block h-full overflow-hidden rounded-full bg-accent"
        style={{ width: `${value ?? 0}%` }}
      >
        {shiny && <span className="foil" />}
      </span>
    </span>
  );
}
