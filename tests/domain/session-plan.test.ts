import { describe, expect, test } from "vitest";
import { MAX_PLAN_LENGTH, normalizePlan } from "@/domain/session-plan";

describe("normalizePlan", () => {
  test.each([
    // [entrada, plan esperado]
    ["", null],
    ["   ", null],
    ["\n\t  \r\n", null],
    ["Entrada en calor", "Entrada en calor"],
    ["  Pases\n", "Pases"],
    // El navegador envía los saltos de línea del <textarea> como \r\n.
    ["1. Pases\r\n2. Tiro", "1. Pases\n2. Tiro"],
    ["x".repeat(MAX_PLAN_LENGTH), "x".repeat(MAX_PLAN_LENGTH)],
    // 2000 caracteres para Postgres (char_length cuenta emojis como 1).
    ["🏀".repeat(MAX_PLAN_LENGTH), "🏀".repeat(MAX_PLAN_LENGTH)],
    // Cada salto \r\n cuenta como uno solo.
    ["x\r\n".repeat(1000).trim(), "x\n".repeat(1000).trim()],
  ])("acepta %j", (input, expected) => {
    expect(normalizePlan(input)).toEqual({ ok: true, plan: expected });
  });

  test.each([
    ["x".repeat(MAX_PLAN_LENGTH + 1), "2001 caracteres"],
    ["🏀".repeat(MAX_PLAN_LENGTH + 1), "2001 emojis"],
  ])("AC3: rechaza %s con un mensaje claro", (input) => {
    expect(normalizePlan(input)).toEqual({
      ok: false,
      error: "El plan puede tener hasta 2000 caracteres.",
    });
  });

  test("AC2: guarda el HTML como texto, sin tocarlo", () => {
    expect(normalizePlan("<b>Tiro</b>")).toEqual({
      ok: true,
      plan: "<b>Tiro</b>",
    });
  });
});
