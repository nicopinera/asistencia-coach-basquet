import { PlayerCard } from "@/components/PlayerCard";
import { isPerfect, type RankingRow } from "@/domain/stats";

/** Figuritas de quienes vinieron a todas. Nada si no hay ninguno. */
export function PerfectCards({
  ranking,
  sessionsHeld,
  limit = Infinity,
}: {
  ranking: RankingRow[];
  sessionsHeld: number;
  /** Cuántas figuritas entran (PDF); el resto se cuenta. */
  limit?: number;
}) {
  const perfect = ranking.filter((row) => isPerfect(row, sessionsHeld));
  if (perfect.length === 0) return null;
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <h2 className="text-base">Vinieron a todas</h2>
      {/* El padding deja lugar a la sombra y al salto del hover dentro del scroll. */}
      <ul className="flex gap-4 overflow-x-auto px-1 pb-3 pt-2 print:flex-wrap print:overflow-visible">
        {perfect.slice(0, limit).map((row) => (
          <li key={row.player_id}>
            <PlayerCard firstName={row.first_name} lastName={row.last_name} />
          </li>
        ))}
      </ul>
      {perfect.length > limit && (
        <p className="text-muted">y {perfect.length - limit} más</p>
      )}
    </section>
  );
}
