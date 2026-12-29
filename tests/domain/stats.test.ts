import { describe, expect, test } from "vitest";
import {
  buildMonthGrid,
  heldSessions,
  historyBefore,
  presentBySession,
} from "@/domain/grid";
import { monthLabel, weekday } from "@/domain/months";
import { paginate } from "@/domain/pages";
import {
  compareMonths,
  isPerfect,
  lowestAttendance,
  percent,
  percentLabel,
  signed,
  visibleMonths,
  type RankingRow,
} from "@/domain/stats";

const row = (
  player_id: string,
  present: number,
  applicable: number,
  has_left = false,
): RankingRow => ({
  player_id,
  first_name: "",
  last_name: "",
  has_left,
  present,
  applicable,
});

const month = (
  month: string,
  active: number,
  sessions: number,
  present = 0,
  applicable = 0,
) => ({ month: `${month}-01`, active, sessions, present, applicable });

describe("porcentajes", () => {
  test("sin clases aplicables no hay porcentaje (no es 0%)", () => {
    expect(percentLabel(percent(0, 0))).toBe("–");
    expect(percentLabel(percent(0, 3))).toBe("0%");
    expect(percentLabel(percent(2, 3))).toBe("67%");
  });

  test("signed usa el signo menos tipográfico y no le pone signo al 0", () => {
    expect([3, -2, 0].map(signed)).toEqual(["+3", "−2", "0"]);
  });
});

describe("vino a todas", () => {
  test("cuenta contra las clases dadas: quien entró a mitad de mes no la tiene", () => {
    expect(isPerfect({ present: 8 }, 8)).toBe(true);
    expect(isPerfect({ present: 4 }, 8)).toBe(false);
  });

  test("con menos de 4 clases en el mes todavía no se premia a nadie", () => {
    expect(isPerfect({ present: 3 }, 3)).toBe(false);
  });
});

describe("lowestAttendance", () => {
  test("del peor al mejor, sin bajas, sin perfectos y sin quien recién llegó", () => {
    const ranking = [
      row("perfecto", 8, 8),
      row("regular", 6, 8),
      row("bajo", 3, 8),
      row("nuevo", 0, 2),
      row("baja", 1, 5, true),
    ];
    expect(lowestAttendance(ranking, 3).map((r) => r.player_id)).toEqual([
      "bajo",
      "regular",
    ]);
  });
});

describe("visibleMonths", () => {
  test("saca los meses que no llegaron y los vacíos de las puntas, no los del medio", () => {
    const months = [
      month("2026-01", 0, 0),
      month("2026-02", 10, 0),
      month("2026-03", 0, 0),
      month("2026-04", 11, 8),
      month("2026-05", 11, 8),
    ];
    expect(
      visibleMonths(months, "2026-04-20").map((m) => m.month.slice(5, 7)),
    ).toEqual(["02", "03", "04"]);
    expect(visibleMonths([month("2026-01", 0, 0)], "2026-04-20")).toEqual([]);
  });
});

describe("compareMonths (interanual)", () => {
  test("empareja por mes y deja sólo los que tienen dato en alguna temporada", () => {
    expect(
      compareMonths(
        [
          month("2026-01", 0, 0),
          month("2026-03", 5, 4, 3, 4),
          month("2026-04", 5, 4),
        ],
        [month("2025-03", 5, 4, 1, 2), month("2025-04", 5, 4, 1, 4)],
      ),
    ).toEqual([
      { month: "2026-03-01", value: 75, previous: 50 },
      { month: "2026-04-01", value: null, previous: 25 },
    ]);
  });
});

describe("grilla: historial y presentes por clase", () => {
  const grid = buildMonthGrid({
    month: "2026-11",
    sessions: [
      { id: "s-3", held_on: "2026-11-05" },
      { id: "s-1", held_on: "2026-11-03" },
      { id: "s-2", held_on: "2026-11-04" },
    ],
    memberships: [
      {
        player: { id: "p-1", first_name: "Ana", last_name: "Paz" },
        joined_on: "2026-11-04",
        left_on: null,
      },
    ],
    attendances: [{ session_id: "s-2", player_id: "p-1" }],
    firstClubJoinedOn: {},
  });

  test("historyBefore corta en la clase abierta y saltea las que están sin cargar", () => {
    expect(historyBefore(grid, "s-3")).toEqual({ "p-1": ["present"] });
    expect(historyBefore(grid, "s-1")).toEqual({ "p-1": [] });
  });

  test("presentBySession", () => {
    expect(presentBySession(grid)).toEqual({ "s-1": 0, "s-2": 1, "s-3": 0 });
  });

  test("D-45: cuentan las que tienen algún presente; las futuras, nunca", () => {
    const ids = (today: string) => heldSessions(grid, today).map((s) => s.id);
    expect(ids("2026-11-03")).toEqual([]); // s-2 tiene presentes, pero es futura
    expect(ids("2026-11-04")).toEqual(["s-2"]); // s-1 ya pasó, sin cargar
    expect(ids("2026-11-06")).toEqual(["s-2"]);
  });
});

describe("paginate", () => {
  test("reparte en hojas y siempre deja al menos una", () => {
    expect(paginate([1, 2, 3, 4, 5], 2, 3)).toEqual([
      [1, 2],
      [3, 4, 5],
    ]);
    expect(paginate([1, 2], 2)).toEqual([[1, 2]]);
    expect(paginate([], 2)).toEqual([[]]);
  });
});

describe("nombres de fechas", () => {
  test("no se corren un día ni un mes por la zona horaria", () => {
    expect(monthLabel("2026-11")).toBe("noviembre 2026");
    expect(weekday("2026-11-26")).toBe("jueves");
    expect(weekday("2026-11-26", "short")).toBe("jue");
  });
});
