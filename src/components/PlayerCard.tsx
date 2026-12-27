function initials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

/** Camiseta con las iniciales. Decorativa. */
export function Jersey({
  firstName,
  lastName,
  size,
}: {
  firstName: string;
  lastName: string;
  size: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M24 6l-3 22c-1 6-5 9-10 10v36h58V38c-5-1-9-4-10-10L56 6H49c-1 9-4 14-9 14S32 15 31 6z"
        className="fill-white stroke-foreground"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <text
        x="40"
        y="60"
        textAnchor="middle"
        fontSize="25"
        fontWeight="700"
        className="fill-foreground"
      >
        {initials(firstName, lastName)}
      </text>
    </svg>
  );
}

/** Figurita brillante: el premio por venir a todas las clases del mes. */
export function PlayerCard({
  firstName,
  lastName,
}: {
  firstName: string;
  lastName: string;
}) {
  return (
    <div className="relative w-28 shrink-0 overflow-hidden rounded-[10px] border-4 border-white shadow-[0_0_0_1px_#cfd6d9,0_4px_12px_rgb(18_24_27/0.16)] transition-transform hover:-translate-y-1.5 hover:-rotate-2 print:[print-color-adjust:exact]">
      <span className="foil" />
      <div className="relative flex flex-col items-center">
        <div className="py-2">
          <Jersey firstName={firstName} lastName={lastName} size={68} />
        </div>
        <p className="w-full bg-foreground px-1.5 pb-1.5 pt-1 text-center text-sm leading-tight text-white">
          <strong className="block truncate font-semibold">{firstName}</strong>
          <span className="block truncate">{lastName}</span>
        </p>
      </div>
    </div>
  );
}
