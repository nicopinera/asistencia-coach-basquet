// Traducen los códigos SQLSTATE de Postgres (error.code de supabase-js) a mensajes para el usuario.
const UNEXPECTED = "Ocurrió un error inesperado. Probá de nuevo.";
const UNIQUE_VIOLATION = "23505";

// US-304: SQLSTATE propios de los triggers de 0009_attendance_integrity. 23514 ya se usa para
// otras reglas y supabase-js sólo expone el código, así que cada caso tiene el suyo.
const HAS_ATTENDANCES = "AT001"; // borrar un jugador o una pertenencia con asistencias (RN-05)
const ATTENDANCES_OUTSIDE = "AT002"; // un cambio de fechas deja asistencias afuera (RN-03)
const OUTSIDE_DATES_MESSAGE = "Hay asistencias fuera de esas fechas";

export function clubErrorMessage(code: string | undefined): string {
  // clubs_coach_id_name_key
  if (code === UNIQUE_VIOLATION) return "Ya tenés un club con ese nombre.";
  return UNEXPECTED;
}

// US-305: "Clases de prueba" del club. Mismo texto que parseTrialSessions (src/domain/trial.ts).
export function trialSessionsErrorMessage(code: string | undefined): string {
  // check_violation: clubs_trial_sessions_check (0 a 20)
  if (code === "23514")
    return "Las clases de prueba tienen que ser un número entre 0 y 20.";
  return UNEXPECTED;
}

export function playerErrorMessage(code: string | undefined): string {
  switch (code) {
    case "23P01": // exclusion_violation: category_players_no_overlap
      return "Ese jugador ya está en esta categoría en esas fechas.";
    case "23514": // check_violation: trigger de temporada/club o baja anterior al alta
      return "La fecha de alta no es válida para esta categoría (fuera de la temporada o posterior a la baja).";
    case HAS_ATTENDANCES: // deletePlayer: sólo se puede dar de baja (RN-05)
      return "Tiene asistencias: dalo de baja";
    case ATTENDANCES_OUTSIDE: // updatePlayer: el alta nueva deja asistencias antes (RN-03)
      return OUTSIDE_DATES_MESSAGE;
    default:
      return UNEXPECTED;
  }
}

export function leaveErrorMessage(code: string | undefined): string {
  // check_violation: baja anterior al alta (category_players_dates_check) o fuera de temporada
  if (code === "23514")
    return "La fecha de baja tiene que estar dentro de la temporada y no puede ser anterior al alta.";
  // US-304 AC2: baja anterior a su última asistencia
  if (code === ATTENDANCES_OUTSIDE) return OUTSIDE_DATES_MESSAGE;
  return UNEXPECTED;
}

// US-205: el insert es de varios jugadores a la vez, así que el mensaje no puede nombrar a uno.
export function assignErrorMessage(code: string | undefined): string {
  switch (code) {
    case "23P01": // exclusion_violation: alguno ya estaba en esa categoría
      return "Alguno de los jugadores ya está en esa categoría. Recargá la página y probá de nuevo.";
    case "23514": // check_violation: fecha fuera de la temporada o jugador de otro club
      return "La fecha de alta no es válida para la temporada.";
    default:
      return UNEXPECTED;
  }
}

// US-301
export function sessionErrorMessage(code: string | undefined): string {
  switch (code) {
    case UNIQUE_VIOLATION: // sessions_category_id_held_on_key (RN-06)
      return "Ya hay una clase ese día.";
    case "23514": // check_violation: trigger sessions_season
    case "22007": // invalid_datetime_format: fecha vacía o mal escrita
    case "22008": // datetime_field_overflow: 30/02 y similares
      return "Elegí una fecha dentro de la temporada de la categoría.";
    case ATTENDANCES_OUTSIDE: // US-304 AC3: algún presente no estaba activo en la fecha nueva
      return OUTSIDE_DATES_MESSAGE;
    default:
      return UNEXPECTED;
  }
}

// US-302
export function attendanceErrorMessage(code: string | undefined): string {
  // check_violation: attendances_membership (RN-03). Pasa si otra pestaña cambió el plantel.
  if (code === "23514")
    return "Algún jugador ya no está en la categoría en la fecha de la clase. Recargá la página y probá de nuevo.";
  return UNEXPECTED;
}

export function categoryErrorMessage(code: string | undefined): string {
  // categories_club_id_name_season_year_key
  if (code === UNIQUE_VIOLATION)
    return "Ya tenés una categoría con ese nombre en esta temporada.";
  return UNEXPECTED;
}
