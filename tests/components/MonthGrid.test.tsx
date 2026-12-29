// @vitest-environment happy-dom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MonthGrid } from "@/components/MonthGrid";
import { buildMonthGrid } from "@/domain/grid";
import type { RankingRow } from "@/domain/stats";

afterEach(cleanup);

const grid = buildMonthGrid({
  month: "2026-03",
  sessions: [
    { id: "s-14", held_on: "2026-03-14" },
    { id: "s-21", held_on: "2026-03-21" },
  ],
  memberships: [
    {
      player: { id: "p-1", first_name: "Ana", last_name: "Álvarez" },
      joined_on: "2026-03-01",
      left_on: null,
    },
    {
      player: { id: "p-2", first_name: "Bruno", last_name: "Benítez" },
      joined_on: "2025-01-10",
      left_on: "2026-03-14",
    },
    // Va el 21: sin ningún presente, esa clase estaría sin cargar (D-45).
    {
      player: { id: "p-3", first_name: "Carla", last_name: "Cruz" },
      joined_on: "2025-01-10",
      left_on: null,
    },
  ],
  attendances: [
    { session_id: "s-14", player_id: "p-1" },
    { session_id: "s-14", player_id: "p-2" },
    { session_id: "s-21", player_id: "p-3" },
  ],
  firstClubJoinedOn: {
    "p-1": "2026-03-01",
    "p-2": "2025-01-10",
    "p-3": "2025-01-10",
  },
});

const stat = (
  player_id: string,
  present: number,
  applicable: number,
): RankingRow => ({
  player_id,
  first_name: "",
  last_name: "",
  has_left: false,
  present,
  applicable,
});

function renderGrid(today = "2026-03-31") {
  return render(
    <MonthGrid
      grid={grid}
      ranking={[stat("p-1", 1, 2), stat("p-2", 1, 1)]}
      today={today}
      clubId="c-1"
      categoryId="cat-1"
    />,
  );
}

describe("MonthGrid", () => {
  test("AC3: el encabezado de cada clase enlaza a su toma de asistencia", () => {
    renderGrid();

    const link = screen.getByRole("link", {
      name: "Tomar asistencia del 14/03/2026",
    });
    expect(link.getAttribute("href")).toBe(
      "/clubes/c-1/categorias/cat-1/clases/s-14",
    );
    expect(link.textContent).toBe("sáb14");
    expect(
      screen
        .getByRole("link", { name: "Tomar asistencia del 21/03/2026" })
        .getAttribute("href"),
    ).toBe("/clubes/c-1/categorias/cat-1/clases/s-21");
  });

  test("US-405: el nombre del jugador enlaza a su trayectoria", () => {
    renderGrid();

    expect(
      screen.getByRole("link", { name: "Álvarez, Ana" }).getAttribute("href"),
    ).toBe("/clubes/c-1/jugadores/p-1");
  });

  test("AC1 + AC2: marcas de presente, ausente, no aplica, presentes y badges", () => {
    renderGrid();

    const ana = screen.getByRole("row", { name: /Álvarez, Ana/ });
    const anaCells = within(ana).getAllByRole("cell");
    // Celdas: clase 14, clase 21, asistencia.
    expect(anaCells.map((cell) => cell.textContent)).toEqual([
      "presente",
      "ausente",
      "50%1 de 2",
    ]);
    expect(within(ana).getByText("Nuevo")).toBeTruthy();
    expect(within(ana).queryByText("Baja")).toBeNull();

    const bruno = screen.getByRole("row", { name: /Benítez, Bruno/ });
    const brunoCells = within(bruno).getAllByRole("cell");
    // El 21 ya estaba de baja: celda vacía.
    expect(brunoCells.map((cell) => cell.textContent)).toEqual([
      "presente",
      "",
      "100%1 de 1",
    ]);
    expect(within(bruno).getByText("Baja")).toBeTruthy();
    expect(within(bruno).queryByText("Nuevo")).toBeNull();
  });

  test("D-45: una clase pasada sin presentes, en el medio, dice sin cargar y no marca faltas", () => {
    render(
      <MonthGrid
        grid={buildMonthGrid({
          month: "2026-03",
          sessions: [
            { id: "s-1", held_on: "2026-03-02" },
            { id: "s-2", held_on: "2026-03-04" },
            { id: "s-3", held_on: "2026-03-06" },
          ],
          memberships: [
            {
              player: { id: "p-1", first_name: "Ana", last_name: "Álvarez" },
              joined_on: "2026-03-01",
              left_on: null,
            },
          ],
          attendances: [
            { session_id: "s-1", player_id: "p-1" },
            { session_id: "s-3", player_id: "p-1" },
          ],
          firstClubJoinedOn: {},
        })}
        ranking={[stat("p-1", 2, 2)]}
        today="2026-03-31"
        clubId="c-1"
        categoryId="cat-1"
      />,
    );

    const cells = (name: RegExp) =>
      within(screen.getByRole("row", { name }))
        .getAllByRole("cell")
        .slice(0, 3)
        .map((cell) => cell.textContent);
    expect(cells(/Álvarez, Ana/)).toEqual(["presente", "", "presente"]);
    expect(cells(/^Presentes/)).toEqual(["1", "sin cargar", "1"]);
  });

  test("US-305 AC3: una presencia de prueba se distingue y cuenta como presente", () => {
    render(
      <MonthGrid
        grid={buildMonthGrid({
          month: "2026-03",
          sessions: [
            { id: "s-14", held_on: "2026-03-14" },
            { id: "s-21", held_on: "2026-03-21" },
          ],
          memberships: [
            {
              player: { id: "p-1", first_name: "Ana", last_name: "Álvarez" },
              joined_on: "2026-03-01",
              left_on: null,
            },
          ],
          attendances: [
            { session_id: "s-14", player_id: "p-1" },
            { session_id: "s-21", player_id: "p-1" },
          ],
          firstClubJoinedOn: { "p-1": "2026-03-01" },
          trialSessionIds: { "p-1": ["s-14"] },
        })}
        ranking={[stat("p-1", 2, 2)]}
        today="2026-03-31"
        clubId="c-1"
        categoryId="cat-1"
      />,
    );

    const ana = screen.getByRole("row", { name: /Álvarez, Ana/ });
    expect(
      within(ana)
        .getAllByRole("cell")
        .map((c) => c.textContent),
    ).toEqual(["presente (clase de prueba)", "presente", "100%2 de 2"]);
  });

  test("D-45: en una clase que todavía no fue no hay ausentes ni total", () => {
    renderGrid("2026-03-14");

    const ana = screen.getByRole("row", { name: /Álvarez, Ana/ });
    expect(within(ana).getAllByRole("cell")[1].textContent).toBe("");
    const totals = screen.getByRole("row", { name: /^Presentes/ });
    expect(
      within(totals)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["2", "", ""]);
  });
});
