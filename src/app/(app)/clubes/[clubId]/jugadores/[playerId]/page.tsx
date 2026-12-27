import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/EmptyState";
import { Jersey } from "@/components/PlayerCard";
import {
  CardListSkeleton,
  LoadingRegion,
  SkeletonBlock,
} from "@/components/Skeleton";
import { TrajectoryTable } from "@/components/StatsTables";
import { getClub } from "@/data/clubs";
import { getClubPlayer } from "@/data/players";
import { getPlayerTrajectory } from "@/data/stats";
import { formatDate } from "@/domain/players";

type Props = PageProps<"/clubes/[clubId]/jugadores/[playerId]">;

// Lee la URL y la base (datos del request): va dentro de <Suspense>.
async function Trajectory({ params }: Props) {
  const { clubId, playerId } = await params;
  const [club, player] = await Promise.all([
    getClub(clubId),
    getClubPlayer(clubId, playerId),
  ]);
  if (!club || !player) notFound();
  const seasons = await getPlayerTrajectory(player.id);

  return (
    <article className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: club.name, href: `/clubes/${club.id}` },
          { label: "Jugadores", href: `/clubes/${club.id}/jugadores` },
          { label: `${player.first_name} ${player.last_name}` },
        ]}
      />
      <header className="flex items-center gap-5">
        <span className="flex size-28 shrink-0 items-center justify-center rounded-[10px] bg-tint">
          <Jersey
            firstName={player.first_name}
            lastName={player.last_name}
            size={76}
          />
        </span>
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="text-[28px] [overflow-wrap:anywhere]">
            {player.first_name} {player.last_name}
          </h1>
          <p className="text-muted">
            {player.birth_year && (
              <>
                Año de nacimiento: {player.birth_year}
                <br />
              </>
            )}
            {/* AC3: vienen ordenadas por fecha, la primera es la entrada al club. */}
            {seasons.length > 0 &&
              `En el club desde el ${formatDate(seasons[0].joined_on)}`}
          </p>
        </div>
      </header>
      <section className="flex flex-col gap-3">
        <h2 className="text-2xl">Trayectoria</h2>
        {seasons.length > 0 ? (
          <TrajectoryTable seasons={seasons} />
        ) : (
          // Pasa si se borró la única categoría en la que estuvo.
          <EmptyState
            title="Sin categorías"
            description="No quedó registrado en ninguna categoría del club."
          />
        )}
      </section>
    </article>
  );
}

function TrajectorySkeleton() {
  return (
    <LoadingRegion className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <SkeletonBlock className="h-5 w-40" />
      <SkeletonBlock className="h-28 w-72 max-w-full" />
      <CardListSkeleton count={3} />
    </LoadingRegion>
  );
}

export default function PlayerTrajectoryPage(props: Props) {
  return (
    <Suspense fallback={<TrajectorySkeleton />}>
      <Trajectory {...props} />
    </Suspense>
  );
}
