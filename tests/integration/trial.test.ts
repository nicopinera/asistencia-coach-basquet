import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { getTrialStatuses } from "@/data/trial";
import { localSupabase, signedInCoach } from "./helpers";

// Test de integración de src/data/trial.ts (US-305) con la API real de Supabase LOCAL (requiere
// `npx supabase start`). createClient del servidor de Next lee cookies: acá se reemplaza por un
// cliente con la sesión del entrenador ya iniciada, y getTrialStatuses corre tal cual.
const auth = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => auth.client,
}));

describe("US-305: getTrialStatuses", () => {
  let admin: SupabaseClient;
  let coachA: SupabaseClient;
  let coachB: SupabaseClient;
  const userIds: string[] = [];
  let clubId: string;
  let trialId: string; // vino a probar: en U13 y en U15
  let rosterId: string; // ya era del plantel (sin la marca)
  const s: Record<string, string> = {};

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
    startedOnTrial: boolean,
  ) {
    const { data, error } = await coachA.rpc("create_player", {
      p_category_id: categoryId,
      p_first_name: "Jugador",
      p_last_name: lastName,
      p_birth_year: null,
      p_joined_on: "2026-03-01",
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

  async function setTrialSessions(n: number) {
    // Como lo hace updateTrialSessions: authenticated puede actualizar la columna.
    const { error } = await coachA
      .from("clubs")
      .update({ trial_sessions: n })
      .eq("id", clubId);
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

    clubId = await insertId("clubs", { name: "Club" });
    const u13 = await insertId("categories", {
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
      ["u13-02", u13, "2026-03-02"],
      ["u13-09", u13, "2026-03-09"],
      ["u13-16", u13, "2026-03-16"],
      ["u15-02", u15, "2026-03-02"],
    ]) {
      s[key] = await insertId("sessions", {
        category_id: category,
        held_on: heldOn,
      });
    }

    trialId = await createPlayer(u13, "Prueba", true);
    rosterId = await createPlayer(u13, "Plantel", false);
    await insertId("category_players", {
      category_id: u15,
      player_id: trialId,
      joined_on: "2026-03-01",
    });

    // Prueba: fue el 2/3 a U13 y a U15, faltó el 9/3 y volvió el 16/3 (3 presencias).
    await attend(s["u13-02"], [trialId, rosterId]);
    await attend(s["u15-02"], [trialId]);
    await attend(s["u13-09"], [rosterId]);
    await attend(s["u13-16"], [trialId]);
    auth.client = coachA;
  }, 60_000);

  afterAll(async () => {
    for (const id of userIds) await admin.auth.admin.deleteUser(id);
  });

  test("AC1: con N = 0 (el default) nadie está en prueba", async () => {
    auth.client = coachA;
    const statuses = await getTrialStatuses([trialId, rosterId]);

    expect(statuses[trialId]).toEqual({ status: "none", trialSessionIds: [] });
    expect(statuses[rosterId]).toEqual({ status: "none", trialSessionIds: [] });
  });

  test("AC2: en prueba hasta su N-ésima presencia en cualquier categoría; las ausencias no suman", async () => {
    auth.client = coachA;
    await setTrialSessions(4);

    const statuses = await getTrialStatuses([trialId, rosterId]);

    expect(statuses[trialId]).toMatchObject({
      status: "trial",
      attended: 3,
      of: 4,
      trialDates: ["2026-03-02", "2026-03-02", "2026-03-16"],
    });
    expect([...statuses[trialId].trialSessionIds].sort()).toEqual(
      [s["u13-02"], s["u15-02"], s["u13-16"]].sort(),
    );
    // D-30: sin la marca no entra a prueba, aunque el club la use.
    expect(statuses[rosterId]).toEqual({ status: "none", trialSessionIds: [] });
  });

  test("AC4 + AC6: bajar N recalcula: con N = 3 queda confirmado", async () => {
    auth.client = coachA;
    await setTrialSessions(3);

    const statuses = await getTrialStatuses([trialId]);

    expect(statuses[trialId].status).toBe("confirmed");
    expect(statuses[trialId].trialSessionIds).toHaveLength(3);
  });

  test("dos categorías el mismo día cuentan como dos presencias (N = 2: las dos del 2/3)", async () => {
    auth.client = coachA;
    await setTrialSessions(2);

    const statuses = await getTrialStatuses([trialId]);

    expect(statuses[trialId]).toMatchObject({
      status: "confirmed",
      trialDates: ["2026-03-02", "2026-03-02"],
    });
    expect([...statuses[trialId].trialSessionIds].sort()).toEqual(
      [s["u13-02"], s["u15-02"]].sort(),
    );
  });

  test("RLS: otro entrenador no ve la prueba de jugadores ajenos", async () => {
    auth.client = coachB;

    const statuses = await getTrialStatuses([trialId]);

    expect(statuses[trialId]).toEqual({ status: "none", trialSessionIds: [] });
  });

  test("sin jugadores no consulta nada", async () => {
    auth.client = null; // si consultara, fallaría
    expect(await getTrialStatuses([])).toEqual({});
  });
});
