import Link from "next/link";
import { Bar } from "@/components/Bar";
import { Tag } from "@/components/Tag";
import {
  isPerfect,
  percent,
  percentLabel,
  type RankingRow,
} from "@/domain/stats";

/** Ranking de asistencia (US-403), en el orden que da la base. Dos columnas si hay lugar. */
export function RankingList({
  rows,
  sessionsHeld,
  clubId,
}: {
  rows: RankingRow[];
  /** Clases dadas en el período: para la barra brillante. */
  sessionsHeld: number;
  /** Con club, el nombre abre la trayectoria (US-405). En las hojas impresas no se pasa. */
  clubId?: string;
}) {
  return (
    <ol className="gap-x-14 sm:columns-2 print:columns-2">
      {rows.map((row) => {
        const name = `${row.last_name}, ${row.first_name}`;
        const value = percent(row.present, row.applicable);
        return (
          <li
            key={row.player_id}
            className="grid min-h-11 break-inside-avoid grid-cols-[minmax(0,1fr)_4.5rem_2.75rem_4rem] items-center gap-2.5 border-b border-line print:min-h-0 print:py-0.5"
          >
            <span className="flex min-w-0 flex-wrap items-center gap-x-2">
              {clubId ? (
                <Link
                  href={`/clubes/${clubId}/jugadores/${row.player_id}`}
                  className="min-w-0 truncate py-2.5"
                >
                  {name}
                </Link>
              ) : (
                <span className="min-w-0 truncate">{name}</span>
              )}
              {row.has_left && <Tag tone="neutral">Baja</Tag>}
            </span>
            <Bar value={value} shiny={isPerfect(row, sessionsHeld)} />
            <strong className="text-right font-semibold">
              {percentLabel(value)}
            </strong>
            <span className="text-right text-[13px] text-muted">
              {row.present} de {row.applicable}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
