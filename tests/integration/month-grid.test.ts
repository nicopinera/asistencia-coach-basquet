import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { getMonthGrid } from "@/data/attendances";
import type { GridRow } from "@/domain/grid";
import { localSupabase, signedInCoach } from "./helpers";

// Test de integración de getMonthGrid (US-303, más las "P" de US-305) con la API real de
// Supabase LOCAL (requiere `npx supabase start`). createClient del servidor de Next lee cookies:
// acá se reemplaza por un cliente con la sesión del entrenador ya iniciada, y las consultas de
// PostgREST (filtro de activos en el mes, embed del jugador, asistencias, primera alta en el
// club) corren tal cual contra la base.
const auth = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => auth.client,
}));

const MONTH = "2026-03";

describe("US-303: getMonthGrid", () => {
  let admin: SupabaseClient;
  let coachA: SupabaseClient;
  let coachB: SupabaseClient;
  const userIds: string[] = [];
  let u13: string;
  const s: Record<string, string> = {};
  const p: Record<string, string> = {};

  async function insertId(table: string, row: Record<string, unknown>) {
    const { data, error } = await coachA
      .from(table)
      .insert(row)
      .select("id")
      .single();
    if (error) throw error;
    return data.id as string;
  }

  async function createPlayer(
    categoryId: string,
    lastName: string,
    joinedOn: string,
    startedOnTrial = false,
  ) {
    const { data, error } = await coachA.rpc("create_player", {
      p_category_id: categoryId,
      p_first_name: "Jugador",
      p_last_name: lastName,
      p_birth_year: null,
      p_joined_on: joinedOn,
      p_started_on_trial: startedOnTrial,
    });
    if (error) throw error;
    return data as string;
  }

  async function attend(sessionId: string, playerIds: string[]) {
    const { error } = await coachA.rpc("set_session_attendance", {
      p_session_id: sessionId,
      p_player_ids: playerIds,
    });
    if (error) throw error;
  }

  async function leave(playerId: string, leftOn: string) {
    const { error } = await coachA
      .from("category_players")
      .update({ left_on: leftOn })
      .eq("player_id", playerId)
      .eq("category_id", u13);
    if (error) throw error;
  }

  beforeAll(async () => {
    const local = localSupabase();
    admin = local.admin;
    const a = await signedInCoach(admin, local.url, local.publishableKey);
    const b = await signedInCoach(admin, local.url, local.publishableKey);
    userIds.push(a.id, b.id);
    coachA = a.client;
    coachB = b.client;

    // N = 2: las dos primeras presencias de quien vino a probar son "P".
    const clubId = await insertId("clubs", { name: "Club", trial_sessions: 2 });
    u13 = await insertId("categories", {
      club_id: clubId,
      name: "U13",
      season_year: 2026,
    });
    const u15 = await insertId("categories", {
      club_id: clubId,
      name: "U15",
      season_year: 2026,
    });
    for (const [key, category, heldOn] of [
      ["feb", u13, "2026-02-27"],
      ["m02", u13, "2026-03-02"],
      ["m09", u13, "2026-03-09"],
      ["m16", u13, "2026-03-16"],
      ["apr", u13, "2026-04-06"],
      ["u15", u15, "2026-03-02"],
    ]) {
      s[key] = await insertId("sessions", {
        category_id: category,
        held_on: heldOn,
      });
    }

    // Activos en marzo: Antiguo (desde enero), Baja (deja el 10/3), Movido (entra a U13 el 5/3
    // pero está en el club desde enero, en U15) y Prueba (entra el 1/3, vino a probar).
    // Fuera de marzo: Ido (dejó en febrero) y Tarde (entra en abril).
    p.antiguo = await createPlayer(u13, "Antiguo", "2026-01-10");
    p.baja = await createPlayer(u13, "Baja", "2026-01-10");
    p.ido = await createPlayer(u13, "Ido", "2026-01-10");
    p.tarde = await createPlayer(u13, "Tarde", "2026-04-01");
    p.movido = await createPlayer(u15, "Movido", "2026-01-05");
    await insertId("category_players", {
      category_id: u13,
      player_id: p.movido,
      joined_on: "2026-03-05",
    });
    p.prueba = await createPlayer(u13, "Prueba", "2026-03-01", true);
    await insertId("category_players", {
      category_id: u15,
      player_id: p.prueba,
      joined_on: "2026-03-01",
    });

    await attend(s.feb, [p.antiguo, p.baja]);
    await attend(s.m02, [p.antiguo, p.baja, p.prueba]);
    await attend(s.u15, [p.prueba, p.movido]);
    await attend(s.m09, [p.antiguo, p.movido, p.prueba]);
    await attend(s.m16, [p.prueba]);
    await attend(s.apr, [p.antiguo, p.tarde]);
    await leave(p.ido, "2026-02-20");
    await leave(p.baja, "2026-03-10");
  }, 60_000);

  afterAll(async () => {
    for (const id of userIds) await admin.auth.admin.deleteUser(id);
  });

  const marks = (row: GridRow) =>
    row.cells.map((cell) =>
      cell.status === "present" ? (cell.trial ? "P" : "✓") : cell.status,
    );

  test("AC1 + AC2: clases del mes, activos en el mes, asistencias, Nuevo y Baja", async () => {
    auth.client = coachA;

    const grid = await getMonthGrid(u13, MONTH);

    expect(grid.sessions.map((session) => session.id)).toEqual([
      s.m02,
      s.m09,
      s.m16,
    ]);
    // Ido (baja antes del mes) y Tarde (alta después) no están; ordenados por apellido.
    const byName = Object.fromEntries(
      grid.rows.map((row) => [row.player.last_name, row]),
    );
    expect(grid.rows.map((row) => row.player.last_name)).toEqual([
      "Antiguo",
      "Baja",
      "Movido",
      "Prueba",
    ]);
    expect(byName.Antiguo.player).toEqual({
      id: p.antiguo,
      first_name: "Jugador",
      last_name: "Antiguo",
    });

    expect(marks(byName.Antiguo)).toEqual(["✓", "✓", "absent"]);
    expect(byName.Antiguo.presentCount).toBe(2);
    expect(byName.Antiguo.isNew).toBe(false);

    // La baja incluye su día; el 16 ya no aplica.
    expect(marks(byName.Baja)).toEqual(["✓", "absent", "na"]);
    expect(byName.Baja.hasLeft).toBe(true);

    // RN-09: entró a U13 en marzo pero al club en enero (U15): no es nuevo. El 2/3 no aplica.
    expect(marks(byName.Movido)).toEqual(["na", "✓", "absent"]);
    expect(byName.Movido.isNew).toBe(false);
  });

  test("US-305 AC3: las primeras N presencias en el club (incluida la de U15) se ven como P", async () => {
    auth.client = coachA;

    const grid = await getMonthGrid(u13, MONTH);
    const prueba = grid.rows.find((row) => row.player.id === p.prueba)!;

    // N = 2: sus dos primeras presencias son U13 y U15 del 2/3; la del 9/3 ya es normal.
    expect(marks(prueba)).toEqual(["P", "✓", "✓"]);
    expect(prueba.presentCount).toBe(3);
    expect(prueba.isNew).toBe(true);
  });

  test("RLS: otro entrenador no ve la grilla ajena", async () => {
    auth.client = coachB;

    const grid = await getMonthGrid(u13, MONTH);

    expect(grid).toEqual({ month: MONTH, sessions: [], rows: [] });
  });
});
