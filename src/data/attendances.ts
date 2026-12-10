import {
  buildMonthGrid,
  type GridAttendance,
  type GridMembership,
  type MonthGrid,
} from "@/domain/grid";
import { monthRange } from "@/domain/months";
import { isActiveOn } from "@/domain/players";
import type { TrialStatus } from "@/domain/trial";
import { createClient } from "@/lib/supabase/server";
import { listPlayers, type Player } from "./players";
import { listSessions, type Session } from "./sessions";
import { getTrialStatuses } from "./trial";

export type AttendanceRow = {
  player: Player;
  present: boolean;
  /** US-305: para la marca "En prueba · k de N". Sin dato = sin prueba. */
  trial?: TrialStatus;
};

// Lectura: sin "use server" a propósito. RLS oculta lo ajeno.
/**
 * AC1 + AC3: jugadores activos en la fecha de la clase (no "hoy": alguien dado de baja después
 * sigue figurando en sus clases viejas), cada uno con si quedó guardado como presente.
 */
export async function getSessionAttendance(
  session: Session,
): Promise<AttendanceRow[]> {
  const supabase = await createClient();
  // shortcut: trae todas las pertenencias de la categoría y filtra en JS (decenas de filas por
  // temporada); si crece, filtrar por fecha en la consulta.
  const [memberships, attendances] = await Promise.all([
    listPlayers(session.category_id, { includeInactive: true }),
    supabase
      .from("attendances")
      .select("player_id")
      .eq("session_id", session.id),
  ]);
  if (attendances.error) throw attendances.error;

  const present = new Set(attendances.data.map((row) => row.player_id));
  // listPlayers ya viene ordenado por apellido.
  const active = memberships.filter((membership) =>
    isActiveOn(membership, session.held_on),
  );
  // US-305: el estado de prueba se calcula con las presencias en todo el club.
  const trials = await getTrialStatuses(active.map(({ player }) => player.id));
  return active.map(({ player }) => ({
    player,
    present: present.has(player.id),
    trial: trials[player.id],
  }));
}

/**
 * US-303: grilla del mes de la categoría. Consultas en tandas (sin una por jugador): clases y
 * pertenencias activas en el mes; después, las asistencias de esas clases, la primera alta en el
 * club de esos jugadores (para "Nuevo", RN-09) y su estado de prueba (las "P", US-305).
 */
export async function getMonthGrid(
  categoryId: string,
  month: string,
): Promise<MonthGrid> {
  const { from, to } = monthRange(month);
  const supabase = await createClient();

  // Activo en el mes (sección 2.1): alta ≤ último día (< 1° del mes siguiente) y sin baja o con
  // baja ≥ 1° del mes. La pertenencia trae al jugador embebido (ver players.ts).
  const [sessions, membershipsResult] = await Promise.all([
    listSessions(categoryId, month),
    supabase
      .from("category_players")
      .select("joined_on, left_on, player:players(id, first_name, last_name)")
      .eq("category_id", categoryId)
      .lt("joined_on", to)
      .or(`left_on.is.null,left_on.gte.${from}`),
  ]);
  if (membershipsResult.error) throw membershipsResult.error;
  // shortcut: cast a mano del embed (supabase-js lo tipa como lista; es un objeto).
  const memberships = membershipsResult.data as unknown as GridMembership[];

  const sessionIds = sessions.map((session) => session.id);
  const playerIds = [...new Set(memberships.map((m) => m.player.id))];

  const [attendances, firstJoins, trials] = await Promise.all([
    sessionIds.length === 0 || playerIds.length === 0
      ? { data: [] as GridAttendance[], error: null }
      : supabase
          .from("attendances")
          .select("session_id, player_id")
          .in("session_id", sessionIds),
    // Todas las pertenencias de esos jugadores en el club (RLS deja ver sólo las propias).
    playerIds.length === 0
      ? { data: [] as { player_id: string; joined_on: string }[], error: null }
      : supabase
          .from("category_players")
          .select("player_id, joined_on")
          .in("player_id", playerIds),
    getTrialStatuses(playerIds),
  ]);
  if (attendances.error) throw attendances.error;
  if (firstJoins.error) throw firstJoins.error;

  const firstClubJoinedOn: Record<string, string> = {};
  for (const { player_id, joined_on } of firstJoins.data) {
    const current = firstClubJoinedOn[player_id];
    if (current === undefined || joined_on < current) {
      firstClubJoinedOn[player_id] = joined_on;
    }
  }

  return buildMonthGrid({
    month,
    sessions,
    memberships,
    attendances: attendances.data,
    firstClubJoinedOn,
    trialSessionIds: Object.fromEntries(
      Object.entries(trials).map(([playerId, trial]) => [
        playerId,
        trial.trialSessionIds,
      ]),
    ),
  });
}
