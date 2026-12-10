// Jugadores en prueba (US-305, RN-11). Función pura: el estado se CALCULA con las presencias, no
// se guarda; así cambiar N (clubs.trial_sessions) recalcula a todos, incluso hacia atrás (AC6).

/** Mismo rango que el check clubs_trial_sessions_check (0010). */
export const MAX_TRIAL_SESSIONS = 20;

export type TrialStatus =
  /** El club no usa prueba (N = 0) o no entró con "Viene a probar" (D-30). */
  | { status: "none" }
  /** Fue a `attended` de `of` clases: todas sus presencias son de prueba. */
  | { status: "trial"; attended: number; of: number; trialDates: string[] }
  /** Llegó a N presencias: sus primeras N son de prueba ("P" en la grilla). */
  | { status: "confirmed"; trialDates: string[] };

/**
 * Estado de prueba de un jugador. La firma del PRD es `trialStatus(attendedDates, trialSessions)`;
 * se suma `startedOnTrial` (la marca del alta, D-30) para que la función decida sola "sin prueba".
 *
 * - `attendedDates`: fechas "AAAA-MM-DD" de las clases a las que FUE, en cualquier categoría del
 *   club (las ausencias no llegan: no suman). Cada presencia es una clase: si fue a dos categorías
 *   el mismo día, la fecha viene dos veces y cuenta dos (son dos clases distintas, D-28).
 * - `trialDates`: sus primeras N presencias en orden de fecha (con repetidas si las hay).
 */
export function trialStatus(
  attendedDates: string[],
  trialSessions: number,
  startedOnTrial: boolean,
): TrialStatus {
  if (!startedOnTrial || trialSessions <= 0) return { status: "none" };
  // "AAAA-MM-DD": el orden alfabético es el cronológico. Copia: no se toca lo recibido.
  const sorted = [...attendedDates].sort();
  if (sorted.length < trialSessions) {
    return {
      status: "trial",
      attended: sorted.length,
      of: trialSessions,
      trialDates: sorted,
    };
  }
  return { status: "confirmed", trialDates: sorted.slice(0, trialSessions) };
}

/** "Clases de prueba" del club (0 a 20), o un error. Sólo enteros escritos como dígitos. */
export function parseTrialSessions(
  raw: string,
): { ok: true; value: number } | { ok: false; error: string } {
  const value = raw.trim();
  if (/^\d{1,2}$/.test(value) && Number(value) <= MAX_TRIAL_SESSIONS) {
    return { ok: true, value: Number(value) };
  }
  return {
    ok: false,
    error: `Las clases de prueba tienen que ser un número entre 0 y ${MAX_TRIAL_SESSIONS}.`,
  };
}
