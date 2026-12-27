import { Suspense } from "react";
import { EmptyState } from "@/components/EmptyState";
import { Report, ReportSheet } from "@/components/Report";
import { listPlayers } from "@/data/players";
import { paginate } from "@/domain/pages";
import { formatDate } from "@/domain/players";
import { todayInArgentina } from "@/domain/season";
import { loadReport } from "../load";
import { SheetSkeleton } from "../loading-sheet";

type Props =
  PageProps<"/clubes/[clubId]/categorias/[categoryId]/informe/plantel">;

const ROWS = 24;
const FREE_COLUMNS = [1, 2, 3, 4, 5];

// Listado del plantel para marcar a mano. Sin teléfonos ni aptos: son datos de menores y la hoja
// circula (D-32).
async function Roster({ params }: Pick<Props, "params">) {
  const { category, subtitle, basePath } = await loadReport(params);
  const players = await listPlayers(category.id);
  if (players.length === 0) {
    return (
      <EmptyState
        title="Todavía no hay jugadores"
        description="Agregalos en la pestaña Jugadores."
      />
    );
  }
  const today = formatDate(todayInArgentina());
  const pages = paginate(players, ROWS);

  return (
    <Report backHref={`${basePath}/jugadores`} orientation="portrait">
      {pages.map((rows, i) => (
        <ReportSheet
          key={i}
          portrait
          title={`${category.name}, plantel`}
          subtitle={subtitle}
          page={i + 1}
          pages={pages.length}
          date={today}
        >
          <p>
            {players.length}{" "}
            {players.length === 1 ? "jugador activo" : "jugadores activos"} al{" "}
            {today}.
          </p>
          <table className="w-full border-collapse text-sm tabular-nums [&_td]:h-[34px] [&_td]:border-b [&_td]:border-line [&_td]:text-center [&_th]:h-[34px] [&_th]:border-b [&_th]:border-line [&_thead_th]:border-b-[1.5px] [&_thead_th]:border-foreground [&_thead_th]:font-semibold">
            <thead>
              <tr>
                <th scope="col" className="w-8 text-left">
                  N.º
                </th>
                <th scope="col" className="text-left">
                  Jugador
                </th>
                <th scope="col" className="w-14">
                  Año
                </th>
                <th scope="col" className="w-24">
                  Alta
                </th>
                {FREE_COLUMNS.map((n) => (
                  <th key={n} scope="col" className="w-13">
                    <span className="sr-only">Libre {n}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ id, player, joined_on }, j) => (
                <tr key={id}>
                  <td className="text-left!">{i * ROWS + j + 1}</td>
                  <th scope="row" className="text-left font-normal">
                    {player.last_name}, {player.first_name}
                  </th>
                  <td>{player.birth_year}</td>
                  <td>{formatDate(joined_on)}</td>
                  {FREE_COLUMNS.map((n) => (
                    <td key={n}>
                      <span className="inline-block size-[18px] rounded-[4px] border-[1.5px] border-muted align-middle" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[13px] text-muted">
            Las columnas con casilleros quedan libres para marcar a mano: pagos,
            camisetas, micro, autorizaciones.
          </p>
        </ReportSheet>
      ))}
    </Report>
  );
}

export default function RosterReportPage({ params }: Props) {
  return (
    <Suspense fallback={<SheetSkeleton />}>
      <Roster params={params} />
    </Suspense>
  );
}
