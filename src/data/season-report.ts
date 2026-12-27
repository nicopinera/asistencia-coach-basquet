import type { Category } from "@/data/categories";
import {
  getCategoryMonths,
  getCategorySeasons,
  getSeasonRanking,
} from "@/data/stats";
import { compareMonths, visibleMonths } from "@/domain/stats";

/** Cuántas temporadas entran en la tabla interanual. */
const SEASONS = 3;

/** Lo que muestran "Año", "Interanual" y el PDF del año: las mismas lecturas para los tres. */
export async function getSeasonReport(category: Category, today: string) {
  const [months, seasons, ranking] = await Promise.all([
    getCategoryMonths(category.id),
    getCategorySeasons(category.club_id, category.name, category.season_year),
    getSeasonRanking(category.id, category.season_year),
  ]);
  // La temporada de la categoría siempre está: la vista tiene una fila por categoría.
  const season = seasons.at(-1)!;
  // Sólo se compara con el año inmediato anterior: un salto de años no es interanual.
  const previous = seasons.find(
    (s) => s.season_year === category.season_year - 1,
  );
  return {
    months: visibleMonths(months, today),
    season,
    previous,
    seasons: seasons.slice(-SEASONS),
    comparison: previous
      ? compareMonths(months, await getCategoryMonths(previous.category_id))
      : [],
    ranking,
  };
}
