import type { ReactNode } from "react";

// Placeholders para los fallback de <Suspense>: se ven al instante al navegar mientras llegan los
// datos. motion-reduce: sin parpadeo para quien pidió menos movimiento en el sistema.

/** Un bloque gris que "late". Decorativo: el lector de pantalla oye sólo el "Cargando…". */
export function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-line motion-reduce:animate-none ${className}`}
    />
  );
}

/** Envuelve un esqueleto: anuncia "Cargando…" y esconde el dibujo al lector de pantalla. */
export function LoadingRegion({
  label = "Cargando…",
  className,
  children,
}: {
  label?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="contents">
        {children}
      </div>
    </div>
  );
}

/** Lista de tarjetas como LinkList: nombre y detalle. */
export function CardListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <ul className="flex flex-col gap-2">
      {Array.from({ length: count }, (_, i) => (
        <li
          key={i}
          className="flex min-h-11 flex-col justify-center gap-2 rounded-lg border border-line bg-surface px-4 py-3"
        >
          <SkeletonBlock className="h-4 w-40" />
          <SkeletonBlock className="h-3 w-56 max-w-full" />
        </li>
      ))}
    </ul>
  );
}

/** Un campo de formulario: etiqueta y caja. */
export function FieldSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonBlock className="h-4 w-32" />
      <SkeletonBlock className="h-11 w-full" />
    </div>
  );
}
