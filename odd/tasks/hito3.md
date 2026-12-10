# Hito 3 — Clases y asistencia (cierre) + operación de Supabase

Completes Hito 3 of docs/PRD.md (US-303..US-306; US-301/302 already merged) and adds US-307
(daily keepalive + weekly encrypted backup). Branch: feature/hito3. Source of truth: docs/PRD.md §10.

## Specs

- S1 (US-303 grilla mensual) — "AC1: la grilla coincide con lo cargado en cada clase del mes."
  "AC2: los jugadores nuevos y dados de baja del mes tienen su marca." "AC3: tocar el
  encabezado de una clase abre su toma de asistencia." "AC4: es usable en 360 px (primera
  columna fija)." Detail: tabla jugadores × clases con ✓/–, columna de presentes del mes, marca
  "Nuevo" (entró al club en el mes, RN-09) y "Baja"; "Celdas fuera de las pertenencias del
  jugador se muestran vacías (no aplica)"; usa `MonthPicker`; unit test of `src/domain/grid.ts`.
- S2 (US-304 proteger la asistencia) — "AC1: borrar un jugador con asistencias se rechaza con el
  mensaje indicado; sin asistencias se borra." "AC2: dar de baja con fecha anterior a su última
  asistencia se rechaza." "AC3: mover una clase a una fecha en la que algún presente no estaba
  activo se rechaza." Messages: "Tiene asistencias: dalo de baja", "Hay asistencias fuera de esas
  fechas". Integration test per AC.
- S3 (US-305 jugadores en prueba) — "AC1: el club define `N`; con `N` = 0 nadie está en prueba y
  nada cambia." "AC2: un jugador dado de alta con "Viene a probar" queda en prueba hasta su
  `N`-ésima presencia en cualquier categoría del club; las ausencias no suman." "AC3: en la
  grilla, sus primeras `N` presencias se ven como "P"." "AC4: al llegar a `N` presencias deja de
  mostrarse "En prueba"." "AC5: una baja durante la prueba se cuenta como prueba no continuada,
  no como abandono ni como nuevo (la regla la implementa US-401 con la sección 2.1)." "AC6:
  cambiar `N` recalcula el estado de todos los jugadores del club." Warning on leave: "Está en
  prueba: no cuenta como abandono". Badge "En prueba · k de N". Tests: unit `trialStatus` (sin
  prueba, en prueba, justo `N`, ausencias intercaladas, presencias en dos categorías el mismo
  día); pgTAP check `trial_sessions` 0..20.
- S4 (US-306 plan de la clase) — "AC1: se puede escribir, editar y borrar el plan de una clase."
  "AC2: el plan se ve con sus saltos de línea y no interpreta HTML." "AC3: un plan de más de 2000
  caracteres se rechaza con un mensaje claro." "AC4: la lista de clases muestra cuáles tienen
  plan." Empty/whitespace → `null`; guía step "Planificá la clase".
- S5 (US-307 operación) — user: "sumar el keepalive una vez al dia y el backup de supabase una
  vez a la semana". Decisions (L2): backup = "Artifact cifrado con GPG, 90 días"; keepalive =
  "Lo mas simple que se pueda para que sea un action corta, es para que no bloquee el proyecto
  en supabase"; registered as new US-307 in Hito 3.
- S6 (PRD consistency) — ADR-03 confirmed as-is (D-09, D-11, D-22 → Confirmada); migration
  numbering and stale references fixed in the PRD.

## Tasks

- T1 S6 inline — PRD: ADR-03 resolved, US-307 added, numbering fixes. commit: df3ae57
- T2 S4 inline — US-306 migration 0008_session_plan, action, UI, guía, tests. commit: 5ded66c (pgTAP PASS after db reset) — slice boundary 1 (~496 lines)
- T3 S2 worker — US-304 migration 0009_attendance_integrity, error translation, tests. commit: ab2930b (Risk: item 1 — independent verify + native review)
- T4 S1 worker — US-303 domain grid, getMonthGrid, MonthGrid, category page, tests. commit: cf2e1c2 (getMonthGrid integration test added in T5)
- T5 S3 worker — US-305 migration 0010_trial, trialStatus, club N, PlayerForm, badges, grid P, guía, tests (+ getMonthGrid integration test for T4). commit: a3a03c8 (377 vitest + 148 pgTAP green)
- T6 S5 worker — US-307 keepalive.yml + backup.yml + docs/configuracion-produccion.md. commit: 2ca2c62 (static checks OK; real run needs user secrets SUPABASE_PUBLISHABLE_KEY + BACKUP_PASSPHRASE and workflow_dispatch from main)

## Log

- L1 (user, verbatim): "Bien, necesito que completemos el hito 3, ademas de sumar el keepalive
  una vez al dia y el backup de supabase una vez a la semana. Segui el PRD. Si encontras
  inconsistencias me avisas y las resolvemos. Al finalizar quiero un buen resumen explicando que
  hiciste, porque lo hiciste, que decisiones tomaste y porque, ademas de explicar los conceptos y
  fundamentos aplicados"
- L2 (user decisions): backup "Artifact cifrado con GPG, 90 días (Recomendado)"; keepalive "Lo
  mas simple que se pueda para que sea un action corta, es para que no bloquee el proyecto en
  supabase"; ADR-03 "Sí, confirmar ADR-03 tal cual (Recomendado)"; registro "Nueva US-307 en el
  Hito 3 (Recomendado)".
- L3 (evidence): US-301/302 done; 303-306 missing; repo is PUBLIC (nicopinera/asistencia-coach-basquet);
  existing migrations end at 0007_guardian_contact, so PRD numbers 0007/0008/0011 are renumbered
  to 0008 (plan), 0009 (integrity), 0010 (trial).
- L4 (evidence, verify T3): AC1-AC3 + RN-07 cascades met, no blocking findings. Advisories:
  (1) pre-existing: a coach can change players.club_id to another own club and then delete that
  club, cascading the attendances (app never changes club_id; coach can already delete
  attendances directly); (2) concurrent membership shrink + attendance save can leave an
  uncovered attendance (also true of 0006); (3) deleteSession cascades attendance by design.
- L5 (native review): ab2930b review lineage review-8adb9603150c65cb (worktree
  ../asistencia-coach-rv-t3, base cf2e1c2) blocked: configuration — no model configured for
  review-risk in the agent model routing; actor: user. Pending: configure it, then resume.
