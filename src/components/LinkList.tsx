import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icons";

type LinkItem = {
  href: string;
  label: string;
  detail?: string;
  /** Marca junto al nombre (US-305: "En prueba · k de N"). Es parte del texto del link. */
  badge?: ReactNode;
};

// Listado de filas-link (clubes, categorías, jugadores…). min-h-11: fácil de tocar en el celular.
export function LinkList({ items }: { items: LinkItem[] }) {
  return (
    <ul className="border-t-[1.5px] border-foreground">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="flex min-h-15 items-center justify-between gap-3 border-b border-line py-2 text-foreground no-underline hover:bg-tint/50"
          >
            <span className="flex min-w-0 flex-col">
              {item.badge ? (
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{item.label}</span>
                  {item.badge}
                </span>
              ) : (
                <span className="font-semibold">{item.label}</span>
              )}
              {item.detail && (
                <span className="text-sm text-muted">{item.detail}</span>
              )}
            </span>
            <Icon name="right" size={16} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
