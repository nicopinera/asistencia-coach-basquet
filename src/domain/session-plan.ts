// Plan de la clase (US-306, D-31): texto plano con saltos de línea.
// Misma regla que el check sessions_plan_check (0008_session_plan.sql).
export const MAX_PLAN_LENGTH = 2000;

export type PlanResult =
  { ok: true; plan: string | null } | { ok: false; error: string };

export function normalizePlan(input: string): PlanResult {
  // El navegador envía los saltos de línea de un <textarea> como \r\n: se guardan como \n
  // para que el largo coincida con lo que el entrenador ve (un renglón = un carácter).
  const plan = input.replace(/\r\n?/g, "\n").trim();
  // Vacío o sólo espacios = borrar el plan (null, no "").
  if (plan === "") return { ok: true, plan: null };
  // [...plan] cuenta caracteres como char_length de Postgres (un emoji es 1, no 2).
  if ([...plan].length > MAX_PLAN_LENGTH)
    return {
      ok: false,
      error: `El plan puede tener hasta ${MAX_PLAN_LENGTH} caracteres.`,
    };
  return { ok: true, plan };
}
