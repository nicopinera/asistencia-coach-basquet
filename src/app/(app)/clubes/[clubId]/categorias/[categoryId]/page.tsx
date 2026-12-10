import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { buttonClasses } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { MonthGrid } from "@/components/MonthGrid";
import { MonthPicker } from "@/components/MonthPicker";
import { getMonthGrid } from "@/data/attendances";
import { getCategory } from "@/data/categories";
import { parseMonth } from "@/domain/months";
import { todayInArgentina } from "@/domain/season";

type Props = PageProps<"/clubes/[clubId]/categorias/[categoryId]">;

// US-303: grilla del mes. Lee la URL y la base (datos del request): va dentro de <Suspense>.
async function Grid({ params, searchParams }: Props) {
  const { clubId, categoryId } = await params;
  const { mes } = await searchParams;

  // El layout ya da 404 en estos casos, pero la página se renderiza en paralelo con él.
  const category = await getCategory(categoryId);
  if (!category || category.club_id !== clubId) notFound();

  const month = parseMonth(mes, category.season_year, todayInArgentina());
  const grid = await getMonthGrid(category.id, month);
  const basePath = `/clubes/${clubId}/categorias/${categoryId}`;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl">Asistencia del mes</h2>
      <MonthPicker
        basePath={basePath}
        month={month}
        seasonYear={category.season_year}
      />
      {grid.sessions.length === 0 ? (
        <EmptyState
          title="No hay clases este mes"
          description="Cargá las clases del mes para ver la grilla."
        >
          <Link
            href={`${basePath}/clases?mes=${month}`}
            className={buttonClasses("secondary")}
          >
            Ir a Clases
          </Link>
        </EmptyState>
      ) : grid.rows.length === 0 ? (
        <EmptyState
          title="No hay jugadores este mes"
          description="Dá de alta a los jugadores para ver su asistencia."
        >
          <Link
            href={`${basePath}/jugadores`}
            className={buttonClasses("secondary")}
          >
            Ir a Jugadores
          </Link>
        </EmptyState>
      ) : (
        <>
          <MonthGrid grid={grid} clubId={clubId} categoryId={categoryId} />
          <p className="text-sm text-muted">
            Tocá el día de una clase para tomar o corregir la asistencia.
          </p>
        </>
      )}
    </section>
  );
}

export default function CategoryGridPage({ params, searchParams }: Props) {
  return (
    <Suspense>
      <Grid params={params} searchParams={searchParams} />
    </Suspense>
  );
}
