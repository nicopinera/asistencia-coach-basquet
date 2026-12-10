"use client";

import { useActionState } from "react";
import { Button } from "@/components/Button";
import { FormError } from "@/components/FormError";
import { Input } from "@/components/Input";
import type { TrialSessionsState } from "@/data/clubs-actions";

// US-305: "Clases de prueba" del club (N). Junto a renombrar, en la configuración del club.
export function TrialSessionsForm({
  action,
  trialSessions,
}: {
  // updateTrialSessions con el clubId ya fijado con .bind.
  action: (
    prevState: TrialSessionsState,
    formData: FormData,
  ) => Promise<TrialSessionsState>;
  trialSessions: number;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <Input
        id="club-trial-sessions"
        label="Clases de prueba"
        hint="0 = el club no usa prueba"
        name="trial_sessions"
        // Si hubo error, vuelve lo escrito; si no, el valor guardado.
        defaultValue={state.value ?? String(trialSessions)}
        // numeric: teclado de números en el celular, sin las flechitas de type="number".
        inputMode="numeric"
        pattern="\d{1,2}"
        maxLength={2}
        autoComplete="off"
        required
        className="w-24"
      />
      <FormError message={state.error} />
      <Button
        type="submit"
        variant="secondary"
        disabled={pending}
        className="self-start"
      >
        {pending ? "Guardando…" : "Guardar clases de prueba"}
      </Button>
    </form>
  );
}
