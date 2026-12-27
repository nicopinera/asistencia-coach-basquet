import { notFound } from "next/navigation";
import { getCategory } from "@/data/categories";
import { getClub } from "@/data/clubs";

/** Categoría y club de la URL, o 404 si no existen, son ajenos (RLS) o no van juntos. */
export async function loadReport(
  params: Promise<{ clubId: string; categoryId: string }>,
) {
  const { clubId, categoryId } = await params;
  const [category, club] = await Promise.all([
    getCategory(categoryId),
    getClub(clubId),
  ]);
  if (!category || category.club_id !== clubId || !club) notFound();
  return {
    category,
    subtitle: `${club.name}, temporada ${category.season_year}`,
    basePath: `/clubes/${clubId}/categorias/${categoryId}`,
  };
}
