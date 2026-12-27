import { monthRange } from "@/domain/months";
import { addDays } from "@/domain/players";
import type { RankingRow } from "@/domain/stats";
import type { PlayerSeason } from "@/domain/trajectory";
import { createClient } from "@/lib/supabase/server";

// Lecturas de las vistas de 0012_stats_views y 0014_player_seasons. Sin "use server" a propósito. RLS oculta lo ajeno.

export type CategoryMonth = {
  category_id: string;
  /** Primer día del mes, "AAAA-MM-01". */
  month: string;
  active: number;
  on_trial: number;
  new: number;
  left_count: number;
  dropped_trials: number;
  sessions: number;
  present: number;
  applicable: number;
};

export type CategorySeason = {
  category_id: string;
  name: string;
  season_year: number;
  players: number;
  new: number;
  left_count: number;
  sessions: number;
  present: number;
  applicable: number;
};

export type ClubMonth = {
  month: string;
  active: number;
  new: number;
  left_count: number;
  sessions: number;
};

const CATEGORY_MONTH_COLUMNS =
  "category_id, month, active, on_trial, new, left_count, dropped_trials, sessions, present, applicable";

/** Los 12 meses de la temporada de la categoría. */
export async function getCategoryMonths(
  categoryId: string,
): Promise<CategoryMonth[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("category_monthly_stats")
    .select(CATEGORY_MONTH_COLUMNS)
    .eq("category_id", categoryId)
    .order("month");
  if (error) throw error;
  return data;
}

/** Ese mes en todas las categorías del entrenador, por id de categoría. */
export async function getMonthByCategory(
  month: string,
): Promise<Record<string, CategoryMonth>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("category_monthly_stats")
    .select(CATEGORY_MONTH_COLUMNS)
    .eq("season_year", Number(month.slice(0, 4)))
    .eq("month", `${month}-01`);
  if (error) throw error;
  return Object.fromEntries(data.map((row) => [row.category_id, row]));
}

export async function getClubMonths(
  clubId: string,
  seasonYear: number,
): Promise<ClubMonth[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("club_monthly_stats")
    .select("month, active, new, left_count, sessions")
    .eq("club_id", clubId)
    .eq("season_year", seasonYear)
    .order("month");
  if (error) throw error;
  return data;
}

/**
 * Interanual (D-46): la misma categoría en otras temporadas es la que tiene el mismo nombre en el
 * club. Hasta `seasonYear`, de la más vieja a la más nueva.
 */
export async function getCategorySeasons(
  clubId: string,
  name: string,
  seasonYear: number,
): Promise<CategorySeason[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("category_season_stats")
    .select(
      "category_id, name, season_year, players, new, left_count, sessions, present, applicable",
    )
    .eq("club_id", clubId)
    .eq("name", name)
    .lte("season_year", seasonYear)
    .order("season_year");
  if (error) throw error;
  return data;
}

async function ranking(categoryId: string, from: string, to: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("attendance_ranking", {
    p_category_id: categoryId,
    p_from: from,
    p_to: to,
  });
  if (error) throw error;
  return data as RankingRow[];
}

/** US-403: ya viene ordenado por la base (%, presentes, apellido). */
export function getMonthRanking(categoryId: string, month: string) {
  const { from, to } = monthRange(month);
  return ranking(categoryId, from, addDays(to, -1));
}

export function getSeasonRanking(categoryId: string, seasonYear: number) {
  return ranking(categoryId, `${seasonYear}-01-01`, `${seasonYear}-12-31`);
}

/** US-405: las pertenencias del jugador en el club, de la más vieja a la más nueva. */
export async function getPlayerTrajectory(
  playerId: string,
): Promise<PlayerSeason[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("player_seasons")
    .select(
      "id, category_id, category_name, season_year, joined_on, left_on, present, applicable",
    )
    .eq("player_id", playerId)
    .order("joined_on")
    // Desempate: en dos categorías a la vez, siempre el mismo orden.
    .order("category_name");
  if (error) throw error;
  return data;
}
