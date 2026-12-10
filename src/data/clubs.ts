import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Club = { id: string; name: string };

/** El club con su configuración. US-305: `trial_sessions` = N de la prueba (0 = sin prueba). */
export type ClubDetail = Club & { trial_sessions: number };

// Lectura de datos: sin "use server" a propósito, para no exponerla como Server Action.
// RLS filtra por coach_id: sólo vuelven los clubes del usuario logueado.
export async function listClubs(): Promise<Club[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clubs")
    .select("id, name")
    .order("name");
  // Una lectura fallida no tiene mensaje que mostrar en un form: que la ataje error.tsx.
  if (error) throw error;
  return data;
}

// null si no existe, es de otro entrenador (RLS lo oculta) o el id no es un uuid válido.
// cache(): una sola consulta por request aunque la pidan varios componentes.
export const getClub = cache(async function getClub(
  clubId: string,
): Promise<ClubDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clubs")
    .select("id, name, trial_sessions")
    .eq("id", clubId)
    .maybeSingle();
  // 22P02 (invalid_text_representation): el id de la URL no es un uuid, ej. /clubes/hola.
  if (error?.code === "22P02") return null;
  if (error) throw error;
  return data;
});
