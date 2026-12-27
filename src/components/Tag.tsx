import type { ReactNode } from "react";

const TONES = {
  info: "bg-tint text-accent",
  neutral: "bg-track text-[#4d565b]",
  warning: "bg-warning-tint text-warning",
};

/** Marca corta junto a un nombre: "Nuevo", "Baja", "Sin apto". */
export function Tag({
  tone = "info",
  id,
  children,
}: {
  tone?: keyof typeof TONES;
  id?: string;
  children: ReactNode;
}) {
  return (
    <span
      id={id}
      className={`self-start whitespace-nowrap rounded-[5px] px-1.5 py-px text-[13px] font-normal ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
