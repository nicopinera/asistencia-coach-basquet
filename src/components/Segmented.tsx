import Link from "next/link";

/** Selector de una opción entre pocas. Son links: la elección queda en la URL. */
export function Segmented({
  label,
  options,
}: {
  label: string;
  options: { href: string; label: string; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="max-w-full self-start overflow-x-auto">
      <ul className="flex rounded-[11px] bg-track p-[3px]">
        {options.map((option) => (
          <li key={option.href}>
            <Link
              href={option.href}
              scroll={false}
              aria-current={option.active ? "true" : undefined}
              className={`flex min-h-11 items-center whitespace-nowrap rounded-lg px-3.5 font-semibold no-underline ${
                option.active
                  ? "bg-surface text-foreground shadow-sm"
                  : "text-muted"
              }`}
            >
              {option.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
