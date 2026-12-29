import { sumBy } from "@/domain/stats";

/** Una pertenencia con su asistencia (vista player_seasons, US-405). */
export type PlayerSeason = {
  /** Id de la pertenencia. */
  id: string;
  category_id: string;
  category_name: string;
  season_year: number;
  joined_on: string;
  left_on: string | null;
  present: number;
  applicable: number;
};

/**
 * Suma el total de la categoría a su última pertenencia, sólo si hubo más de una (dejó y volvió).
 * Ese total es el del ranking anual, que junta los tramos (AC2).
 */
export function withCategoryTotals(seasons: PlayerSeason[]) {
  return seasons.map((season, i) => {
    const stints = seasons.filter((s) => s.category_id === season.category_id);
    const isLast = !seasons
      .slice(i + 1)
      .some((s) => s.category_id === season.category_id);
    return {
      season,
      total:
        stints.length > 1 && isLast
          ? {
              present: sumBy(stints, (s) => s.present),
              applicable: sumBy(stints, (s) => s.applicable),
            }
          : null,
    };
  });
}
