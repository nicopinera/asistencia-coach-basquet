"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/Button";
import { FormError } from "@/components/FormError";
import type { SessionPlanState } from "@/data/sessions-actions";
import { MAX_PLAN_LENGTH } from "@/domain/session-plan";

type SessionPlanFormProps = {
  // updateSessionPlan con categoryId y sessionId ya fijados con .bind.
  action: (
    prevState: SessionPlanState,
    formData: FormData,
  ) => Promise<SessionPlanState>;
  plan: string | null;
};

// US-306: plan de la clase. Plegado arriba de la asistencia, abierto si ya hay plan.
export function SessionPlanForm({ action, plan }: SessionPlanFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  // Controlado: React 19 reinicia los campos no controlados al terminar la action, y con un
  // error se perdería lo escrito.
  const [text, setText] = useState(plan ?? "");

  return (
    <details open={plan !== null} className="border-b border-line pb-4">
      <summary className="min-h-11 cursor-pointer content-center font-semibold">
        Plan de la clase
      </summary>
      <div className="mt-2 flex flex-col gap-3">
        {/* AC2: texto plano. React escapa el contenido (no interpreta HTML) y
            whitespace-pre-line respeta los saltos de línea. */}
        {plan !== null && <p className="whitespace-pre-line">{plan}</p>}
        <form action={formAction} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="session-plan" className="text-[15px] font-semibold">
              {plan === null ? "Escribí el plan" : "Editar el plan"}
            </label>
            <textarea
              id="session-plan"
              name="plan"
              rows={6}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
              }}
              maxLength={MAX_PLAN_LENGTH}
              aria-describedby="session-plan-hint"
              className="rounded-[9px] border-[1.5px] border-line-strong bg-surface px-3 py-2 text-[17px]"
            />
            <p id="session-plan-hint" className="text-sm text-muted">
              Hasta {MAX_PLAN_LENGTH} caracteres. Para borrarlo, dejalo vacío y
              guardá.
            </p>
          </div>
          <FormError message={state.error} />
          {state.saved && !pending && (
            <p role="status" className="text-sm text-muted">
              Plan guardado.
            </p>
          )}
          <Button
            type="submit"
            variant="secondary"
            disabled={pending}
            className="self-start"
          >
            {pending ? "Guardando…" : "Guardar plan"}
          </Button>
        </form>
      </div>
    </details>
  );
}
