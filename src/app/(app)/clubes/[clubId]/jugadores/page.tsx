import Form from "next/form";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Input } from "@/components/Input";
import { LinkList } from "@/components/LinkList";
import {
  CardListSkeleton,
  FieldSkeleton,
  LoadingRegion,
  SkeletonBlock,
} from "@/components/Skeleton";
import { getClub } from "@/data/clubs";
import { searchClubPlayers } from "@/data/players";
import { currentSeasonYear } from "@/domain/season";

type Props = PageProps<"/clubes/[clubId]/jugadores">;

// Lee la URL y la base (datos del request): va dentro de <Suspense>.
async function ClubPlayers({ params, searchParams }: Props) {
  const { clubId } = await params;
  const { q } = await searchParams;
  // ?q=a&q=b llega como lista: se ignora.
  const query = typeof q === "string" ? q.trim() : "";

  // Primero el club: con un id inválido, la búsqueda lanzaría 22P02 en vez de dar 404.
  const club = await getClub(clubId);
  if (!club) notFound();
  const players = await searchClubPlayers(club.id, currentSeasonYear(), query);
  const path = `/clubes/${club.id}/jugadores`;

  return (
    <>
      <div className="flex flex-col gap-1">
        <Breadcrumbs
          items={[
            { label: "Clubes", href: "/clubes" },
            { label: club.name, href: `/clubes/${club.id}` },
            { label: "Jugadores" },
          ]}
        />
        <h1 className="text-4xl">Jugadores del club</h1>
      </div>
      {/* GET: la búsqueda queda en la URL (?q=), como la temporada y el mes. */}
      <Form action={path} className="flex max-w-xl items-end gap-2.5">
        <div className="min-w-0 flex-1">
          {/* key: al cambiar la búsqueda desde la URL (Atrás), el campo se recrea. */}
          <Input
            key={query}
            id="player-search"
            name="q"
            type="search"
            label="Buscar por apellido"
            defaultValue={query}
          />
        </div>
        <Button type="submit">Buscar</Button>
      </Form>
      {players.length > 0 ? (
        <LinkList
          items={players.map((player) => ({
            href: `${path}/${player.id}`,
            label: `${player.last_name}, ${player.first_name}`,
            detail: player.categories.join(", ") || "Sin categoría este año",
          }))}
        />
      ) : query ? (
        <EmptyState
          title="No encontramos a nadie"
          description={`Ningún apellido del club contiene “${query}”. Probá con menos letras.`}
        />
      ) : (
        <EmptyState
          title="Todavía no hay jugadores"
          description="Entrá a una categoría del club y agregá el primero en la pestaña Jugadores."
        />
      )}
    </>
  );
}

function ClubPlayersSkeleton() {
  return (
    <LoadingRegion className="flex flex-col gap-6">
      <SkeletonBlock className="h-10 w-72 max-w-full" />
      <FieldSkeleton />
      <CardListSkeleton count={6} />
    </LoadingRegion>
  );
}

export default function ClubPlayersPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<ClubPlayersSkeleton />}>
      <ClubPlayers params={params} searchParams={searchParams} />
    </Suspense>
  );
}
