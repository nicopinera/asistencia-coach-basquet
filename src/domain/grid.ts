import { monthRange } from "@/domain/months";
import { isActiveOn } from "@/domain/players";

// Grilla mensual de la categoría (US-303): jugadores × clases del mes. Función pura: recibe las
// tres listas ya leídas de la base y arma la matriz, así se prueba sin Supabase.

export type GridSession = { id: string; held_on: string };

export type GridPlayer = { id: string; first_name: string; last_name: string };

/** Una pertenencia del jugador en la categoría. Puede tener varias (dejó y volvió). */
export type GridMembership = {
  player: GridPlayer;
  joined_on: string;
  left_on: string | null;
};

export type GridAttendance = { session_id: string; player_id: string };

/** 'na' = la clase cae fuera de todas sus pertenencias en la categoría: celda vacía. */
export type GridCellStatus = "present" | "absent" | "na";

// Objeto (y no sólo el estado) para poder sumarle datos sin cambiar la forma.
export type GridCell = {
  sessionId: string;
  status: GridCellStatus;
  /** US-305 AC3: presencia de prueba ("P" en vez de ✓). Sigue contando como presente. */
  trial: boolean;
};

export type GridRow = {
  player: GridPlayer;
  /** Una por clase del mes, en el mismo orden que MonthGrid.sessions. */
  cells: GridCell[];
  presentCount: number;
  /** RN-09: su primera pertenencia en el club (cualquier categoría y temporada) empieza en el mes. */
  isNew: boolean;
  /** Tiene una baja en esta categoría con fecha dentro del mes. */
  hasLeft: boolean;
};

export type MonthGrid = {
  month: string;
  /** Clases del mes ordenadas por fecha. */
  sessions: GridSession[];
  /** Jugadores activos en el mes, ordenados por apellido y nombre. */
  rows: GridRow[];
};

export type MonthGridInput = {
  /** "AAAA-MM". */
  month: string;
  sessions: GridSession[];
  /** Pertenencias de la categoría; las que no tocan el mes se ignoran. */
  memberships: GridMembership[];
  attendances: GridAttendance[];
  /** player_id → fecha de alta de su primera pertenencia en el club. */
  firstClubJoinedOn: Record<string, string>;
  /**
   * US-305: player_id → ids de sus clases de prueba (sus primeras N presencias en el club,
   * src/data/trial.ts). Son ids y no fechas: si fue a dos categorías el mismo día, cada clase
   * cuenta aparte. Las de otras categorías no están en esta grilla y se ignoran.
   */
  trialSessionIds?: Record<string, string[]>;
};

// "AAAA-MM-DD" dentro de [from, to): con este formato el orden alfabético es el cronológico.
const inRange = (date: string, { from, to }: { from: string; to: string }) =>
  date >= from && date < to;

export function buildMonthGrid({
  month,
  sessions,
  memberships,
  attendances,
  firstClubJoinedOn,
  trialSessionIds = {},
}: MonthGridInput): MonthGrid {
  const range = monthRange(month);
  const sortedSessions = [...sessions].sort(
    (a, b) => a.held_on.localeCompare(b.held_on) || a.id.localeCompare(b.id),
  );
  const present = new Set(
    attendances.map((row) => `${row.session_id}|${row.player_id}`),
  );

  // Activo en el mes (sección 2.1): alta ≤ último día y baja (si hay) ≥ primer día. Se agrupan
  // por jugador: quien dejó y volvió tiene una sola fila.
  const byPlayer = new Map<
    string,
    { player: GridPlayer; memberships: GridMembership[] }
  >();
  for (const membership of memberships) {
    const overlaps =
      membership.joined_on < range.to &&
      (membership.left_on === null || membership.left_on >= range.from);
    if (!overlaps) continue;
    const entry = byPlayer.get(membership.player.id) ?? {
      player: membership.player,
      memberships: [],
    };
    entry.memberships.push(membership);
    byPlayer.set(membership.player.id, entry);
  }

  const rows = [...byPlayer.values()].map(({ player, memberships }) => {
    const trialIds = new Set(trialSessionIds[player.id] ?? []);
    const cells: GridCell[] = sortedSessions.map((session) => {
      const status: GridCellStatus = !memberships.some((membership) =>
        isActiveOn(membership, session.held_on),
      )
        ? "na"
        : present.has(`${session.id}|${player.id}`)
          ? "present"
          : "absent";
      return {
        sessionId: session.id,
        status,
        trial: status === "present" && trialIds.has(session.id),
      };
    });
    // Sin dato del club, la primera alta conocida es la de esta categoría.
    const firstJoinedOn =
      firstClubJoinedOn[player.id] ??
      memberships.map((membership) => membership.joined_on).sort()[0];
    return {
      player,
      cells,
      presentCount: cells.filter((cell) => cell.status === "present").length,
      isNew: inRange(firstJoinedOn, range),
      hasLeft: memberships.some(
        (membership) =>
          membership.left_on !== null && inRange(membership.left_on, range),
      ),
    };
  });

  // "es" ordena "Álvarez" junto a "Alvarez" y no después de la "Z".
  rows.sort(
    (a, b) =>
      a.player.last_name.localeCompare(b.player.last_name, "es") ||
      a.player.first_name.localeCompare(b.player.first_name, "es") ||
      a.player.id.localeCompare(b.player.id),
  );

  return { month, sessions: sortedSessions, rows };
}

/**
 * player_id → qué hizo en las clases del mes anteriores a `sessionId`, en orden. Saltea las que
 * están sin cargar: a ésas no faltó nadie (D-45).
 */
export function historyBefore(
  grid: MonthGrid,
  sessionId: string,
): Record<string, GridCellStatus[]> {
  const index = grid.sessions.findIndex((session) => session.id === sessionId);
  const present = presentBySession(grid);
  return Object.fromEntries(
    grid.rows.map((row) => [
      row.player.id,
      row.cells
        .slice(0, Math.max(index, 0))
        .filter((cell) => present[cell.sessionId] > 0)
        .map((cell) => cell.status),
    ]),
  );
}

/** Id de clase → cuántos vinieron. Por id y no por posición: las dadas pueden no ser seguidas. */
export function presentBySession(grid: MonthGrid): Record<string, number> {
  return Object.fromEntries(
    grid.sessions.map((session, i) => [
      session.id,
      grid.rows.filter((row) => row.cells[i].status === "present").length,
    ]),
  );
}

/** Clases dadas: las que cuentan para el %, igual que la vista held_sessions (D-45). */
export function heldSessions(grid: MonthGrid, today: string): GridSession[] {
  const present = presentBySession(grid);
  return grid.sessions.filter(
    (session) => session.held_on <= today && present[session.id] > 0,
  );
}
