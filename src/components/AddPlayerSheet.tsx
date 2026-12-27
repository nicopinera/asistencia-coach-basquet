"use client";

import { useId, useRef } from "react";
import { Button } from "@/components/Button";
import { PlayerForm } from "@/components/PlayerForm";
import { Sheet } from "@/components/Sheet";
import type { PlayerFormState } from "@/data/players-actions";

// US-701: el chico que llegó hoy, cargado en segundos y sin salir de la lista.
export function AddPlayerSheet({
  action,
  heldOn,
}: {
  /** createPlayer con categoryId ya fijado con .bind. */
  action: (
    prevState: PlayerFormState,
    formData: FormData,
  ) => Promise<PlayerFormState>;
  /** Fecha de la clase: es la fecha de alta. */
  heldOn: string;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Si salió bien se cierra solo; con un error o "¿Es este jugador?" queda abierto.
  async function addAndClose(prev: PlayerFormState, formData: FormData) {
    const state = await action(prev, formData);
    if (!state.error && !state.matches) dialogRef.current?.close();
    return state;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="min-h-11 cursor-pointer text-left text-[15px] font-semibold text-accent"
      >
        + Agregar jugador
      </button>
      <Sheet ref={dialogRef} titleId={titleId} title="Agregar jugador">
        <p className="-mt-2 text-muted">
          Aparece en la lista como presente: después tocá Guardar. El resto de
          los datos se completa en su ficha.
        </p>
        <PlayerForm
          quick
          action={addAndClose}
          // La fecha de la clase ya cae en la temporada: el selector de fecha no se muestra.
          seasonYear={Number(heldOn.slice(0, 4))}
          defaults={{
            firstName: "",
            lastName: "",
            birthYear: "",
            guardianName: "",
            guardianPhone: "",
            medicalClearedUntil: "",
            joinedOn: heldOn,
            // D-30: el chico que llega a una clase suele venir a probar.
            startedOnTrial: true,
          }}
          submitLabel="Agregar"
          pendingLabel="Agregando…"
        />
        <Button
          type="button"
          variant="secondary"
          onClick={() => dialogRef.current?.close()}
        >
          Cancelar
        </Button>
      </Sheet>
    </>
  );
}
