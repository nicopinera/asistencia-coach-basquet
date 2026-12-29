import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CategoryRows } from "@/components/CategoryRows";
import { DeleteButton } from "@/components/DeleteButton";
import { MonthPicker } from "@/components/MonthPicker";
import { NameForm } from "@/components/NameForm";
import { SeasonPicker } from "@/components/SeasonPicker";
import { Segmented } from "@/components/Segmented";
import { TrialSessionsForm } from "@/components/TrialSessionsForm";
import { listCategories } from "@/data/categories";
import { createCategory } from "@/data/categories-actions";
import { getClub } from "@/data/clubs";
import {
  deleteClub,
  renameClub,
  updateTrialSessions,
} from "@/data/clubs-actions";
import {
  getClubMonths,
  getClubSeasons,
  getMonthByCategory,
  getSeasonByCategory,
} from "@/data/stats";
import { parseMonth } from "@/domain/months";
import {
  currentSeasonYear,
  MIN_SEASON_YEAR,
  parseSeasonYear,
  todayInArgentina,
} from "@/domain/season";
import {
  ClubInterannualStats,
  ClubMonthsTable,
  ClubMonthStats,
  ClubSeasonStats,
} from "./club-stats";

type Props = PageProps<"/clubes/[clubId]">;

// Lee la URL y la base (datos del request): va dentro de <Suspense>.
async function ClubDetail({
  params,
  searchParams,
}: Pick<Props, "params" | "searchParams">) {
  const { clubId } = await params;
  const { temporada, mes, ver } = await searchParams;
  const today = todayInArgentina();
  const year = parseSeasonYear(temporada, currentSeasonYear());
  const month = parseMonth(mes, year, today);
  // US-406: sin ?ver= se entra a la temporada, no al último mes.
  const view = ver === "mes" || ver === "interanual" ? ver : "temporada";

  // null si no existe o es de otro entrenador (RLS lo oculta): para el usuario es lo mismo.
  // Primero el club: con un id inválido, listCategories lanzaría 22P02 en vez de dar 404.
  const club = await getClub(clubId);
  if (!club) notFound();
  const [categories, byCategory, clubMonths, seasons, previousMonths] =
    await Promise.all([
      listCategories(club.id, year),
      view === "mes"
        ? getMonthByCategory(month)
        : getSeasonByCategory(club.id, year),
      getClubMonths(club.id, year),
      getClubSeasons(club.id, year),
      view === "interanual" ? getClubMonths(club.id, year - 1) : [],
    ]);
  const stats = clubMonths.find((m) => m.month.startsWith(month));
  // Sin categorías ese año no hay fila (y la última puede ser de una temporada anterior).
  const season = seasons.find((s) => s.season_year === year);
  const basePath = `/clubes/${club.id}?temporada=${year}`;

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

      {season && (
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Período"
            options={[
              {
                href: basePath,
                label: "Temporada",
                active: view === "temporada",
              },
              {
                href: `${basePath}&ver=mes`,
                label: "Mes",
                active: view === "mes",
              },
              {
                href: `${basePath}&ver=interanual`,
                label: "Interanual",
                active: view === "interanual",
              },
            ]}
          />
          {view === "mes" && (
            <MonthPicker
              basePath={`${basePath}&ver=mes`}
              month={month}
              seasonYear={year}
            />
          )}
        </div>
      )}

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
                stats={byCategory}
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
            Jugadores del club y su historial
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

        {season && (
          <section className="flex min-w-0 flex-col gap-5">
            {view === "temporada" ? (
              <ClubSeasonStats
                season={season}
                months={clubMonths}
                today={today}
              />
            ) : view === "interanual" ? (
              <ClubInterannualStats
                seasons={seasons}
                months={clubMonths}
                previousMonths={previousMonths}
                today={today}
              />
            ) : (
              stats && (
                <ClubMonthStats
                  stats={stats}
                  months={clubMonths}
                  month={month}
                  categories={categories.length}
                  today={today}
                />
              )
            )}
          </section>
        )}
      </div>

      {season && view === "temporada" && (
        <ClubMonthsTable season={season} months={clubMonths} today={today} />
      )}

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
