import type { ReactNode, RefObject } from "react";

/** Panel que sube desde abajo (centrado en escritorio). <dialog> trae foco atrapado y Esc. */
export function Sheet({
  ref,
  titleId,
  title,
  children,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  titleId: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="mx-auto mb-0 mt-auto max-h-[92dvh] w-full max-w-md rounded-t-[18px] bg-surface px-5 pb-5 pt-6 text-foreground backdrop:bg-foreground/45 open:animate-sheet sm:mb-auto sm:rounded-[18px]"
    >
      <div className="flex flex-col gap-4">
        <h2 id={titleId} className="text-2xl">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
