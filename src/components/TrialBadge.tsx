import { Tag } from "@/components/Tag";
import type { TrialStatus } from "@/domain/trial";

/** "En prueba · k de N", o null si no está en prueba (sin prueba o ya confirmado, AC4). */
export function trialLabel(trial: TrialStatus | undefined): string | null {
  if (trial?.status !== "trial") return null;
  return `En prueba · ${trial.attended} de ${trial.of}`;
}

// US-305: marca de jugador en prueba (plantel y toma de asistencia). Un confirmado no la lleva.
export function TrialBadge({
  trial,
  id,
}: {
  trial: TrialStatus | undefined;
  /** Para que un control la use como descripción (aria-describedby). */
  id?: string;
}) {
  const label = trialLabel(trial);
  if (!label) return null;
  return <Tag id={id}>{label}</Tag>;
}
