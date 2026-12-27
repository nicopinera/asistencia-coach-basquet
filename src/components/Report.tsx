import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { PrintButton } from "@/components/PrintButton";

/** Vista previa de un informe: la barra no se imprime; las hojas sí. */
export function Report({
  backHref,
  orientation,
  children,
}: {
  backHref: string;
  orientation: "landscape" | "portrait";
  children: ReactNode;
}) {
  return (
    <>
      {/* margin 0: el margen lo pone la hoja, y Chrome no agrega la dirección y la fecha. */}
      <style>{`@page { size: A4 ${orientation}; margin: 0; }`}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={backHref}
          className="-ml-3 flex min-h-11 items-center gap-1 pr-3 font-semibold"
        >
          <Icon name="left" />
          Volver
        </Link>
        <PrintButton />
      </div>
      <div className="flex flex-col gap-6 overflow-x-auto bg-track p-4 print:block print:overflow-visible print:bg-transparent print:p-0">
        {children}
      </div>
    </>
  );
}

/** Una hoja A4: título, contenido y pie con el número de hoja. */
export function ReportSheet({
  title,
  subtitle,
  page,
  pages,
  date,
  portrait = false,
  children,
}: {
  title: string;
  subtitle: string;
  page: number;
  pages: number;
  /** "dd/mm/aaaa" en que se generó. */
  date: string;
  portrait?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={`sheet shrink-0 ${portrait ? "sheet-portrait" : ""}`}>
      <header className="flex items-end justify-between gap-6 border-b-2 border-foreground pb-2">
        <h1 className="text-[28px]">{title}</h1>
        <span>{subtitle}</span>
      </header>
      {children}
      <footer className="mt-auto flex items-center justify-between text-[13px] text-muted">
        <span className="flex items-center gap-1.5">
          <Logo size={16} />
          Asistencia
        </span>
        <span>{date}</span>
        <span>
          Hoja {page} de {pages}
        </span>
      </footer>
    </section>
  );
}
