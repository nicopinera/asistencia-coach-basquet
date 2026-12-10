import { describe, expect, test } from "vitest";
import {
  buildMonthGrid,
  type GridMembership,
  type MonthGridInput,
} from "@/domain/grid";

const MONTH = "2026-03";

const sessions = [
  { id: "s-02", held_on: "2026-03-02" },
  { id: "s-09", held_on: "2026-03-09" },
  { id: "s-16", held_on: "2026-03-16" },
  { id: "s-23", held_on: "2026-03-23" },
];

function membership(
  id: string,
  lastName: string,
  joinedOn: string,
  leftOn: string | null = null,
  firstName = "Nombre",
): GridMembership {
  return {
    player: { id, first_name: firstName, last_name: lastName },
    joined_on: joinedOn,
    left_on: leftOn,
  };
}

function grid(overrides: Partial<MonthGridInput>) {
  return buildMonthGrid({
    month: MONTH,
    sessions,
    memberships: [],
    attendances: [],
    firstClubJoinedOn: {},
    ...overrides,
  });
}

const statuses = (row: { cells: { status: string }[] }) =>
  row.cells.map((cell) => cell.status);

describe("buildMonthGrid", () => {
  test("AC1: presente si hay asistencia guardada, ausente si no", () => {
    const result = grid({
      memberships: [membership("p-1", "Álvarez", "2026-01-10")],
      attendances: [
        { session_id: "s-02", player_id: "p-1" },
        { session_id: "s-16", player_id: "p-1" },
      ],
      firstClubJoinedOn: { "p-1": "2025-03-01" },
    });

    expect(result.sessions.map((s) => s.id)).toEqual([
      "s-02",
      "s-09",
      "s-16",
      "s-23",
    ]);
    expect(result.rows).toHaveLength(1);
    const [row] = result.rows;
    expect(row.player.id).toBe("p-1");
    expect(row.cells.map((cell) => cell.sessionId)).toEqual([
      "s-02",
      "s-09",
      "s-16",
      "s-23",
    ]);
    expect(statuses(row)).toEqual(["present", "absent", "present", "absent"]);
    expect(row.presentCount).toBe(2);
    expect(row.isNew).toBe(false);
    expect(row.hasLeft).toBe(false);
  });

  test("las clases antes del alta no aplican (celda vacía)", () => {
    const result = grid({
      memberships: [membership("p-1", "Álvarez", "2026-03-09")],
      attendances: [{ session_id: "s-09", player_id: "p-1" }],
      firstClubJoinedOn: { "p-1": "2026-03-09" },
    });

    expect(statuses(result.rows[0])).toEqual([
      "na",
      "present",
      "absent",
      "absent",
    ]);
    expect(result.rows[0].presentCount).toBe(1);
  });

  test("AC2: dado de baja a mitad de mes: después de la baja no aplica y tiene marca de baja", () => {
    const result = grid({
      // La baja incluye su día: la clase del 16 todavía aplica.
      memberships: [membership("p-1", "Álvarez", "2026-01-10", "2026-03-16")],
      attendances: [{ session_id: "s-16", player_id: "p-1" }],
      firstClubJoinedOn: { "p-1": "2026-01-10" },
    });

    const [row] = result.rows;
    expect(statuses(row)).toEqual(["absent", "absent", "present", "na"]);
    expect(row.hasLeft).toBe(true);
    expect(row.presentCount).toBe(1);
  });

  test("baja en otro mes no marca baja en este", () => {
    const result = grid({
      memberships: [membership("p-1", "Álvarez", "2026-01-10", "2026-04-02")],
      firstClubJoinedOn: { "p-1": "2026-01-10" },
    });

    expect(result.rows[0].hasLeft).toBe(false);
    expect(statuses(result.rows[0])).toEqual([
      "absent",
      "absent",
      "absent",
      "absent",
    ]);
  });

  test("dejó y volvió en el mes: el hueco no aplica y es una sola fila", () => {
    const result = grid({
      memberships: [
        membership("p-1", "Álvarez", "2026-01-10", "2026-03-05"),
        membership("p-1", "Álvarez", "2026-03-20"),
      ],
      attendances: [
        { session_id: "s-02", player_id: "p-1" },
        { session_id: "s-23", player_id: "p-1" },
      ],
      firstClubJoinedOn: { "p-1": "2026-01-10" },
    });

    expect(result.rows).toHaveLength(1);
    const [row] = result.rows;
    expect(statuses(row)).toEqual(["present", "na", "na", "present"]);
    expect(row.presentCount).toBe(2);
    expect(row.hasLeft).toBe(true);
    expect(row.isNew).toBe(false);
  });

  test("AC2 / RN-09: nuevo sólo si su primera pertenencia en el club empieza en el mes", () => {
    const result = grid({
      memberships: [
        membership("p-new", "Nuevo", "2026-03-09"),
        // Pasó de otra categoría o temporada este mes: no es nuevo.
        membership("p-moved", "Movido", "2026-03-09"),
        membership("p-old", "Viejo", "2026-01-10"),
      ],
      firstClubJoinedOn: {
        "p-new": "2026-03-09",
        "p-moved": "2025-02-01",
        "p-old": "2026-01-10",
      },
    });

    const isNew = Object.fromEntries(
      result.rows.map((row) => [row.player.id, row.isNew]),
    );
    expect(isNew).toEqual({ "p-new": true, "p-moved": false, "p-old": false });
  });

  test("ordena por apellido y nombre, con acentos como en castellano", () => {
    const result = grid({
      memberships: [
        membership("p-z", "Zárate", "2026-01-10"),
        membership("p-b2", "Benítez", "2026-01-10", null, "Tomás"),
        membership("p-a", "Álvarez", "2026-01-10"),
        membership("p-b1", "Benítez", "2026-01-10", null, "Ana"),
        membership("p-c", "Castro", "2026-01-10"),
      ],
    });

    expect(result.rows.map((row) => row.player.id)).toEqual([
      "p-a",
      "p-b1",
      "p-b2",
      "p-c",
      "p-z",
    ]);
  });

  test("ignora pertenencias que no se superponen con el mes", () => {
    const result = grid({
      memberships: [
        membership("p-gone", "Ido", "2026-01-10", "2026-02-20"),
        membership("p-later", "Tarde", "2026-04-01"),
        membership("p-1", "Álvarez", "2026-01-10"),
      ],
    });

    expect(result.rows.map((row) => row.player.id)).toEqual(["p-1"]);
  });

  test("ordena las clases por fecha", () => {
    const result = grid({
      sessions: [sessions[2], sessions[0], sessions[1]],
      memberships: [membership("p-1", "Álvarez", "2026-01-10")],
    });

    expect(result.sessions.map((s) => s.held_on)).toEqual([
      "2026-03-02",
      "2026-03-09",
      "2026-03-16",
    ]);
    expect(result.rows[0].cells.map((cell) => cell.sessionId)).toEqual([
      "s-02",
      "s-09",
      "s-16",
    ]);
  });

  test("US-305 AC3: las presencias de prueba se marcan (P) y siguen contando como presentes", () => {
    const result = grid({
      memberships: [
        membership("p-1", "Álvarez", "2026-03-01"),
        membership("p-2", "Benítez", "2026-01-10"),
      ],
      attendances: [
        { session_id: "s-02", player_id: "p-1" },
        { session_id: "s-16", player_id: "p-1" },
        { session_id: "s-23", player_id: "p-1" },
        { session_id: "s-02", player_id: "p-2" },
      ],
      // p-1 vino a probar con N = 2: sus primeras dos presencias (2 y 16) son de prueba.
      trialSessionIds: { "p-1": ["s-02", "s-16"] },
    });

    const [alvarez, benitez] = result.rows;
    expect(alvarez.cells.map(({ status, trial }) => [status, trial])).toEqual([
      ["present", true],
      ["absent", false],
      ["present", true],
      ["present", false],
    ]);
    expect(alvarez.presentCount).toBe(3);
    expect(benitez.cells.every((cell) => !cell.trial)).toBe(true);
  });

  test("US-305: una sesión de prueba fuera de la categoría (otra categoría) no marca nada acá", () => {
    const result = grid({
      memberships: [membership("p-1", "Álvarez", "2026-03-01")],
      attendances: [{ session_id: "s-09", player_id: "p-1" }],
      // La primera presencia de prueba fue en otra categoría, el mismo 9/3.
      trialSessionIds: { "p-1": ["s-otra-categoria"] },
    });

    expect(result.rows[0].cells.map((cell) => cell.trial)).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  test("mes sin clases: los jugadores aparecen sin celdas y con 0 presentes", () => {
    const result = grid({
      sessions: [],
      memberships: [membership("p-1", "Álvarez", "2026-03-09")],
      firstClubJoinedOn: { "p-1": "2026-03-09" },
    });

    expect(result.sessions).toEqual([]);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].cells).toEqual([]);
    expect(result.rows[0].presentCount).toBe(0);
    expect(result.rows[0].isNew).toBe(true);
  });
});
