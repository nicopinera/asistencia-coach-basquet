import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddPlayerSheet } from "@/components/AddPlayerSheet";
import { AttendanceList } from "@/components/AttendanceList";
import { DateForm } from "@/components/DateForm";
import { DeleteButton } from "@/components/DeleteButton";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icons";
import { SessionPlanForm } from "@/components/SessionPlanForm";
import {
  CardListSkeleton,
  LoadingRegion,
  SkeletonBlock,
} from "@/components/Skeleton";
import { getMonthGrid, getSessionAttendance } from "@/data/attendances";
import { saveSessionAttendance } from "@/data/attendances-actions";
import { getCategory } from "@/data/categories";
import { createPlayer } from "@/data/players-actions";
import { getSession } from "@/data/sessions";
import {
  deleteSession,
  updateSessionDate,
  updateSessionPlan,
} from "@/data/sessions-actions";
import { historyBefore, type GridSession } from "@/domain/grid";
import { dayOfMonth, monthName, weekday } from "@/domain/months";
import { formatDate } from "@/domain/players";
import { todayInArgentina } from "@/domain/season";

type Props =
  PageProps<"/clubes/[clubId]/categorias/[categoryId]/clases/[sessionId]">;

// Flecha a la clase de al lado; sin clase queda el hueco, para que el título no se mueva.
function SessionArrow({
  icon,
  label,
  basePath,
  session,
}: {
  icon: "left" | "right";
  label: string;
  basePath: string;
  session: GridSession | undefined;
}) {
  if (!session) return <span className="size-11 shrink-0" />;
  return (
    <Link
      href={`${basePath}/clases/${session.id}`}
      aria-label={`${label}, ${formatDate(session.held_on)}`}
      className="flex size-11 shrink-0 items-center justify-center text-foreground"
    >
      <Icon name={icon} />
    </Link>
  );
}

// Lee la URL y la base (datos del request): va dentro de <Suspense>.
async function SessionAttendance({ params }: Pick<Props, "params">) {
  const { clubId, categoryId, sessionId } = await params;
  // 404 también si la URL junta una clase con una categoría o un club que no son los suyos.
  // Los dos ids salen de la URL: clase y categoría a la vez (getCategory comparte la consulta
  // con el layout por cache()).
  const [session, category] = await Promise.all([
    getSession(sessionId),
    getCategory(categoryId),
  ]);
  if (!session || session.category_id !== categoryId) notFound();
  if (!category || category.club_id !== clubId) notFound();

  const month = session.held_on.slice(0, 7);
  const [rows, grid] = await Promise.all([
    getSessionAttendance(session),
    getMonthGrid(category.id, month),
  ]);
  const date = formatDate(session.held_on);
  const basePath = `/clubes/${clubId}/categorias/${categoryId}`;
  const monthHref = `${basePath}?mes=${month}`;
  const index = grid.sessions.findIndex((s) => s.id === session.id);
  const day = `${weekday(session.held_on, "short")} ${dayOfMonth(session.held_on)}`;
  const addPlayer = (
    <AddPlayerSheet
      action={createPlayer.bind(null, category.id)}
      heldOn={session.held_on}
    />
  );

  return (
    <>
      <section className="mx-auto flex w-full max-w-xl flex-col gap-3">
        <header className="-ml-3 flex items-center gap-1">
          <SessionArrow
            icon="left"
            label="Clase anterior"
            basePath={basePath}
            session={grid.sessions[index - 1]}
          />
          <div className="min-w-0">
            <h1 className="text-xl font-bold first-letter:uppercase">
              {weekday(session.held_on)} {dayOfMonth(session.held_on)}
            </h1>
            <p className="truncate text-sm text-muted">
              {category.name} · {monthName(month)}
            </p>
          </div>
          <SessionArrow
            icon="right"
            label="Clase siguiente"
            basePath={basePath}
            session={grid.sessions[index + 1]}
          />
          <Link
            href={monthHref}
            className="ml-auto flex min-h-11 items-center whitespace-nowrap font-semibold"
          >
            Ver mes
          </Link>
        </header>
        {/* US-306: arriba de la asistencia, para leerlo en la cancha. */}
        <SessionPlanForm
          action={updateSessionPlan.bind(null, category.id, session.id)}
          plan={session.plan}
        />
        {rows.length === 0 ? (
          <EmptyState
            title="No hay jugadores en la categoría ese día"
            description="Agregá al primero para tomar asistencia."
          >
            {addPlayer}
          </EmptyState>
        ) : (
          // key: al pasar a otra clase con las flechas, los toques sin guardar no se arrastran.
          <AttendanceList
            key={session.id}
            rows={rows}
            action={saveSessionAttendance.bind(null, session.id)}
            history={historyBefore(grid, session.id)}
            newPlayerIds={grid.rows
              .filter((row) => row.isNew)
              .map((row) => row.player.id)}
            dayLabel={session.held_on === todayInArgentina() ? "Hoy" : day}
            monthHref={monthHref}
            addPlayer={addPlayer}
          />
        )}
      </section>

      {/* US-301 AC3: se usa poco; plegado para no tapar la lista. */}
      <details className="mx-auto w-full max-w-xl border-t border-line pt-3">
        <summary className="min-h-11 cursor-pointer content-center font-semibold">
          Cambiar fecha o eliminar la clase
        </summary>
        <div className="mt-4 flex flex-col gap-4">
          <DateForm
            action={updateSessionDate.bind(null, category.id, session.id)}
            id="held-on"
            name="held_on"
            label="Fecha de la clase"
            defaultValue={session.held_on}
            min={`${category.season_year}-01-01`}
            max={`${category.season_year}-12-31`}
            submitLabel="Guardar fecha"
            pendingLabel="Guardando…"
            variant="secondary"
          />
          <DeleteButton
            action={deleteSession.bind(null, category.id, session.id)}
            triggerLabel="Eliminar clase"
            title={`Eliminar la clase del ${date}`}
            description="Se borran la clase y la asistencia que tenga cargada. No se puede deshacer."
          />
        </div>
      </details>
    </>
  );
}

// Forma de la toma de asistencia (volver, título, plan y lista) mientras llegan los datos.
function SessionAttendanceSkeleton() {
  return (
    <LoadingRegion className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <SkeletonBlock className="h-5 w-40" />
      <SkeletonBlock className="h-8 w-56 max-w-full" />
      <SkeletonBlock className="h-24 w-full rounded-lg" />
      <CardListSkeleton count={6} />
    </LoadingRegion>
  );
}

export default function SessionAttendancePage({ params }: Props) {
  return (
    <Suspense fallback={<SessionAttendanceSkeleton />}>
      <SessionAttendance params={params} />
    </Suspense>
  );
}
