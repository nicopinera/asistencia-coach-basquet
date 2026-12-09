-- Plan de la clase (US-306, D-31): texto plano opcional. null = sin plan.
-- RLS y grants de sessions (0005) ya cubren la columna nueva.

alter table public.sessions
  add column plan text,
  -- Un check con null pasa (null no es false). char_length cuenta caracteres, no bytes.
  -- Vacío no se guarda: "sin plan" es null. Misma regla que normalizePlan (src/domain).
  add constraint sessions_plan_check
    check (btrim(plan) <> '' and char_length(plan) <= 2000);
