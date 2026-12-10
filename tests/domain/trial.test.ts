import { describe, expect, test } from "vitest";
import {
  MAX_TRIAL_SESSIONS,
  parseTrialSessions,
  trialStatus,
} from "@/domain/trial";

describe("trialStatus (US-305, RN-11)", () => {
  test("AC1: sin prueba (N = 0) nadie está en prueba, aunque esté marcado", () => {
    expect(trialStatus([], 0, true)).toEqual({ status: "none" });
    expect(trialStatus(["2026-03-02"], 0, true)).toEqual({ status: "none" });
  });

  test('D-30: sin la marca "Viene a probar" no está en prueba', () => {
    expect(trialStatus([], 3, false)).toEqual({ status: "none" });
    expect(trialStatus(["2026-03-02"], 3, false)).toEqual({ status: "none" });
  });

  test("AC2: en prueba mientras fue a menos de N clases (k de N)", () => {
    expect(trialStatus([], 3, true)).toEqual({
      status: "trial",
      attended: 0,
      of: 3,
      trialDates: [],
    });
    expect(trialStatus(["2026-03-09", "2026-03-02"], 3, true)).toEqual({
      status: "trial",
      attended: 2,
      of: 3,
      // Ordenadas por fecha: las primeras presencias son las de prueba.
      trialDates: ["2026-03-02", "2026-03-09"],
    });
  });

  test("AC4: justo N presencias: confirmado; sus N fechas son las de prueba", () => {
    expect(
      trialStatus(["2026-03-02", "2026-03-09", "2026-03-16"], 3, true),
    ).toEqual({
      status: "confirmed",
      trialDates: ["2026-03-02", "2026-03-09", "2026-03-16"],
    });
  });

  test("AC3: con más de N presencias, sólo las primeras N son de prueba", () => {
    expect(
      trialStatus(
        ["2026-03-23", "2026-03-02", "2026-03-16", "2026-03-09"],
        2,
        true,
      ),
    ).toEqual({
      status: "confirmed",
      trialDates: ["2026-03-02", "2026-03-09"],
    });
  });

  test("AC2: ausencias intercaladas no suman (sólo llegan las fechas a las que fue)", () => {
    // Clases del 2, 9, 16 y 23; faltó al 9 y al 16: sólo fue a 2 de 4.
    expect(trialStatus(["2026-03-02", "2026-03-23"], 3, true)).toEqual({
      status: "trial",
      attended: 2,
      of: 3,
      trialDates: ["2026-03-02", "2026-03-23"],
    });
  });

  test("presencias en dos categorías el mismo día cuentan como dos clases", () => {
    // Fue a la clase de U13 y a la de U15 del 2/3: son dos clases distintas (D-28).
    expect(trialStatus(["2026-03-02", "2026-03-02"], 3, true)).toEqual({
      status: "trial",
      attended: 2,
      of: 3,
      trialDates: ["2026-03-02", "2026-03-02"],
    });
    expect(trialStatus(["2026-03-02", "2026-03-02"], 2, true)).toEqual({
      status: "confirmed",
      trialDates: ["2026-03-02", "2026-03-02"],
    });
  });

  test("AC6: el estado se calcula: con otro N, las mismas presencias dan otro estado", () => {
    const dates = ["2026-03-02", "2026-03-09"];
    expect(trialStatus(dates, 2, true).status).toBe("confirmed");
    expect(trialStatus(dates, 5, true)).toMatchObject({
      status: "trial",
      attended: 2,
      of: 5,
    });
    expect(trialStatus(dates, 0, true).status).toBe("none");
  });

  test("no modifica la lista que recibe", () => {
    const dates = ["2026-03-09", "2026-03-02"];
    trialStatus(dates, 3, true);
    expect(dates).toEqual(["2026-03-09", "2026-03-02"]);
  });
});

describe("parseTrialSessions", () => {
  test.each([
    ["0", 0],
    ["3", 3],
    [" 20 ", 20],
  ])("%j es válido", (raw, value) => {
    expect(parseTrialSessions(raw)).toEqual({ ok: true, value });
  });

  test.each(["", "-1", "21", "2.5", "tres", "1e1"])("%j se rechaza", (raw) => {
    expect(parseTrialSessions(raw)).toEqual({
      ok: false,
      error: `Las clases de prueba tienen que ser un número entre 0 y ${MAX_TRIAL_SESSIONS}.`,
    });
  });
});
