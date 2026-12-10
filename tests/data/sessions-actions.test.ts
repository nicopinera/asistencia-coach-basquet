import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  createSession,
  deleteSession,
  updateSessionDate,
  updateSessionPlan,
} from "@/data/sessions-actions";
import { sessionErrorMessage } from "@/domain/club-errors";

// Mismo doble que players-actions.test.ts: getCategory se reemplaza y cada consulta de
// supabase-js resuelve con el siguiente resultado de `results` (o "sin error" si no quedan).
const mocks = vi.hoisted(() => {
  const calls: [string, unknown[]][] = [];
  const state = {
    results: [] as { data?: unknown; error: unknown }[],
  };
  const query: Record<string, unknown> = {
    then: (resolve: (value: unknown) => void) =>
      resolve(state.results.shift() ?? { data: null, error: null }),
  };
  for (const method of ["insert", "update", "delete", "eq", "select"]) {
    query[method] = (...args: unknown[]) => {
      calls.push([method, args]);
      return query;
    };
  }
  return {
    calls,
    state,
    from: vi.fn((...args: unknown[]) => {
      calls.push(["from", args]);
      return query;
    }),
    getCategory: vi.fn(),
    revalidatePath: vi.fn(),
    redirect: vi.fn(),
  };
});

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: mocks.from }),
}));
vi.mock("@/data/categories", () => ({ getCategory: mocks.getCategory }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

const category = {
  id: "cat-1",
  club_id: "club-1",
  name: "U13",
  season_year: 2026,
};

function form(heldOn: string): FormData {
  const formData = new FormData();
  formData.append("held_on", heldOn);
  return formData;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.calls.length = 0;
  mocks.state.results = [];
  mocks.getCategory.mockResolvedValue(category);
});

describe("createSession", () => {
  test("AC1: inserta la clase y lleva al mes de la fecha elegida", async () => {
    await createSession("cat-1", {}, form("2026-05-10"));

    expect(mocks.calls).toEqual([
      ["from", ["sessions"]],
      ["insert", [{ category_id: "cat-1", held_on: "2026-05-10" }]],
    ]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/clubes", "layout");
    expect(mocks.redirect).toHaveBeenCalledWith(
      "/clubes/club-1/categorias/cat-1/clases?mes=2026-05",
    );
  });

  test("AC2: una fecha repetida devuelve el mensaje y no redirige", async () => {
    mocks.state.results = [{ error: { code: "23505" } }];

    const state = await createSession("cat-1", {}, form("2026-05-10"));

    expect(state).toEqual({ error: "Ya hay una clase ese día." });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  test("con una categoría inexistente o ajena, error genérico sin tocar la base", async () => {
    mocks.getCategory.mockResolvedValue(null);

    const state = await createSession("cat-1", {}, form("2026-05-10"));

    expect(state).toEqual({ error: sessionErrorMessage(undefined) });
    expect(mocks.from).not.toHaveBeenCalled();
  });
});

describe("updateSessionDate", () => {
  test("AC3: cambia la fecha de la clase de esa categoría y lleva a su mes", async () => {
    mocks.state.results = [{ data: [{ id: "s-1" }], error: null }];

    await updateSessionDate("cat-1", "s-1", {}, form("2026-06-02"));

    expect(mocks.calls).toEqual([
      ["from", ["sessions"]],
      ["update", [{ held_on: "2026-06-02" }]],
      ["eq", ["id", "s-1"]],
      ["eq", ["category_id", "cat-1"]],
      ["select", ["id"]],
    ]);
    expect(mocks.redirect).toHaveBeenCalledWith(
      "/clubes/club-1/categorias/cat-1/clases?mes=2026-06",
    );
  });

  test("AC5: fuera de temporada devuelve el mensaje", async () => {
    mocks.state.results = [{ data: null, error: { code: "23514" } }];

    const state = await updateSessionDate(
      "cat-1",
      "s-1",
      {},
      form("2027-01-01"),
    );

    expect(state).toEqual({ error: sessionErrorMessage("23514") });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  test("US-304 AC3: si algún presente no estaba en la fecha nueva (AT002), lo avisa", async () => {
    mocks.state.results = [{ data: null, error: { code: "AT002" } }];

    const state = await updateSessionDate(
      "cat-1",
      "s-1",
      {},
      form("2026-03-01"),
    );

    expect(state).toEqual({ error: "Hay asistencias fuera de esas fechas" });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  test("si no actualizó ninguna fila (ajena o de otra categoría), error genérico", async () => {
    mocks.state.results = [{ data: [], error: null }];

    const state = await updateSessionDate(
      "cat-1",
      "s-1",
      {},
      form("2026-06-02"),
    );

    expect(state).toEqual({ error: sessionErrorMessage(undefined) });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

function planForm(plan: string): FormData {
  const formData = new FormData();
  formData.append("plan", plan);
  return formData;
}

// US-306
describe("updateSessionPlan", () => {
  test("AC1: guarda el plan de la clase de esa categoría y no redirige", async () => {
    mocks.state.results = [{ data: [{ id: "s-1" }], error: null }];

    const state = await updateSessionPlan(
      "cat-1",
      "s-1",
      {},
      planForm("1. Pases\r\n2. Tiro"),
    );

    expect(state).toEqual({ saved: true });
    expect(mocks.calls).toEqual([
      ["from", ["sessions"]],
      ["update", [{ plan: "1. Pases\n2. Tiro" }]],
      ["eq", ["id", "s-1"]],
      ["eq", ["category_id", "cat-1"]],
      ["select", ["id"]],
    ]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/clubes", "layout");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  test("AC1: un plan vacío o sólo espacios se guarda como null (borrar)", async () => {
    mocks.state.results = [{ data: [{ id: "s-1" }], error: null }];

    const state = await updateSessionPlan(
      "cat-1",
      "s-1",
      {},
      planForm("  \n "),
    );

    expect(state).toEqual({ saved: true });
    expect(mocks.calls).toContainEqual(["update", [{ plan: null }]]);
  });

  test("AC3: más de 2000 caracteres se rechaza sin tocar la base", async () => {
    const state = await updateSessionPlan(
      "cat-1",
      "s-1",
      {},
      planForm("x".repeat(2001)),
    );

    expect(state).toEqual({
      error: "El plan puede tener hasta 2000 caracteres.",
    });
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  test("AC3: si la base rechaza el largo (check), mismo mensaje", async () => {
    mocks.state.results = [{ data: null, error: { code: "23514" } }];

    const state = await updateSessionPlan("cat-1", "s-1", {}, planForm("ok"));

    expect(state).toEqual({
      error: "El plan puede tener hasta 2000 caracteres.",
    });
  });

  test("si no actualizó ninguna fila (ajena o de otra categoría), error genérico", async () => {
    mocks.state.results = [{ data: [], error: null }];

    const state = await updateSessionPlan("cat-1", "s-1", {}, planForm("ok"));

    expect(state).toEqual({ error: sessionErrorMessage(undefined) });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  test("con una categoría inexistente o ajena, error genérico sin tocar la base", async () => {
    mocks.getCategory.mockResolvedValue(null);

    const state = await updateSessionPlan("cat-1", "s-1", {}, planForm("ok"));

    expect(state).toEqual({ error: sessionErrorMessage(undefined) });
    expect(mocks.from).not.toHaveBeenCalled();
  });
});

describe("deleteSession", () => {
  test("AC3: borra la clase de esa categoría y vuelve al mes que tenía", async () => {
    mocks.state.results = [{ data: [{ held_on: "2026-03-14" }], error: null }];

    await deleteSession("cat-1", "s-1");

    expect(mocks.calls).toEqual([
      ["from", ["sessions"]],
      ["delete", []],
      ["eq", ["id", "s-1"]],
      ["eq", ["category_id", "cat-1"]],
      ["select", ["held_on"]],
    ]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/clubes", "layout");
    expect(mocks.redirect).toHaveBeenCalledWith(
      "/clubes/club-1/categorias/cat-1/clases?mes=2026-03",
    );
  });

  test("si no borró ninguna fila (ajena o de otra categoría), error genérico", async () => {
    mocks.state.results = [{ data: [], error: null }];

    const state = await deleteSession("cat-1", "s-1");

    expect(state).toEqual({ error: sessionErrorMessage(undefined) });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
