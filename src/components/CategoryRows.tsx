import Link from "next/link";
import { Bar } from "@/components/Bar";
import { Icon } from "@/components/Icons";
import type { Category } from "@/data/categories";
import type { PeriodCounts } from "@/data/stats";
import { percent, percentLabel } from "@/domain/stats";

/** Categorías con sus jugadores y su asistencia en el período (mes o temporada). */
export function CategoryRows({
  categories,
  stats: byCategory,
  detailed = false,
}: {
  categories: Category[];
  /** Por id de categoría (getMonthByCategory o getSeasonByCategory). */
  stats: Record<string, PeriodCounts & { players: number }>;
  /** US-404: suma nuevos, los que dejaron y clases. */
  detailed?: boolean;
}) {
  return (
    <ul>
      {categories.map((category) => {
        const stats = byCategory[category.id];
        const players = stats?.players ?? 0;
        const value = percent(stats?.present ?? 0, stats?.applicable ?? 0);
        return (
          <li key={category.id}>
            <Link
              href={`/clubes/${category.club_id}/categorias/${category.id}`}
              className="grid min-h-15 grid-cols-[minmax(0,1fr)_4.5rem_2.75rem_1rem] items-center gap-3 border-b border-line text-foreground no-underline hover:bg-tint/50"
            >
              <span className="min-w-0 py-2">
                <strong className="block truncate text-xl font-semibold leading-tight">
                  {category.name}
                </strong>
                <span className="text-sm text-muted">
                  {players} {players === 1 ? "jugador" : "jugadores"}
                  {detailed &&
                    stats &&
                    ` · ${stats.new} ${stats.new === 1 ? "nuevo" : "nuevos"} · ${stats.left_count} ${stats.left_count === 1 ? "dejó" : "dejaron"} · ${stats.sessions} ${stats.sessions === 1 ? "clase" : "clases"}`}
                </span>
              </span>
              <Bar value={value} />
              <span className="text-right font-semibold">
                <span className="sr-only">Asistencia: </span>
                {percentLabel(value)}
              </span>
              <span className="text-muted">
                <Icon name="right" size={16} />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
