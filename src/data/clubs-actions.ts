"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  clubErrorMessage,
  trialSessionsErrorMessage,
} from "@/domain/club-errors";
import { parseTrialSessions } from "@/domain/trial";
import { createClient } from "@/lib/supabase/server";
import { readName } from "./form";

export type ClubState = { error?: string };

// "layout" refresca /clubes y todas las páginas debajo (/clubes/[clubId]).
function refreshClubs() {
  revalidatePath("/clubes", "layout");
}

export async function createClub(
  _prevState: ClubState,
  formData: FormData,
): Promise<ClubState> {
  const result = readName(formData);
  if (!result.ok) return { error: result.error };

  const supabase = await createClient();
  // coach_id no se manda: lo pone el default auth.uid() de la tabla.
  const { error } = await supabase.from("clubs").insert({ name: result.name });
  if (error) return { error: clubErrorMessage(error.code) };

  refreshClubs();
  return {};
}

// Se usa con .bind(null, clubId). El clubId también viene del navegador: no es confiable,
// pero RLS impide tocar clubes ajenos (0 filas afectadas, sin error).
export async function renameClub(
  clubId: string,
  _prevState: ClubState,
  formData: FormData,
): Promise<ClubState> {
  const result = readName(formData);
  if (!result.ok) return { error: result.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("clubs")
    .update({ name: result.name })
    .eq("id", clubId);
  if (error) return { error: clubErrorMessage(error.code) };

  refreshClubs();
  return {};
}

/** Estado del form "Clases de prueba": `value` es lo escrito, para no perderlo si hubo error. */
export type TrialSessionsState = { error?: string; value?: string };

/**
 * US-305: N del club ("Clases de prueba", 0 a 20). Se usa con .bind(null, clubId); RLS impide
 * tocar clubes ajenos. AC6: el estado de prueba se calcula al leer, así que con refrescar alcanza
 * para que todos los jugadores del club se recalculen.
 */
export async function updateTrialSessions(
  clubId: string,
  _prevState: TrialSessionsState,
  formData: FormData,
): Promise<TrialSessionsState> {
  const field = formData.get("trial_sessions");
  const raw = typeof field === "string" ? field : "";
  const parsed = parseTrialSessions(raw);
  if (!parsed.ok) return { error: parsed.error, value: raw };

  const supabase = await createClient();
  const { error } = await supabase
    .from("clubs")
    .update({ trial_sessions: parsed.value })
    .eq("id", clubId);
  if (error)
    return { error: trialSessionsErrorMessage(error.code), value: raw };

  refreshClubs();
  return {};
}

// La confirmación escribiendo el nombre (RN-07) la hace ConfirmDialog antes de llamar acá.
export async function deleteClub(clubId: string): Promise<ClubState> {
  const supabase = await createClient();
  const { error } = await supabase.from("clubs").delete().eq("id", clubId);
  if (error) return { error: clubErrorMessage(error.code) };

  refreshClubs();
  // Se borra desde /clubes/[clubId], que deja de existir: volver al listado.
  redirect("/clubes");
}
