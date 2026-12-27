import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BallChart } from "@/components/BallChart";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CategoryRows } from "@/components/CategoryRows";
import { DeleteButton } from "@/components/DeleteButton";
import { BigNumber, Kpis } from "@/components/Kpis";
import { MonthPicker } from "@/components/MonthPicker";
import { NameForm } from "@/components/NameForm";
import { SeasonPicker } from "@/components/SeasonPicker";
import { TrialSessionsForm } from "@/components/TrialSessionsForm";
import { listCategories } from "@/data/categories";
import { createCategory } from "@/data/categories-actions";
import { getClub } from "@/data/clubs";
import {
  deleteClub,
  renameClub,
  updateTrialSessions,
} from "@/data/clubs-actions";
import { getClubMonths, getMonthByCategory } from "@/data/stats";
import { monthName, parseMonth } from "@/domain/months";
import {
  currentSeasonYear,
  MIN_SEASON_YEAR,
  parseSeasonYear,
  todayInArgentina,
} from "@/domain/season";
import { percent, percentLabel, sumBy, visibleMonths } from "@/domain/stats";

type Props = PageProps<"/clubes/[clubId]">;

// Lee la URL y la base (datos del request): va dentro de <Suspense>.
async function ClubDetail({
  params,
  searchParams,
}: Pick<Props, "params" | "searchParams">) {
  const { clubId } = await params;
  const { temporada, mes } = await searchParams;
  const today = todayInArgentina();
  const year = parseSeasonYear(temporada, currentSeasonYear());
  const month = parseMonth(mes, year, today);

  // null si no existe o es de otro entrenador (RLS lo oculta): para el usuario es lo mismo.
  // Primero el club: con un id inválido, listCategories lanzaría 22P02 en vez de dar 404.
  const club = await getClub(clubId);
  if (!club) notFound();
  const [categories, byCategory, clubMonths] = await Promise.all([
    listCategories(club.id, year),
    getMonthByCategory(month),
    getClubMonths(club.id, year),
  ]);
  const stats = clubMonths.find((m) => m.month.startsWith(month));
  const chart = visibleMonths(clubMonths, today);
  const yearSessions = sumBy(clubMonths, (m) => m.sessions);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Breadcrumbs
            items={[{ label: "Clubes", href: "/clubes" }, { label: club.name }]}
          />
          <h1 className="text-4xl">{club.name}</h1>
        </div>
        <SeasonPicker basePath={`/clubes/${club.id}`} year={year} />
      </div>

      {/* US-404: el club en el mes. Personas distintas: quien está en dos categorías cuenta una
          vez, así que no es la suma de la lista de al lado. */}
      <div className="grid gap-x-14 gap-y-9 md:grid-cols-2">
        <section className="flex min-w-0 flex-col gap-4">
          <h2 className="border-b-[1.5px] border-foreground pb-2 text-2xl">
            Categorías
          </h2>
          {categories.length === 0 ? (
            <p className="text-muted">
              Todavía no hay categorías en {year}. Creá la primera acá abajo.
            </p>
          ) : (
            <div className="-mt-4">
              <CategoryRows
                categories={categories}
                month={byCategory}
                detailed
              />
            </div>
          )}
          {/* key: al cambiar de temporada, el form se recrea (vacío y sin error viejo). */}
          <NameForm
            key={year}
            action={createCategory.bind(null, club.id, year)}
            id="category-name"
            label={`Nueva categoría ${year}`}
            submitLabel="Crear categoría"
            pendingLabel="Creando…"
            variant="secondary"
          />
          <Link
            href={`/clubes/${club.id}/jugadores`}
            className="flex min-h-11 items-center self-start"
          >
            Ver todos los jugadores del club
          </Link>
          {/* US-205: el año anterior tiene que existir en el rango de temporadas. */}
          {year > MIN_SEASON_YEAR && (
            <Link
              href={`/clubes/${club.id}/temporada/${year}`}
              className="flex min-h-11 items-center self-start"
            >
              Iniciar la temporada {year} desde {year - 1}
            </Link>
          )}
        </section>

        {stats && (
          <section className="flex min-w-0 flex-col gap-5">
            <MonthPicker
              basePath={`/clubes/${club.id}?temporada=${year}`}
              month={month}
              seasonYear={year}
            />
            <BigNumber
              value={String(stats.active)}
              label={`${stats.active === 1 ? "jugador" : "jugadores"} en ${monthName(month)}, en ${categories.length} ${categories.length === 1 ? "categoría" : "categorías"}`}
            />
            <Kpis
              items={[
                [
                  stats.new,
                  `${stats.new === 1 ? "nuevo" : "nuevos"} (${percentLabel(percent(stats.new, stats.active))})`,
                ],
                [stats.left_count, stats.left_count === 1 ? "dejó" : "dejaron"],
                [stats.sessions, "clases del mes"],
                [yearSessions, "clases del año"],
              ]}
            />
            {chart.length > 0 && (
              <BallChart
                title="Jugadores por mes"
                bars={chart.map((m) => ({
                  label: monthName(m.month.slice(0, 7), "short"),
                  value: m.active,
                }))}
              />
            )}
          </section>
        )}
      </div>

      <section className="flex flex-col gap-4 border-t border-line pt-6">
        <h2 className="text-2xl">Configuración del club</h2>
        <div className="grid items-start gap-x-14 gap-y-6 md:grid-cols-2">
          {/* key: al cambiar el nombre, el form se recrea con el valor nuevo. */}
          <NameForm
            key={club.name}
            action={renameClub.bind(null, club.id)}
            id="club-rename"
            label="Nombre del club"
            defaultValue={club.name}
            submitLabel="Renombrar"
            pendingLabel="Guardando…"
            variant="secondary"
          />
          {/* US-305: N de la prueba. El estado de cada jugador se calcula al leer, así que
            cambiarlo recalcula a todos (AC6). key: se recrea con el valor guardado. */}
          <TrialSessionsForm
            key={club.trial_sessions}
            action={updateTrialSessions.bind(null, club.id)}
            trialSessions={club.trial_sessions}
          />
        </div>
        <div className="border-t border-line pt-5">
          <DeleteButton
            action={deleteClub.bind(null, club.id)}
            name={club.name}
            triggerLabel="Eliminar club"
            title={`Eliminar ${club.name}`}
            description="Se borran el club, sus categorías y todo lo que tengan cargado. No se puede deshacer."
          />
        </div>
      </section>
    </>
  );
}

export default function ClubPage({ params, searchParams }: Props) {
  return (
    <Suspense>
      <ClubDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}
