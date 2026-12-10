import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { localSupabase, signedInCoach } from "./helpers";

// Test de integración: usa la API real de Supabase LOCAL (requiere `npx supabase start`).
// US-304: los triggers de 0009_attendance_integrity protegen la asistencia ya cargada (RN-03,
// RN-05) sin bloquear el borrado en cascada de un club o una categoría (RN-07).
// supabase-js sólo expone el SQLSTATE (error.code): AT001 = tiene asistencias, AT002 = quedan
// asistencias fuera de las fechas. La app los traduce (src/domain/club-errors.ts).

const HAS_ATTENDANCES = "AT001";
const OUTSIDE_DATES = "AT002";

describe("US-304: proteger la asistencia", () => {
  let admin: SupabaseClient;
  let coach: SupabaseClient;
  let userId: string;
  let url: string;
  let publishableKey: string;

  // Un club con una categoría U13 2026; devuelve los ids.
  async function createClubWithCategory(client: SupabaseClient, name: string) {
    const club = await client
      .from("clubs")
      .insert({ name })
      .select("id")
      .single();
    if (club.error) throw club.error;
    const category = await client
      .from("categories")
      .insert({ club_id: club.data.id, name: "U13", season_year: 2026 })
      .select("id")
      .single();
    if (category.error) throw category.error;
    return { clubId: club.data.id as string, categoryId: category.data.id };
  }

  async function createSession(
    client: SupabaseClient,
    categoryId: string,
    heldOn: string,
  ) {
    const { data, error } = await client
      .from("sessions")
      .insert({ category_id: categoryId, held_on: heldOn })
      .select("id")
      .single();
    if (error) throw error;
    return data.id as string;
  }

  // Persona + pertenencia (create_player); devuelve el id de la persona y de la pertenencia.
  async function createPlayer(
    client: SupabaseClient,
    categoryId: string,
    joinedOn: string,
  ) {
    const { data: playerId, error } = await client.rpc("create_player", {
      p_category_id: categoryId,
      p_first_name: "Jugador",
      p_last_name: joinedOn,
      p_birth_year: null,
      p_joined_on: joinedOn,
    });
    if (error) throw error;
    const membership = await client
      .from("category_players")
      .select("id")
      .eq("player_id", playerId)
      .single();
    if (membership.error) throw membership.error;
    return {
      playerId: playerId as string,
      membershipId: membership.data.id as string,
    };
  }

  async function markPresent(
    client: SupabaseClient,
    sessionId: string,
    playerIds: string[],
  ) {
    const { error } = await client.rpc("set_session_attendance", {
      p_session_id: sessionId,
      p_player_ids: playerIds,
    });
    if (error) throw error;
  }

  // Lecturas con la secret key (sin RLS): lo que de verdad quedó en la base.
  async function count(
    table: string,
    column: string,
    value: string,
  ): Promise<number> {
    const { count: total, error } = await admin
      .from(table)
      .select("*", { count: "exact", head: true })
      .eq(column, value);
    if (error) throw error;
    return total ?? 0;
  }

  async function membershipDates(membershipId: string) {
    const { data, error } = await admin
      .from("category_players")
      .select("joined_on, left_on")
      .eq("id", membershipId)
      .single();
    if (error) throw error;
    return data;
  }

  async function sessionDate(sessionId: string) {
    const { data, error } = await admin
      .from("sessions")
      .select("held_on")
      .eq("id", sessionId)
      .single();
    if (error) throw error;
    return data.held_on as string;
  }

  let categoryId: string;

  beforeAll(async () => {
    const local = localSupabase();
    admin = local.admin;
    url = local.url;
    publishableKey = local.publishableKey;
    const a = await signedInCoach(admin, url, publishableKey);
    userId = a.id;
    coach = a.client;
    ({ categoryId } = await createClubWithCategory(coach, "Club"));
  }, 30_000);

  afterAll(async () => {
    await admin.auth.admin.deleteUser(userId);
  });

  describe("AC1: borrar un jugador", () => {
    test("con asistencias se rechaza (AT001) y no se borra nada", async () => {
      const sessionId = await createSession(coach, categoryId, "2026-04-04");
      const { playerId, membershipId } = await createPlayer(
        coach,
        categoryId,
        "2026-04-01",
      );
      await markPresent(coach, sessionId, [playerId]);

      // Camino de la app (deletePlayer): la pertenencia y, si era la única, la persona.
      const viaRpc = await coach.rpc("delete_category_player", {
        p_category_player_id: membershipId,
      });
      expect(viaRpc.error?.code).toBe(HAS_ATTENDANCES);

      // Borrar la persona directo también se rechaza (RN-05).
      const direct = await coach.from("players").delete().eq("id", playerId);
      expect(direct.error?.code).toBe(HAS_ATTENDANCES);

      expect(await count("players", "id", playerId)).toBe(1);
      expect(await count("category_players", "id", membershipId)).toBe(1);
      expect(await count("attendances", "player_id", playerId)).toBe(1);
    });

    test("sin asistencias se borra (pertenencia y persona)", async () => {
      const { playerId, membershipId } = await createPlayer(
        coach,
        categoryId,
        "2026-04-01",
      );

      const { data, error } = await coach.rpc("delete_category_player", {
        p_category_player_id: membershipId,
      });

      expect(error).toBeNull();
      expect(data).toMatchObject({ category_id: categoryId });
      expect(await count("category_players", "id", membershipId)).toBe(0);
      expect(await count("players", "id", playerId)).toBe(0);
    });
  });

  describe("AC2: dar de baja", () => {
    test("con fecha anterior a su última asistencia se rechaza (AT002) y no cambia", async () => {
      const sessionId = await createSession(coach, categoryId, "2026-05-14");
      const { playerId, membershipId } = await createPlayer(
        coach,
        categoryId,
        "2026-05-01",
      );
      await markPresent(coach, sessionId, [playerId]);

      // Lo mismo que hace markLeft.
      const { error } = await coach
        .from("category_players")
        .update({ left_on: "2026-05-10" })
        .eq("id", membershipId);

      expect(error?.code).toBe(OUTSIDE_DATES);
      expect(await membershipDates(membershipId)).toEqual({
        joined_on: "2026-05-01",
        left_on: null,
      });
    });

    test("el mismo día de su última asistencia se acepta (extremos incluidos)", async () => {
      const sessionId = await createSession(coach, categoryId, "2026-05-21");
      const { playerId, membershipId } = await createPlayer(
        coach,
        categoryId,
        "2026-05-15",
      );
      await markPresent(coach, sessionId, [playerId]);

      const { error } = await coach
        .from("category_players")
        .update({ left_on: "2026-05-21" })
        .eq("id", membershipId);

      expect(error).toBeNull();
      expect((await membershipDates(membershipId)).left_on).toBe("2026-05-21");
    });

    test("cambiar el alta a después de una asistencia (updatePlayer) se rechaza (AT002)", async () => {
      const sessionId = await createSession(coach, categoryId, "2026-06-06");
      const { playerId, membershipId } = await createPlayer(
        coach,
        categoryId,
        "2026-06-01",
      );
      await markPresent(coach, sessionId, [playerId]);

      const { error } = await coach
        .from("category_players")
        .update({ joined_on: "2026-06-10" })
        .eq("id", membershipId);

      expect(error?.code).toBe(OUTSIDE_DATES);
      expect((await membershipDates(membershipId)).joined_on).toBe(
        "2026-06-01",
      );
    });
  });

  describe("AC3: mover una clase", () => {
    test("a una fecha en la que algún presente no estaba activo se rechaza (AT002)", async () => {
      const sessionId = await createSession(coach, categoryId, "2026-07-14");
      const early = await createPlayer(coach, categoryId, "2026-07-01");
      const late = await createPlayer(coach, categoryId, "2026-07-10");
      await markPresent(coach, sessionId, [early.playerId, late.playerId]);

      // Lo mismo que hace updateSessionDate. El 5/7 "late" todavía no estaba.
      const { error } = await coach
        .from("sessions")
        .update({ held_on: "2026-07-05" })
        .eq("id", sessionId);

      expect(error?.code).toBe(OUTSIDE_DATES);
      expect(await sessionDate(sessionId)).toBe("2026-07-14");
      expect(await count("attendances", "session_id", sessionId)).toBe(2);
    });

    test("a una fecha en la que todos los presentes estaban activos se acepta", async () => {
      const sessionId = await createSession(coach, categoryId, "2026-08-14");
      const { playerId } = await createPlayer(coach, categoryId, "2026-08-01");
      await markPresent(coach, sessionId, [playerId]);

      const { error } = await coach
        .from("sessions")
        .update({ held_on: "2026-08-12" })
        .eq("id", sessionId);

      expect(error).toBeNull();
      expect(await sessionDate(sessionId)).toBe("2026-08-12");
    });
  });

  // RN-07: las protecciones no frenan el borrado en cascada (D-16).
  describe("RN-07: borrar un club, una categoría o el usuario borra todo, con asistencias", () => {
    // Club con una clase y un presente; devuelve los ids para verificar que no quedó nada.
    async function seed(client: SupabaseClient, name: string) {
      const { clubId, categoryId: catId } = await createClubWithCategory(
        client,
        name,
      );
      const sessionId = await createSession(client, catId, "2026-09-05");
      const { playerId, membershipId } = await createPlayer(
        client,
        catId,
        "2026-09-01",
      );
      await markPresent(client, sessionId, [playerId]);
      return { clubId, categoryId: catId, sessionId, playerId, membershipId };
    }

    async function expectNothingLeft(ids: {
      categoryId: string;
      sessionId: string;
      membershipId: string;
    }) {
      expect(await count("categories", "id", ids.categoryId)).toBe(0);
      expect(await count("sessions", "id", ids.sessionId)).toBe(0);
      expect(await count("category_players", "id", ids.membershipId)).toBe(0);
      expect(await count("attendances", "session_id", ids.sessionId)).toBe(0);
    }

    test("borrar la categoría", async () => {
      const ids = await seed(coach, "Club categoría");

      const { error } = await coach
        .from("categories")
        .delete()
        .eq("id", ids.categoryId);

      expect(error).toBeNull();
      await expectNothingLeft(ids);
      // La persona sigue en el club (sólo se borró la categoría).
      expect(await count("players", "id", ids.playerId)).toBe(1);
    });

    test("borrar el club", async () => {
      const ids = await seed(coach, "Club club");

      const { error } = await coach.from("clubs").delete().eq("id", ids.clubId);

      expect(error).toBeNull();
      await expectNothingLeft(ids);
      expect(await count("players", "id", ids.playerId)).toBe(0);
    });

    test("borrar el usuario", async () => {
      const other = await signedInCoach(admin, url, publishableKey);
      const ids = await seed(other.client, "Club usuario");

      const { error } = await admin.auth.admin.deleteUser(other.id);

      expect(error).toBeNull();
      expect(await count("clubs", "id", ids.clubId)).toBe(0);
      await expectNothingLeft(ids);
      expect(await count("players", "id", ids.playerId)).toBe(0);
    }, 30_000);
  });
});
