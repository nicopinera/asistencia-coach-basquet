import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { DeleteButton } from "@/components/DeleteButton";
import { NameForm } from "@/components/NameForm";
import {
  FieldSkeleton,
  LoadingRegion,
  SkeletonBlock,
} from "@/components/Skeleton";
import { getCategory } from "@/data/categories";
import { deleteCategory, renameCategory } from "@/data/categories-actions";
import { getClub } from "@/data/clubs";
import { CategoryTabs, CategoryTabsPlaceholder } from "./category-tabs";

type Props = LayoutProps<"/clubes/[clubId]/categorias/[categoryId]">;
type Params = Props["params"];

// Categoría y club a la vez (los dos ids salen de la URL). getCategory/getClub usan cache():
// el encabezado, la configuración y la página comparten una sola consulta por request.
async function loadCategoryAndClub(params: Params) {
  const { clubId, categoryId } = await params;
  const [category, club] = await Promise.all([
    getCategory(categoryId),
    getClub(clubId),
  ]);
  // También 404 si la categoría existe pero la URL la pone bajo otro club.
  if (!category || category.club_id !== clubId || !club) notFound();
  return { category, club };
}

// Migas y título. Leen la URL y la base: van dentro de <Suspense>.
async function CategoryHeader({ params }: { params: Params }) {
  const { category, club } = await loadCategoryAndClub(params);
  const clubHref = `/clubes/${club.id}?temporada=${category.season_year}`;

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Clubes", href: "/clubes" },
          { label: club.name, href: clubHref },
          { label: `${category.name} · ${category.season_year}` },
        ]}
      />
      <h1 className="text-4xl">{category.name}</h1>
    </>
  );
}

function CategoryHeaderSkeleton() {
  return (
    <LoadingRegion className="flex flex-col gap-6">
      <SkeletonBlock className="h-5 w-56 max-w-full" />
      <SkeletonBlock className="h-10 w-48 max-w-full" />
    </LoadingRegion>
  );
}

// Las pestañas sólo necesitan los ids de la URL, no la base: aparecen sin esperar consultas.
async function Tabs({ params }: { params: Params }) {
  const { clubId, categoryId } = await params;
  return (
    <CategoryTabs basePath={`/clubes/${clubId}/categorias/${categoryId}`} />
  );
}

// Contenido del plegado "Configuración": necesita la categoría.
async function CategorySettings({ params }: { params: Params }) {
  const { category } = await loadCategoryAndClub(params);
  return (
    <div className="mt-4 flex flex-col gap-4">
      {/* key: al cambiar el nombre, el form se recrea con el valor nuevo. */}
      <NameForm
        key={category.name}
        action={renameCategory.bind(null, category.id)}
        id="category-rename"
        label="Nombre de la categoría"
        defaultValue={category.name}
        submitLabel="Renombrar"
        pendingLabel="Guardando…"
        variant="secondary"
      />
      <DeleteButton
        action={deleteCategory.bind(null, category.id)}
        name={category.name}
        triggerLabel="Eliminar categoría"
        title={`Eliminar ${category.name}`}
        description="Se borran la categoría y todo lo que tenga cargado. No se puede deshacer."
      />
    </div>
  );
}

// Encabezado común a las 4 pestañas. Cada parte que lee la URL o la base tiene su <Suspense>
// con fallback: el esqueleto entra en el shell prefetcheado y se ve al instante al navegar.
export default function CategoryLayout({ params, children }: Props) {
  return (
    <>
      <Suspense fallback={<CategoryHeaderSkeleton />}>
        <CategoryHeader params={params} />
      </Suspense>
      <Suspense fallback={<CategoryTabsPlaceholder />}>
        <Tabs params={params} />
      </Suspense>

      {/* Plegado: se usa poco y no tiene que tapar la grilla. */}
      <details className="rounded-lg border border-line-strong bg-surface p-4">
        <summary className="cursor-pointer font-semibold">
          Configuración de la categoría
        </summary>
        <Suspense
          fallback={
            <LoadingRegion className="mt-4 flex flex-col gap-4">
              <FieldSkeleton />
            </LoadingRegion>
          }
        >
          <CategorySettings params={params} />
        </Suspense>
      </details>
      {children}
    </>
  );
}
