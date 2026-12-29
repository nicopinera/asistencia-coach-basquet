import { cache } from "react";
import { monthRange } from "@/domain/months";
import { createClient } from "@/lib/supabase/server";

export type Session = {
  id: string;
  category_id: string;
  held_on: string;
  // US-306: null = sin plan.
  plan: string | null;
};

/** Con cuántos presentes tiene: 0 = sin cargar (D-45). */
export type ListedSession = Session & { present: number };

const COLUMNS = "id, category_id, held_on, plan";

// Lecturas: sin "use server" a propósito. RLS (owns_category) oculta las clases ajenas.
export async function listSessions(
  categoryId: string,
  month: string,
): Promise<ListedSession[]> {
  const { from, to } = monthRange(month);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sessions")
    // attendances(count): PostgREST cuenta las filas hijas y devuelve [{ count }].
    .select(`${COLUMNS}, attendances(count)`)
    .eq("category_id", categoryId)
    .gte("held_on", from)
    .lt("held_on", to)
    .order("held_on");
  if (error) throw error;
  return data.map(({ attendances, ...session }) => ({
    ...session,
    present: attendances[0].count,
  }));
}

// null si no existe, es ajena (RLS la oculta) o el id no es un uuid válido.
// cache(): una sola consulta por request aunque la pidan varios componentes.
export const getSession = cache(async function getSession(
  sessionId: string,
): Promise<Session | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sessions")
    .select(COLUMNS)
    .eq("id", sessionId)
    .maybeSingle();
  // 22P02 (invalid_text_representation): el id de la URL no es un uuid.
  if (error?.code === "22P02") return null;
  if (error) throw error;
  return data;
});

export type TodaySession = {
  id: string;
  category: { id: string; name: string; club: { id: string; name: string } };
};

/** Las clases de ese día en todos los clubes del entrenador (panel "Hoy"). */
export async function listSessionsOn(date: string): Promise<TodaySession[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sessions")
    .select("id, category:categories(id, name, club:clubs(id, name))")
    .eq("held_on", date);
  if (error) throw error;
  // shortcut: cast a mano del embed (supabase-js lo tipa como lista; es un objeto).
  return (data as unknown as TodaySession[]).sort(
    (a, b) =>
      a.category.club.name.localeCompare(b.category.club.name, "es") ||
      a.category.name.localeCompare(b.category.name, "es"),
  );
}
