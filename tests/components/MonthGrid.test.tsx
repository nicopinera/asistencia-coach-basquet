// @vitest-environment happy-dom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MonthGrid } from "@/components/MonthGrid";
import { buildMonthGrid } from "@/domain/grid";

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
  ],
  attendances: [
    { session_id: "s-14", player_id: "p-1" },
    { session_id: "s-14", player_id: "p-2" },
  ],
  firstClubJoinedOn: { "p-1": "2026-03-01", "p-2": "2025-01-10" },
});

function renderGrid() {
  return render(<MonthGrid grid={grid} clubId="c-1" categoryId="cat-1" />);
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
    expect(link.textContent).toBe("14");
    expect(
      screen
        .getByRole("link", { name: "Tomar asistencia del 21/03/2026" })
        .getAttribute("href"),
    ).toBe("/clubes/c-1/categorias/cat-1/clases/s-21");
  });

  test("AC1 + AC2: marcas de presente, ausente, no aplica, presentes y badges", () => {
    renderGrid();

    const ana = screen.getByRole("row", { name: /Álvarez, Ana/ });
    const anaCells = within(ana).getAllByRole("cell");
    // Celdas: clase 14, clase 21, presentes.
    expect(anaCells.map((cell) => cell.textContent)).toEqual([
      "✓presente",
      "–ausente",
      "1",
    ]);
    expect(within(ana).getByText("Nuevo")).toBeTruthy();
    expect(within(ana).queryByText("Baja")).toBeNull();

    const bruno = screen.getByRole("row", { name: /Benítez, Bruno/ });
    const brunoCells = within(bruno).getAllByRole("cell");
    // El 21 ya estaba de baja: celda vacía.
    expect(brunoCells.map((cell) => cell.textContent)).toEqual([
      "✓presente",
      "",
      "1",
    ]);
    expect(within(bruno).getByText("Baja")).toBeTruthy();
    expect(within(bruno).queryByText("Nuevo")).toBeNull();
  });

  test("US-305 AC3: una presencia de prueba se ve como P y cuenta como presente", () => {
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
        clubId="c-1"
        categoryId="cat-1"
      />,
    );

    const ana = screen.getByRole("row", { name: /Álvarez, Ana/ });
    expect(
      within(ana)
        .getAllByRole("cell")
        .map((c) => c.textContent),
    ).toEqual(["Ppresente (clase de prueba)", "✓presente", "2"]);
  });
});
