import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-foreground text-white hover:bg-black hover:text-white",
  secondary:
    "border-[1.5px] border-line-strong bg-surface text-foreground hover:bg-track hover:text-foreground",
  danger:
    "border-[1.5px] border-danger bg-surface text-danger hover:bg-danger hover:text-white",
  // Para el fondo petróleo de las portadas.
  onAccent: "bg-white text-foreground hover:bg-tint hover:text-foreground",
  onDark:
    "border-[1.5px] border-white/60 text-white hover:bg-white/10 hover:text-white",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof VARIANTS;
};

// min-h-12 = 48 px: cómodo para tocar con el dedo (el mínimo es 44).
// Exportada para dar estilo de botón a un <Link> (navegar no es trabajo de un <button>).
export function buttonClasses(variant: keyof typeof VARIANTS = "primary") {
  return `inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] px-5 font-semibold no-underline disabled:pointer-events-none disabled:opacity-45 ${VARIANTS[variant]}`;
}

// Recibe todo lo que acepta un <button> (type, disabled, onClick…) y lo pasa con {...rest}.
export function Button({
  variant = "primary",
  className = "",
  ...rest
}: ButtonProps) {
  return (
    <button className={`${buttonClasses(variant)} ${className}`} {...rest} />
  );
}
