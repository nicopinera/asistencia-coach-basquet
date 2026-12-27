import Link from "next/link";
import { Icon } from "@/components/Icons";
import { monthLabel, nextMonth, previousMonth } from "@/domain/months";

// ‹ marzo 2026 ›: links comunes a ?mes=, como SeasonPicker. Sin flechas fuera de la temporada (AC4).
export function MonthPicker({
  basePath,
  month,
  seasonYear,
}: {
  /** Ruta, con o sin otros parámetros (?ver=anio). */
  basePath: string;
  month: string;
  seasonYear: number;
}) {
  const previous = previousMonth(month);
  const next = nextMonth(month);
  const separator = basePath.includes("?") ? "&" : "?";
  // "AAAA-MM" se ordena alfabéticamente igual que cronológicamente.
  const first = `${seasonYear}-01`;
  const last = `${seasonYear}-12`;
  const arrow =
    "flex size-11 items-center justify-center text-foreground no-underline";
  return (
    <nav
      aria-label="Mes"
      className="flex min-h-12 items-center self-start rounded-[10px] border-[1.5px] border-line-strong"
    >
      {previous >= first && (
        <Link
          href={`${basePath}${separator}mes=${previous}`}
          aria-label={monthLabel(previous)}
          className={arrow}
        >
          <Icon name="left" />
        </Link>
      )}
      <span
        className="min-w-36 px-2 text-center font-semibold first-letter:uppercase"
        aria-current="page"
      >
        {monthLabel(month)}
      </span>
      {next <= last && (
        <Link
          href={`${basePath}${separator}mes=${next}`}
          aria-label={monthLabel(next)}
          className={arrow}
        >
          <Icon name="right" />
        </Link>
      )}
    </nav>
  );
}
