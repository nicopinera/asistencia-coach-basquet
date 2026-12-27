"use client"; // usePathname lee la URL en el navegador para marcar la pestaña activa.

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { segment: "", label: "Mes" },
  { segment: "/jugadores", label: "Jugadores" },
  { segment: "/clases", label: "Clases" },
  { segment: "/estadisticas", label: "Estadísticas" },
];

const TAB_CLASSES =
  "flex min-h-11 items-center whitespace-nowrap px-3 max-sm:px-1.5 font-semibold";

// Mismo dibujo que las pestañas, sin links: fallback del <Suspense> mientras llega la URL.
// Así la barra ya está en el shell prefetcheado y no salta cuando aparecen las reales.
export function CategoryTabsPlaceholder() {
  return (
    <nav aria-label="Secciones de la categoría" className="overflow-x-auto">
      <ul className="flex border-b border-line">
        {TABS.map((tab) => (
          <li key={tab.label}>
            <span className={`${TAB_CLASSES} text-muted`}>{tab.label}</span>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function CategoryTabs({ basePath }: { basePath: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Secciones de la categoría" className="overflow-x-auto">
      <ul className="flex border-b border-line">
        {TABS.map((tab) => {
          const href = basePath + tab.segment;
          // Mes sólo en su ruta exacta; las demás también en sus sub-rutas (.../jugadores/<id>).
          const active =
            tab.segment === ""
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={tab.label}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`${TAB_CLASSES} no-underline ${
                  active
                    ? "border-b-2 border-foreground text-foreground"
                    : "text-muted"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
