import { describe, expect, test } from "vitest";
import {
  assignErrorMessage,
  attendanceErrorMessage,
  categoryErrorMessage,
  clubErrorMessage,
  leaveErrorMessage,
  playerErrorMessage,
  sessionErrorMessage,
  trialSessionsErrorMessage,
} from "@/domain/club-errors";

describe("trialSessionsErrorMessage (US-305)", () => {
  test("check_violation (23514): fuera de 0..20", () => {
    expect(trialSessionsErrorMessage("23514")).toBe(
      "Las clases de prueba tienen que ser un número entre 0 y 20.",
    );
  });

  test("cualquier otro código da un mensaje genérico", () => {
    expect(trialSessionsErrorMessage(undefined)).toMatch(/error inesperado/);
  });
});

describe("assignErrorMessage", () => {
  test("23P01: alguno ya estaba; 23514: fecha inválida; otro: genérico", () => {
    expect(assignErrorMessage("23P01")).toMatch(/ya está en esa categoría/);
    expect(assignErrorMessage("23514")).toMatch(/fecha de alta/);
    expect(assignErrorMessage(undefined)).toMatch(/error inesperado/);
  });
});

// US-304: códigos propios de los triggers de 0009_attendance_integrity.
const HAS_ATTENDANCES = "Tiene asistencias: dalo de baja";
const OUTSIDE_DATES = "Hay asistencias fuera de esas fechas";

describe("leaveErrorMessage", () => {
  test("check_violation (23514): fecha de baja inválida", () => {
    expect(leaveErrorMessage("23514")).toMatch(/fecha de baja/);
  });

  test("US-304 AC2: AT002 es una baja que deja asistencias afuera", () => {
    expect(leaveErrorMessage("AT002")).toBe(OUTSIDE_DATES);
  });

  test("cualquier otro código da un mensaje genérico", () => {
    expect(leaveErrorMessage(undefined)).toMatch(/error inesperado/);
  });
});

describe("playerErrorMessage", () => {
  test("exclusion_violation (23P01): ya está en la categoría en esas fechas", () => {
    expect(playerErrorMessage("23P01")).toMatch(/ya está en esta categoría/);
  });

  test("check_violation (23514): fecha inválida para la categoría", () => {
    expect(playerErrorMessage("23514")).toMatch(/fecha de alta/);
  });

  test("US-304 AC1: AT001 es un jugador con asistencias (no se borra)", () => {
    expect(playerErrorMessage("AT001")).toBe(HAS_ATTENDANCES);
  });

  test("US-304: AT002 es un cambio de alta que deja asistencias afuera", () => {
    expect(playerErrorMessage("AT002")).toBe(OUTSIDE_DATES);
  });

  test("cualquier otro código da un mensaje genérico", () => {
    expect(playerErrorMessage("XX000")).toMatch(/error inesperado/);
  });
});

describe("clubErrorMessage", () => {
  test("unique_violation (23505) avisa que el nombre está repetido", () => {
    expect(clubErrorMessage("23505")).toBe("Ya tenés un club con ese nombre.");
  });

  test("cualquier otro código da un mensaje genérico", () => {
    expect(clubErrorMessage("42501")).toMatch(/error inesperado/);
    expect(clubErrorMessage(undefined)).toMatch(/error inesperado/);
  });
});

describe("categoryErrorMessage", () => {
  test("unique_violation (23505) avisa que el nombre está repetido en la temporada", () => {
    expect(categoryErrorMessage("23505")).toBe(
      "Ya tenés una categoría con ese nombre en esta temporada.",
    );
  });

  test("cualquier otro código da un mensaje genérico", () => {
    expect(categoryErrorMessage("23514")).toMatch(/error inesperado/);
    expect(categoryErrorMessage(undefined)).toMatch(/error inesperado/);
  });
});

describe("sessionErrorMessage", () => {
  test("AC2: unique_violation (23505) es una clase repetida", () => {
    expect(sessionErrorMessage("23505")).toBe("Ya hay una clase ese día.");
  });

  test("US-304 AC3: AT002 es una fecha en la que algún presente no estaba", () => {
    expect(sessionErrorMessage("AT002")).toBe(OUTSIDE_DATES);
  });

  test.each(["23514", "22007", "22008"])(
    "AC5: %s es una fecha inválida o fuera de la temporada",
    (code) => {
      expect(sessionErrorMessage(code)).toMatch(/dentro de la temporada/);
    },
  );

  test("cualquier otro código da un mensaje genérico", () => {
    expect(sessionErrorMessage(undefined)).toMatch(/error inesperado/);
  });
});

describe("attendanceErrorMessage", () => {
  test("check_violation (23514): algún jugador no corresponde a la fecha", () => {
    expect(attendanceErrorMessage("23514")).toMatch(/Recargá la página/);
  });

  test("cualquier otro código da un mensaje genérico", () => {
    expect(attendanceErrorMessage(undefined)).toMatch(/error inesperado/);
  });
});
