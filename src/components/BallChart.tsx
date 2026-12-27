import { Logo } from "@/components/Logo";

export type BallBar = {
  label: string;
  /** null = sin dato: no se dibuja barra. */
  value: number | null;
  /** Interanual: el mismo mes de la temporada anterior. */
  previous?: number | null;
};

/**
 * Barras con una pelota arriba. Cada valor está escrito, así que no hacen falta ejes. Con
 * `compare`, al lado va la barra gris de la temporada anterior.
 */
export function BallChart({
  title,
  bars,
  height = 240,
  compare,
}: {
  title: string;
  bars: BallBar[];
  height?: number;
  /** Nombres de las dos series: temporada anterior y actual. */
  compare?: [string, string];
}) {
  const max = Math.max(
    1,
    ...bars.flatMap((b) => [b.value ?? 0, b.previous ?? 0]),
  );
  // Lo que ocupan el número, la pelota y la etiqueta de abajo.
  const scale = (height - 84) / max;
  const ball = bars.length > 9 ? 20 : 26;
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 font-semibold">
        {title}
        {compare && (
          <span className="flex gap-5 text-sm font-normal">
            <span className="flex items-center gap-1.5">
              <span className="size-3 bg-previous" />
              {compare[0]}
            </span>
            <span className="flex items-center gap-1.5">
              <Logo size={16} />
              {compare[1]}
            </span>
          </span>
        )}
      </figcaption>
      <ol className="flex" style={{ height }}>
        {bars.map((bar, i) => (
          <li
            key={bar.label}
            className="flex min-w-0 flex-1 flex-col justify-end text-center"
          >
            <span className="flex items-end justify-center gap-0.5">
              {compare && bar.previous != null && (
                <span className="flex flex-col items-center text-[13px] text-muted">
                  <span className="max-sm:sr-only print:not-sr-only">
                    <span className="sr-only">{compare[0]}: </span>
                    {bar.previous}
                  </span>
                  <span
                    className="w-2.5 bg-previous"
                    style={{ height: bar.previous * scale + ball }}
                  />
                </span>
              )}
              {bar.value !== null && (
                <span className="flex flex-col items-center">
                  <span
                    className="flex animate-drop flex-col items-center"
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <strong className="font-semibold leading-snug">
                      {compare && (
                        <span className="sr-only">{compare[1]}: </span>
                      )}
                      {bar.value}
                    </strong>
                    <Logo size={ball} />
                  </span>
                  <span
                    className="-mt-0.5 w-2.5 bg-accent"
                    style={{ height: bar.value * scale }}
                  />
                </span>
              )}
            </span>
            <span className="border-t-[1.5px] border-foreground pt-1 text-sm text-muted">
              {bar.label}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
