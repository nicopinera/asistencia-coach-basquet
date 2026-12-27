// Pelota de básquet: decorativa, el dato o el nombre de la app va siempre al lado en texto.
export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      strokeWidth="1.7"
      aria-hidden="true"
      className="shrink-0 fill-ball stroke-foreground"
    >
      <circle cx="12" cy="12" r="10.5" />
      <path
        fill="none"
        d="M1.5 12h21M12 1.5v21M5 4.6c3.2 3.4 3.2 11.4 0 14.8M19 4.6c-3.2 3.4-3.2 11.4 0 14.8"
      />
    </svg>
  );
}
