import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Bar } from "@/components/Bar";
import { buttonClasses } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icons";
import { PlayerForm } from "@/components/PlayerForm";
import { Segmented } from "@/components/Segmented";
import {
  CardListSkeleton,
  FieldSkeleton,
  LoadingRegion,
  SkeletonBlock,
} from "@/components/Skeleton";
import { Tag } from "@/components/Tag";
import { TrialBadge } from "@/components/TrialBadge";
import { getCategory } from "@/data/categories";
import { listPlayers, type Membership } from "@/data/players";
import { createPlayer } from "@/data/players-actions";
import { getMonthRanking } from "@/data/stats";
import { getTrialStatuses } from "@/data/trial";
import { monthLabel, parseMonth } from "@/domain/months";
import {
  formatDate,
  hasMedicalClearance,
  medicalStatus,
  phoneHref,
} from "@/domain/players";
import { defaultDateInSeason, todayInArgentina } from "@/domain/season";
import { percent, percentLabel, type RankingRow } from "@/domain/stats";
import type { TrialStatus } from "@/domain/trial";

type Props = PageProps<"/clubes/[clubId]/categorias/[categoryId]/jugadores">;

function PlayerRow({
  membership,
  href,
  trial,
  stat,
  today,
}: {
  membership: Membership;
  href: string;
  trial: TrialStatus | undefined;
  stat: RankingRow | undefined;
  today: string;
}) {
  const { player, left_on } = membership;
  const value = percent(stat?.present ?? 0, stat?.applicable ?? 0);
  const medical = medicalStatus(player.medical_cleared_until, today);
  const contact = player.guardian_name ?? "la familia";
  return (
    <li className="grid min-h-16 grid-cols-[minmax(0,1fr)_2.75rem_2.875rem] items-center gap-3 border-b border-line sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem_2.875rem] sm:gap-5">
      <Link
        href={href}
        className="flex min-w-0 flex-col gap-0.5 self-stretch py-2 leading-snug text-foreground no-underline"
      >
        <span>
          <strong className="font-semibold">{player.last_name}</strong>,{" "}
          {player.first_name}
        </span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          {player.birth_year}
          <TrialBadge trial={trial} />
          {left_on ? (
            <Tag tone="neutral">Baja {formatDate(left_on)}</Tag>
          ) : (
            // US-702 AC3. A quien ya se fue no hay que pedírselo.
            !medical.ok && (
              <Tag tone="warning">
                {player.medical_cleared_until ? "Apto vencido" : "Sin apto"}
              </Tag>
            )
          )}
        </span>
      </Link>
      <span className="truncate text-muted max-sm:hidden">
        {player.guardian_name}
      </span>
      <span className="max-sm:hidden">
        <Bar value={value} />
      </span>
      <strong className="text-right font-semibold">
        <span className="sr-only">Asistencia del mes: </span>
        {percentLabel(value)}
      </strong>
      {player.guardian_phone && (
        <a
          href={phoneHref(player.guardian_phone)}
          aria-label={`Llamar a ${contact}, de ${player.first_name} ${player.last_name}`}
          className="flex size-11.5 items-center justify-center rounded-[10px] border-[1.5px] border-line-strong text-accent"
        >
          <Icon name="phone" />
        </a>
      )}
    </li>
  );
}

const EMPTY = {
  activos: {
    title: "Todavía no hay jugadores",
    description: "Agregá el primero con el formulario de abajo.",
  },
  apto: {
    title: "Todos tienen el apto al día",
    description: "Cuando se venza alguno, aparece acá.",
  },
  bajas: {
    title: "No hay bajas",
    description: "Los jugadores que dejan quedan acá, con su historial.",
  },
};

// Lee la URL y la base (datos del request): va dentro de <Suspense>.
async function Players({ params, searchParams }: Props) {
  const { clubId, categoryId } = await params;
  const { ver } = await searchParams;

  // El plantel sólo necesita el id de la URL: se pide a la vez que la categoría (RLS ya oculta lo
  // ajeno). El catch vacío evita un "unhandled rejection" si el 404 corta antes de esperarlo;
  // el error real (ej. id que no es uuid) igual sale al hacer await abajo, ya pasado el 404.
  const membershipsPromise = listPlayers(categoryId, { includeInactive: true });
  membershipsPromise.catch(() => {});
  // El layout ya da 404 en estos casos, pero la página se renderiza en paralelo con él.
  // getCategory usa cache(): comparte la consulta con el layout (una sola por request).
  const category = await getCategory(categoryId);
  if (!category || category.club_id !== clubId) notFound();

  const today = todayInArgentina();
  const month = parseMonth(undefined, category.season_year, today);
  const [memberships, ranking] = await Promise.all([
    membershipsPromise,
    getMonthRanking(category.id, month),
  ]);
  // US-305: "En prueba · k de N" (presencias en todo el club; una consulta para todos).
  const trials = await getTrialStatuses([
    ...new Set(memberships.map((membership) => membership.player.id)),
  ]);
  const stats = new Map(ranking.map((row) => [row.player_id, row]));

  const active = memberships.filter((m) => m.left_on === null);
  const lists = {
    activos: active,
    apto: active.filter(
      (m) => !hasMedicalClearance(m.player.medical_cleared_until, today),
    ),
    bajas: memberships.filter((m) => m.left_on !== null),
  };
  const view = ver === "apto" || ver === "bajas" ? ver : "activos";
  const basePath = `/clubes/${clubId}/categorias/${categoryId}`;
  const playersPath = `${basePath}/jugadores`;

  return (
    <>
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl">Plantel</h2>
          <div className="flex gap-2.5 max-sm:w-full max-sm:[&>*]:flex-1 max-sm:[&>*]:px-2">
            <Link
              href={`${basePath}/informe/plantel`}
              className={buttonClasses("secondary")}
            >
              Descargar listado
            </Link>
            <Link href="#agregar" className={buttonClasses()}>
              Agregar jugador
            </Link>
          </div>
        </div>
        {/* AC3: el filtro viaja en la URL (?ver=), como la temporada. */}
        <Segmented
          label="Mostrar"
          options={[
            {
              href: playersPath,
              label: `Activos ${lists.activos.length}`,
              active: view === "activos",
            },
            {
              href: `${playersPath}?ver=apto`,
              label: `Sin apto ${lists.apto.length}`,
              active: view === "apto",
            },
            {
              href: `${playersPath}?ver=bajas`,
              label: `Bajas ${lists.bajas.length}`,
              active: view === "bajas",
            },
          ]}
        />
        {lists[view].length === 0 ? (
          <EmptyState {...EMPTY[view]} />
        ) : (
          <>
            <ul className="border-t-[1.5px] border-foreground">
              {lists[view].map((membership) => (
                <PlayerRow
                  key={membership.id}
                  membership={membership}
                  href={`${playersPath}/${membership.id}`}
                  trial={trials[membership.player.id]}
                  stat={stats.get(membership.player.id)}
                  today={today}
                />
              ))}
            </ul>
            <p className="text-sm text-muted">
              Porcentaje: asistencia de {monthLabel(month)}.
            </p>
          </>
        )}
      </section>

      <section
        id="agregar"
        className="flex max-w-xl scroll-mt-4 flex-col gap-4"
      >
        <h2 className="text-2xl">Agregar jugador</h2>
        <PlayerForm
          action={createPlayer.bind(null, category.id)}
          seasonYear={category.season_year}
          defaults={{
            firstName: "",
            lastName: "",
            birthYear: "",
            guardianName: "",
            guardianPhone: "",
            medicalClearedUntil: "",
            // D-30: en el plantel, desmarcada (el que viene a probar suele llegar a una clase).
            startedOnTrial: false,
            joinedOn: defaultDateInSeason(category.season_year, today),
          }}
          submitLabel="Agregar jugador"
          pendingLabel="Agregando…"
          showTrial
        />
      </section>
    </>
  );
}

// Forma de la página (plantel y alta) mientras llegan los datos.
function PlayersSkeleton() {
  return (
    <LoadingRegion className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl">Plantel</h2>
        <SkeletonBlock className="h-12 w-72 max-w-full" />
        <CardListSkeleton count={6} />
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl">Agregar jugador</h2>
        <FieldSkeleton />
        <FieldSkeleton />
      </section>
    </LoadingRegion>
  );
}

// El fallback es parte del shell prefetcheado: al tocar la pestaña se ve al instante.
export default function CategoryPlayersPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PlayersSkeleton />}>
      <Players params={params} searchParams={searchParams} />
    </Suspense>
  );
}
