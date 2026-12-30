import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { getClubPlayer, searchClubPlayers } from "@/data/players";
import {
  getCategoryMonths,
  getCategorySeasons,
  getClubMonths,
  getClubSeasons,
  getMonthByCategory,
  getMonthRanking,
  getPlayerTrajectory,
  getSeasonByCategory,
  getSeasonRanking,
} from "@/data/stats";
import { todayInArgentina } from "@/domain/season";
import { withCategoryTotals } from "@/domain/trajectory";
import { localSupabase, signedInCoach } from "./helpers";

// US-401: las vistas contra las definiciones de la sección 2.1 del PRD, con la API real de
// Supabase LOCAL (requiere `npx supabase start`).
const auth = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => auth.client,
}));

describe("US-401: vistas de estadísticas", () => {
  let admin: SupabaseClient;
  let coachA: SupabaseClient;
  let coachB: SupabaseClient;
  const userIds: string[] = [];
  let clubId: string;
  let u13: string;
  let u15: string;
  let future: string;
  let ids: Record<"alvarez" | "viejo" | "vuelve" | "doble" | "lejano", string>;

  async function insertId(table: string, row: Record<string, unknown>) {
    const { data, error } = await coachA
      .from(table)
      .insert(row)
      .select("id")
      .single();
    if (error) throw error;
    return data.id as string;
  }

  const category = (name: string, season_year: number) =>
    insertId("categories", { club_id: clubId, name, season_year });

  async function player(
    categoryId: string,
    lastName: string,
    joinedOn: string,
    trial = false,
  ) {
    const { data, error } = await coachA.rpc("create_player", {
      p_category_id: categoryId,
      p_first_name: "Jugador",
      p_last_name: lastName,
      p_birth_year: null,
      p_joined_on: joinedOn,
      p_started_on_trial: trial,
    });
    if (error) throw error;
    return data as string;
  }

  const join = (category_id: string, player_id: string, joined_on: string) =>
    insertId("category_players", { category_id, player_id, joined_on });

  async function leave(playerId: string, leftOn: string) {
    const { error } = await coachA
      .from("category_players")
      .update({ left_on: leftOn })
      .eq("player_id", playerId)
      .eq("category_id", u13);
    if (error) throw error;
  }

  async function session(
    categoryId: string,
    heldOn: string,
    present: string[],
  ) {
    const id = await insertId("sessions", {
      category_id: categoryId,
      held_on: heldOn,
    });
    const { error } = await coachA.rpc("set_session_attendance", {
      p_session_id: id,
      p_player_ids: present,
    });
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

    clubId = await insertId("clubs", { name: "Club", trial_sessions: 2 });
    const u13Last = await category("U13", 2025);
    u13 = await category("U13", 2026);
    u15 = await category("U15", 2026);
    future = await category("U13", 2099);

    const alvarez = await player(u13Last, "Álvarez", "2025-03-01"); // no siguió en 2026
    const viejo = await player(u13Last, "Viejo", "2025-03-01"); // cambia de temporada
    await join(u13, viejo, "2026-03-01");
    const nueva = await player(u13, "Nueva", "2026-03-01");
    const vuelve = await player(u13, "Vuelve", "2026-03-01"); // deja y vuelve
    const doble = await player(u13, "Doble", "2026-03-01"); // en dos categorías
    await join(u15, doble, "2026-03-01");
    const prueba = await player(u13, "Prueba", "2026-03-01", true); // no la completa
    const confirma = await player(u13, "Confirma", "2026-03-02", true); // la completa
    await player(u15, "Tarde", "2026-03-20"); // sin clases aplicables en marzo

    await session(u13, "2026-03-02", [
      viejo,
      nueva,
      vuelve,
      doble,
      prueba,
      confirma,
    ]);
    await session(u13, "2026-03-09", [viejo, nueva, confirma]);
    await leave(vuelve, "2026-03-10");
    await session(u13, "2026-03-16", [viejo, doble]);
    await leave(prueba, "2026-03-20");
    await session(u13, "2026-03-23", [viejo, nueva]);
    await join(u13, vuelve, "2026-04-05");
    await session(u13, "2026-04-06", [viejo]);
    await session(u15, "2026-03-02", [doble]);

    const lejano = await player(future, "Lejano", "2099-01-01");
    await session(future, "2099-03-01", [lejano]);
    ids = { alvarez, viejo, vuelve, doble, lejano };
  }, 60_000);

  afterAll(async () => {
    for (const id of userIds) await admin.auth.admin.deleteUser(id);
  });

  test("AC1 + AC4: activos, nuevos, abandonos, pruebas y asistencia del mes", async () => {
    auth.client = coachA;
    const months = await getCategoryMonths(u13);

    // Viejo venía de otra temporada y Prueba dejó en la prueba: ninguno es nuevo ni abandono.
    expect(months[2]).toEqual({
      category_id: u13,
      month: "2026-03-01",
      active: 6,
      on_trial: 1,
      new: 4,
      left_count: 1,
      dropped_trials: 1,
      sessions: 4,
      present: 13,
      applicable: 21,
    });
    // Vuelve volvió: está activo y no cuenta como nuevo.
    expect(months[3]).toMatchObject({
      active: 5,
      on_trial: 0,
      new: 0,
      left_count: 0,
      sessions: 1,
      present: 1,
      applicable: 5,
    });
  });

  test("AC2: están los 12 meses; uno sin clases aparece con 0", async () => {
    auth.client = coachA;
    const months = await getCategoryMonths(u13);

    expect(months).toHaveLength(12);
    expect(months[4]).toMatchObject({
      month: "2026-05-01",
      active: 5,
      sessions: 0,
      applicable: 0,
    });
  });

  test("D-45: una clase futura no cuenta, aunque tenga asistencia guardada", async () => {
    auth.client = coachA;
    const months = await getCategoryMonths(future);

    expect(months[2]).toMatchObject({ active: 1, sessions: 0, applicable: 0 });
  });

  test("D-45: la clase de hoy cuenta recién cuando se toma la asistencia", async () => {
    auth.client = coachA;
    const today = todayInArgentina();
    const year = Number(today.slice(0, 4));
    // En otro club: no cambia los números de los otros tests.
    const otherClub = await insertId("clubs", { name: "Otro" });
    const u9 = await insertId("categories", {
      club_id: otherClub,
      name: "U9",
      season_year: year,
    });
    const hoy = await player(u9, "Hoy", `${year}-01-01`);
    const id = await insertId("sessions", { category_id: u9, held_on: today });
    const thisMonth = async () =>
      (await getCategoryMonths(u9))[Number(today.slice(5, 7)) - 1];

    expect(await thisMonth()).toMatchObject({ sessions: 0, applicable: 0 });

    const { error } = await coachA.rpc("set_session_attendance", {
      p_session_id: id,
      p_player_ids: [hoy],
    });
    if (error) throw error;
    expect(await thisMonth()).toMatchObject({
      sessions: 1,
      present: 1,
      applicable: 1,
    });

    await coachA.from("clubs").delete().eq("id", otherClub);
  });

  test("US-404: en el club cada persona cuenta una vez y las clases se suman", async () => {
    auth.client = coachA;
    const months = await getClubMonths(clubId, 2026);

    // 6 de U13 + Tarde; Doble está en las dos y cuenta una vez. Clases: 4 de U13 + 1 de U15.
    expect(months[2]).toEqual({
      month: "2026-03-01",
      active: 7,
      new: 5,
      left_count: 1,
      sessions: 5,
      present: 14,
      applicable: 22,
    });
  });

  test("D-45: una clase pasada sin ningún presente está sin cargar: no es falta de nadie", async () => {
    auth.client = coachA;
    // En otro club: no cambia los números de los otros tests.
    const otherClub = await insertId("clubs", { name: "Sin cargar" });
    const u9 = await insertId("categories", {
      club_id: otherClub,
      name: "U9",
      season_year: 2025,
    });
    const ana = await player(u9, "Ana", "2025-03-01");
    await player(u9, "Beto", "2025-03-01");
    await session(u9, "2025-03-03", [ana]);
    await session(u9, "2025-03-05", []);

    expect((await getCategoryMonths(u9))[2]).toMatchObject({
      sessions: 1,
      present: 1,
      applicable: 2,
    });
    await coachA.from("clubs").delete().eq("id", otherClub);
  });

  test("US-406: la temporada del club cuenta personas distintas y suma las clases", async () => {
    auth.client = coachA;
    const seasons = await getClubSeasons(clubId, 2026);

    expect(seasons).toEqual([
      // Las dos personas de 2025 entraron ese año; no hubo clases.
      {
        season_year: 2025,
        players: 2,
        new: 2,
        left_count: 0,
        sessions: 0,
        present: 0,
        applicable: 0,
      },
      // 6 de U13 + Tarde: Doble está en las dos categorías y cuenta una vez, también como nuevo.
      // Dejó Vuelve; Prueba no, porque se fue en la prueba.
      {
        season_year: 2026,
        players: 7,
        new: 5,
        left_count: 1,
        sessions: 6,
        present: 15,
        applicable: 27,
      },
    ]);
  });

  test("US-406: la temporada de cada categoría, por id", async () => {
    auth.client = coachA;
    const byCategory = await getSeasonByCategory(clubId, 2026);

    expect(Object.keys(byCategory).sort()).toEqual([u13, u15].sort());
    expect(byCategory[u13]).toMatchObject({ players: 6, sessions: 5 });
    expect(byCategory[u15]).toMatchObject({ players: 2, sessions: 1 });
  });

  test("getMonthByCategory trae ese mes de cada categoría de la temporada", async () => {
    auth.client = coachA;
    const byCategory = await getMonthByCategory("2026-03");

    expect(Object.keys(byCategory).sort()).toEqual([u13, u15].sort());
    expect(byCategory[u15]).toMatchObject({ active: 2, sessions: 1 });
  });

  test("US-403: ranking por %, presentes y apellido; con las bajas marcadas", async () => {
    auth.client = coachA;
    const ranking = await getMonthRanking(u13, "2026-03");

    expect(
      ranking.map((r) => [r.last_name, r.present, r.applicable, r.has_left]),
    ).toEqual([
      ["Viejo", 4, 4, false],
      ["Nueva", 3, 4, false],
      ["Confirma", 2, 4, false],
      ["Doble", 2, 4, false],
      ["Vuelve", 1, 2, true],
      ["Prueba", 1, 3, true],
    ]);
  });

  test("US-403: sin clases aplicables va al final; quien volvió no figura como baja", async () => {
    auth.client = coachA;
    const month = await getMonthRanking(u15, "2026-03");
    expect(month.map((r) => [r.last_name, r.applicable])).toEqual([
      ["Doble", 1],
      ["Tarde", 0],
    ]);

    const season = await getSeasonRanking(u13, 2026);
    expect(season.find((r) => r.last_name === "Vuelve")).toMatchObject({
      present: 1,
      applicable: 3,
      has_left: false,
    });
  });

  test("D-46: interanual por nombre de categoría, hasta la temporada pedida", async () => {
    auth.client = coachA;
    const seasons = await getCategorySeasons(clubId, "U13", 2026);

    expect(seasons.map((s) => s.season_year)).toEqual([2025, 2026]);
    expect(seasons[1]).toMatchObject({
      players: 6,
      new: 4,
      left_count: 1,
      sessions: 5,
      present: 14,
      applicable: 26,
    });
  });

  test("US-405 AC1: cambió de temporada; sin clases da 0 y no una falta", async () => {
    auth.client = coachA;
    const trajectory = await getPlayerTrajectory(ids.viejo);

    expect(
      trajectory.map((s) => [
        s.category_name,
        s.season_year,
        s.joined_on,
        s.present,
        s.applicable,
      ]),
    ).toEqual([
      ["U13", 2025, "2025-03-01", 0, 0],
      ["U13", 2026, "2026-03-01", 5, 5],
    ]);
  });

  test("US-405 AC2: quien dejó y volvió tiene dos tramos que suman lo del ranking", async () => {
    auth.client = coachA;
    const trajectory = await getPlayerTrajectory(ids.vuelve);

    expect(
      trajectory.map((s) => [s.joined_on, s.left_on, s.present, s.applicable]),
    ).toEqual([
      ["2026-03-01", "2026-03-10", 1, 2],
      ["2026-04-05", null, 0, 1],
    ]);
    const ranking = await getSeasonRanking(u13, 2026);
    const row = ranking.find((r) => r.player_id === ids.vuelve);
    expect(withCategoryTotals(trajectory)[1].total).toEqual({
      present: row?.present,
      applicable: row?.applicable,
    });
  });

  test("US-405: en dos categorías a la vez, cada una con sus clases", async () => {
    auth.client = coachA;
    const trajectory = await getPlayerTrajectory(ids.doble);

    expect(
      trajectory.map((s) => [s.category_name, s.present, s.applicable]),
    ).toEqual([
      ["U13", 2, 5],
      ["U15", 1, 1],
    ]);
  });

  test("US-405: el buscador ignora acentos y mayúsculas, y dice la categoría actual", async () => {
    auth.client = coachA;
    const search = async (text: string) =>
      (await searchClubPlayers(clubId, 2026, text)).map((p) => [
        p.last_name,
        p.categories,
      ]);

    expect(await search(" ALVAREZ ")).toEqual([["Álvarez", []]]);
    expect(await search("dob")).toEqual([["Doble", ["U13", "U15"]]]);
    // La baja de la prueba lo deja sin categoría; quien volvió la tiene.
    expect(await search("prueba")).toEqual([["Prueba", []]]);
    expect(await search("vuelve")).toEqual([["Vuelve", ["U13"]]]);
    // "%" es un carácter más, no un comodín.
    expect(await search("%")).toEqual([]);
    // Sin texto, todos por apellido: "Álvarez" va con la A.
    expect((await search("")).map(([lastName]) => lastName)).toEqual([
      "Álvarez",
      "Confirma",
      "Doble",
      "Lejano",
      "Nueva",
      "Prueba",
      "Tarde",
      "Viejo",
      "Vuelve",
    ]);
  });

  test("US-405: la persona se busca dentro de su club", async () => {
    auth.client = coachA;
    const otherClub = await insertId("clubs", { name: "Otro club" });

    expect(await getClubPlayer(clubId, ids.viejo)).toMatchObject({
      last_name: "Viejo",
    });
    expect(await getClubPlayer(otherClub, ids.viejo)).toBeNull();
    expect(await getClubPlayer(clubId, "hola")).toBeNull();

    await coachA.from("clubs").delete().eq("id", otherClub);
  });

  test("AC3: otro entrenador no ve nada a través de las vistas ni del ranking", async () => {
    auth.client = coachB;

    expect(await getCategoryMonths(u13)).toEqual([]);
    expect(await getClubMonths(clubId, 2026)).toEqual([]);
    expect(await getMonthByCategory("2026-03")).toEqual({});
    expect(await getClubSeasons(clubId, 2026)).toEqual([]);
    expect(await getSeasonByCategory(clubId, 2026)).toEqual({});
    expect(await getCategorySeasons(clubId, "U13", 2026)).toEqual([]);
    expect(await getMonthRanking(u13, "2026-03")).toEqual([]);
    expect(await getPlayerTrajectory(ids.viejo)).toEqual([]);
    expect(await searchClubPlayers(clubId, 2026, "")).toEqual([]);
    expect(await getClubPlayer(clubId, ids.viejo)).toBeNull();
    const { data } = await coachB.from("player_attendance").select("player_id");
    expect(data).toEqual([]);
  });
});
