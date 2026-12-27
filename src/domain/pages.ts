/** Reparte las filas en hojas: `first` en la primera y `rest` en cada una de las demás. */
export function paginate<T>(rows: T[], first: number, rest = first): T[][] {
  const pages = [rows.slice(0, first)];
  for (let i = first; i < rows.length; i += rest) {
    pages.push(rows.slice(i, i + rest));
  }
  return pages;
}
