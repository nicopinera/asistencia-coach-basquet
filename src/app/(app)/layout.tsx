import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { signOut } from "@/data/auth";
import { getCurrentUserEmail } from "@/data/user";

// Lee la sesión (dato del request): va dentro de <Suspense> para que el resto se prerenderice.
async function UserEmail() {
  const email = await getCurrentUserEmail();
  return (
    <span
      className="min-w-0 truncate text-sm text-muted max-sm:hidden"
      title={email ?? ""}
    >
      {email}
    </span>
  );
}

// Envuelve todas las páginas privadas. No chequea permisos: no se re-renderiza al navegar
// entre páginas hermanas. Eso lo hace proxy.ts en cada request.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* print:hidden: los reportes se imprimen sin la barra de la app. */}
      <header className="border-b border-line print:hidden">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-4 px-5 py-1.5">
          <Link
            href="/clubes"
            className="flex min-h-11 shrink-0 items-center gap-2 text-[17px] font-bold text-foreground no-underline"
          >
            <Logo />
            Asistencia
          </Link>
          <div className="ml-auto flex min-w-0 items-center gap-4 text-sm">
            <Suspense>
              <UserEmail />
            </Suspense>
            <Link href="/guia" className="flex min-h-11 items-center">
              Guía
            </Link>
            <form action={signOut} className="shrink-0">
              <button
                type="submit"
                className="min-h-11 cursor-pointer font-semibold"
              >
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-7 px-5 py-6 sm:py-8 print:max-w-none print:gap-0 print:p-0">
        {children}
      </main>
    </>
  );
}
