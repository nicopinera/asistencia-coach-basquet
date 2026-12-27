"use client";

import { useActionState } from "react";
import { Button } from "@/components/Button";
import { FormError } from "@/components/FormError";
import { Input } from "@/components/Input";
import type { PlayerFormState } from "@/data/players-actions";
import { MAX_NAME_LENGTH } from "@/domain/names";
import {
  MAX_GUARDIAN_NAME_LENGTH,
  MAX_GUARDIAN_PHONE_LENGTH,
  type PlayerFields,
} from "@/domain/players";

type PlayerFormProps = {
  // Server Action con sus ids ya fijados con .bind (createPlayer o updatePlayer).
  action: (
    prevState: PlayerFormState,
    formData: FormData,
  ) => Promise<PlayerFormState>;
  seasonYear: number;
  defaults: PlayerFields;
  submitLabel: string;
  pendingLabel: string;
  /** US-305: muestra "Viene a probar" (sólo en el alta). Arranca como defaults.startedOnTrial. */
  showTrial?: boolean;
  /** US-701: sólo nombre, apellido y teléfono. El alta y la prueba salen de defaults. */
  quick?: boolean;
};

// Alta y edición de jugadores (AC1, AC2). Se reutiliza en US-302.
export function PlayerForm({
  action,
  seasonYear,
  defaults,
  submitLabel,
  pendingLabel,
  showTrial = false,
  quick = false,
}: PlayerFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  // Si la action devolvió lo que se había escrito (error o "¿Es este jugador?"), se vuelve a
  // mostrar; si salió bien, el estado viene vacío y el form vuelve a los valores por defecto.
  const values = state.values ?? defaults;

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <Input
        id="player-first-name"
        label="Nombre"
        name="first_name"
        defaultValue={values.firstName}
        maxLength={MAX_NAME_LENGTH}
        autoComplete="off"
        required
      />
      <Input
        id="player-last-name"
        label="Apellido"
        name="last_name"
        defaultValue={values.lastName}
        maxLength={MAX_NAME_LENGTH}
        autoComplete="off"
        required
      />
      {quick ? (
        <>
          <input type="hidden" name="joined_on" value={defaults.joinedOn} />
          {defaults.startedOnTrial && (
            <input type="hidden" name="started_on_trial" value="on" />
          )}
        </>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              id="player-birth-year"
              label="Año de nacimiento (opcional)"
              name="birth_year"
              defaultValue={values.birthYear}
              // numeric: teclado de números en el celular, sin las flechitas de type="number".
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              autoComplete="off"
            />
            <Input
              id="player-joined-on"
              label="Fecha de alta"
              name="joined_on"
              type="date"
              defaultValue={values.joinedOn}
              // El navegador no deja elegir fuera de la temporada (AC5); el servidor lo vuelve a
              // validar.
              min={`${seasonYear}-01-01`}
              max={`${seasonYear}-12-31`}
              required
            />
          </div>
          {/* US-207: contacto del tutor, opcional (D-32). */}
          <Input
            id="player-guardian-name"
            label="Contacto de la familia (opcional)"
            hint="Por ejemplo: Mamá, Laura"
            name="guardian_name"
            defaultValue={values.guardianName}
            maxLength={MAX_GUARDIAN_NAME_LENGTH}
            autoComplete="off"
          />
        </>
      )}
      <Input
        id="player-guardian-phone"
        label="Teléfono de la familia (opcional)"
        name="guardian_phone"
        // tel: teclado de teléfono en el celular; no valida formato (lo hace el servidor).
        type="tel"
        defaultValue={values.guardianPhone}
        maxLength={MAX_GUARDIAN_PHONE_LENGTH}
        autoComplete="off"
      />
      {/* US-702 (D-39): sólo el vencimiento; si está al día se calcula. */}
      {!quick && (
        <Input
          id="player-medical-cleared-until"
          label="Apto médico: vence el (opcional)"
          name="medical_cleared_until"
          type="date"
          defaultValue={values.medicalClearedUntil}
        />
      )}
      {/* US-305 (D-30): marcada por defecto al agregar desde una clase, desmarcada en el plantel.
          Un checkbox dentro de su label: se toca en toda la fila (min-h-11). */}
      {showTrial && (
        <div className="flex flex-col gap-1.5">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
            <input
              type="checkbox"
              name="started_on_trial"
              defaultChecked={values.startedOnTrial}
              aria-describedby="player-started-on-trial-hint"
              className="size-6 accent-accent"
            />
            Viene a probar
          </label>
          <p id="player-started-on-trial-hint" className="text-sm text-muted">
            Queda “En prueba” hasta venir a las clases de prueba que definís en
            el club. Si deja antes, no cuenta como abandono.
          </p>
        </div>
      )}
      <FormError message={state.error} />

      {/* Primero en el form: es el que dispara Enter. */}
      <Button type="submit" disabled={pending}>
        {pending ? pendingLabel : submitLabel}
      </Button>

      {state.matches && (
        <section
          role="alert"
          className="flex flex-col gap-3 rounded-[10px] border-[1.5px] border-line-strong p-4"
        >
          <p className="font-semibold">
            Ya hay en el club alguien con ese nombre. ¿Es este jugador?
          </p>
          {/* Botones submit con name/value: el valor del botón tocado viaja en el FormData. */}
          {state.matches.map((player) => (
            <Button
              key={player.id}
              type="submit"
              name="existing_player_id"
              value={player.id}
              variant="secondary"
              disabled={pending}
              className="justify-start"
            >
              Sí: {player.last_name}, {player.first_name}
              {player.birth_year ? ` (${player.birth_year})` : ""}
            </Button>
          ))}
          <Button
            type="submit"
            name="force"
            value="1"
            variant="secondary"
            disabled={pending}
            className="justify-start"
          >
            No, es otra persona: crear jugador nuevo
          </Button>
        </section>
      )}
    </form>
  );
}
