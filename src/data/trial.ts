import { trialStatus, type TrialStatus } from "@/domain/trial";
import { createClient } from "@/lib/supabase/server";

/** El estado de prueba más las clases (ids) que fueron de prueba: la grilla las marca "P". */
export type PlayerTrial = TrialStatus & { trialSessionIds: string[] };

const NONE: PlayerTrial = { status: "none", trialSessionIds: [] };

type PresenceRow = {
  player_id: string;
  session_id: string;
  session: { held_on: string };
};

// Lectura: sin "use server" a propósito. RLS oculta lo ajeno (un jugador ajeno queda "none").
/**
 * US-305: estado de prueba de cada jugador pedido (todos vuelven en el resultado). Dos consultas
 * en total, sin una por jugador: la persona con su marca y la N de su club (embed), y después las
 * presencias de los que están a prueba en TODAS las categorías del club (un jugador es de un solo
 * club, así que todas sus asistencias son de ese club).
 */
export async function getTrialStatuses(
  playerIds: string[],
): Promise<Record<string, PlayerTrial>> {
  const result: Record<string, PlayerTrial> = {};
  if (playerIds.length === 0) return result;
  for (const id of playerIds) result[id] = NONE;

  const supabase = await createClient();
  const players = await supabase
    .from("players")
    .select("id, started_on_trial, club:clubs(trial_sessions)")
    .in("id", playerIds);
  if (players.error) throw players.error;
  // shortcut: cast a mano del embed (supabase-js lo tipa como lista; es un objeto).
  const rows = players.data as unknown as {
    id: string;
    started_on_trial: boolean;
    club: { trial_sessions: number };
  }[];

  // AC1 / D-30: sin N o sin la marca no hace falta mirar sus presencias.
  const onTrial = rows.filter(
    (row) =>
      trialStatus([], row.club.trial_sessions, row.started_on_trial).status !==
      "none",
  );
  if (onTrial.length === 0) return result;

  const presences = await supabase
    .from("attendances")
    .select("player_id, session_id, session:sessions(held_on)")
    .in(
      "player_id",
      onTrial.map((row) => row.id),
    );
  if (presences.error) throw presences.error;

  // Por fecha y, el mismo día (dos categorías), por id: un orden fijo para elegir las "P".
  const byPlayer = new Map<string, { sessionId: string; heldOn: string }[]>();
  for (const row of presences.data as unknown as PresenceRow[]) {
    const list = byPlayer.get(row.player_id) ?? [];
    list.push({ sessionId: row.session_id, heldOn: row.session.held_on });
    byPlayer.set(row.player_id, list);
  }

  for (const row of onTrial) {
    const list = (byPlayer.get(row.id) ?? []).sort(
      (a, b) =>
        a.heldOn.localeCompare(b.heldOn) ||
        a.sessionId.localeCompare(b.sessionId),
    );
    const status = trialStatus(
      list.map((presence) => presence.heldOn),
      row.club.trial_sessions,
      row.started_on_trial,
    );
    // Las de prueba son las primeras de la lista, tantas como trialDates (mismo orden de fecha).
    const trialCount = status.status === "none" ? 0 : status.trialDates.length;
    result[row.id] = {
      ...status,
      trialSessionIds: list
        .slice(0, trialCount)
        .map((presence) => presence.sessionId),
    };
  }
  return result;
}
