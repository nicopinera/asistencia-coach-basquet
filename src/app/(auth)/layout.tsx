import Link from "next/link";
import { Logo } from "@/components/Logo";

// Banda con el nombre de la app arriba de login, registro y recuperación (estilo "Cancha").
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div className="bg-accent pb-6 pt-12 text-white">
        <div className="mx-auto flex w-full max-w-sm flex-col gap-2 px-6">
          <Logo size={36} />
          <p className="text-3xl font-semibold leading-none tracking-tight">
            Asistencia a
            <br />
            Entrenamientos
          </p>
          <Link href="/guia" className="text-sm text-white">
            ¿Cómo se usa? Mirá la guía
          </Link>
        </div>
      </div>
      {children}
    </>
  );
}
