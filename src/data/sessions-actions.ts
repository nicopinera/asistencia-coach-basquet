"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sessionErrorMessage } from "@/domain/club-errors";
import { MAX_PLAN_LENGTH, normalizePlan } from "@/domain/session-plan";
import { createClient } from "@/lib/supabase/server";
import { getCategory, type Category } from "./categories";

export type SessionFormState = { error?: string };

// US-306: saved avisa "Plan guardado" (la action no redirige: se sigue en la clase).
export type SessionPlanState = { error?: string; saved?: boolean };

// La fecha la valida la base (formato, unique y temporada) y sessionErrorMessage la traduce.
function readHeldOn(formData: FormData): string {
  const value = formData.get("held_on");
  return typeof value === "string" ? value : "";
}

// Después de guardar, se muestra el mes de la fecha elegida (puede no ser el que se veía).
function sessionsPath(category: Category, heldOn: string) {
  return `/clubes/${category.club_id}/categorias/${category.id}/clases?mes=${heldOn.slice(0, 7)}`;
}

/** AC1, AC2, AC5. Se usa con .bind(null, categoryId). */
export async function createSession(
  categoryId: string,
  _prevState: SessionFormState,
  formData: FormData,
): Promise<SessionFormState> {
  const heldOn = readHeldOn(formData);
  const category = await getCategory(categoryId);
  if (!category) return { error: sessionErrorMessage(undefined) };

  const supabase = await createClient();
  const { error } = await supabase
    .from("sessions")
    .insert({ category_id: categoryId, held_on: heldOn });
  if (error) return { error: sessionErrorMessage(error.code) };

  revalidatePath("/clubes", "layout");
  redirect(sessionsPath(category, heldOn));
}

/** AC3: cambiar la fecha. Se usa con .bind(null, categoryId, sessionId). */
export async function updateSessionDate(
  categoryId: string,
  sessionId: string,
  _prevState: SessionFormState,
  formData: FormData,
): Promise<SessionFormState> {
  const heldOn = readHeldOn(formData);
  const category = await getCategory(categoryId);
  if (!category) return { error: sessionErrorMessage(undefined) };

  const supabase = await createClient();
  // .eq("category_id"): la clase tiene que ser de la categoría de la URL. select: para saber
  // si actualizó algo (RLS no da error, sólo no encuentra la fila).
  const { data, error } = await supabase
    .from("sessions")
    .update({ held_on: heldOn })
    .eq("id", sessionId)
    .eq("category_id", categoryId)
    .select("id");
  if (error) return { error: sessionErrorMessage(error.code) };
  if (data.length === 0) return { error: sessionErrorMessage(undefined) };

  revalidatePath("/clubes", "layout");
  redirect(sessionsPath(category, heldOn));
}

/**
 * US-306 AC1, AC3: escribir, editar o borrar (texto vacío) el plan.
 * Se usa con .bind(null, categoryId, sessionId).
 */
export async function updateSessionPlan(
  categoryId: string,
  sessionId: string,
  _prevState: SessionPlanState,
  formData: FormData,
): Promise<SessionPlanState> {
  const value = formData.get("plan");
  const result = normalizePlan(typeof value === "string" ? value : "");
  if (!result.ok) return { error: result.error };

  const category = await getCategory(categoryId);
  if (!category) return { error: sessionErrorMessage(undefined) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sessions")
    .update({ plan: result.plan })
    .eq("id", sessionId)
    .eq("category_id", categoryId)
    .select("id");
  // 23514: sessions_plan_check. No debería pasar (se validó arriba), pero la base manda.
  if (error?.code === "23514")
    return {
      error: `El plan puede tener hasta ${MAX_PLAN_LENGTH} caracteres.`,
    };
  if (error) return { error: sessionErrorMessage(error.code) };
  if (data.length === 0) return { error: sessionErrorMessage(undefined) };

  // AC4: la lista de clases muestra "Con plan"; revalidar el layout la actualiza.
  revalidatePath("/clubes", "layout");
  return { saved: true };
}

/**
 * AC3: eliminar (confirmación simple). Se usa con .bind(null, categoryId, sessionId).
 * Se llama desde la página de la clase (US-302): vuelve a la lista del mes que tenía.
 */
export async function deleteSession(
  categoryId: string,
  sessionId: string,
): Promise<SessionFormState> {
  const category = await getCategory(categoryId);
  if (!category) return { error: sessionErrorMessage(undefined) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sessions")
    .delete()
    .eq("id", sessionId)
    .eq("category_id", categoryId)
    .select("held_on");
  if (error) return { error: sessionErrorMessage(error.code) };
  if (data.length === 0) return { error: sessionErrorMessage(undefined) };

  revalidatePath("/clubes", "layout");
  redirect(sessionsPath(category, data[0].held_on));
}
