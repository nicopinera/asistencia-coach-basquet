import Link from "next/link";
import { Icon } from "@/components/Icons";
import { MAX_SEASON_YEAR, MIN_SEASON_YEAR } from "@/domain/season";

// ‹ 2026 ›: links comunes a ?temporada=; no necesita estado en el cliente.
export function SeasonPicker({
  basePath,
  year,
}: {
  basePath: string;
  year: number;
}) {
  const arrow =
    "flex size-11 items-center justify-center text-foreground no-underline";
  return (
    <nav
      aria-label="Temporada"
      className="flex min-h-12 items-center self-start rounded-[10px] border-[1.5px] border-line-strong"
    >
      {year > MIN_SEASON_YEAR && (
        <Link
          href={`${basePath}?temporada=${year - 1}`}
          aria-label={`Temporada ${year - 1}`}
          className={arrow}
        >
          <Icon name="left" />
        </Link>
      )}
      <span className="px-2 font-semibold" aria-current="page">
        Temporada {year}
      </span>
      {year < MAX_SEASON_YEAR && (
        <Link
          href={`${basePath}?temporada=${year + 1}`}
          aria-label={`Temporada ${year + 1}`}
          className={arrow}
        >
          <Icon name="right" />
        </Link>
      )}
    </nav>
  );
}
