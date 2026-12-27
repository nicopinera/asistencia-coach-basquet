/** Un número grande con su explicación debajo. */
export function BigNumber({ value, label }: { value: string; label: string }) {
  return (
    <p className="flex flex-col">
      <strong className="text-7xl font-semibold leading-none tracking-[-0.045em] text-accent">
        {value}
      </strong>
      <span className="mt-1 text-muted">{label}</span>
    </p>
  );
}

/** Fila de números chicos: [valor, etiqueta]. */
export function Kpis({ items }: { items: [number, string][] }) {
  return (
    <dl className="flex flex-wrap gap-x-9 gap-y-3">
      {items.map(([value, label]) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="text-2xl font-semibold leading-tight">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Los números del mes de una categoría, en palabras. */
export function monthKpis(month: {
  active: number;
  new: number;
  on_trial: number;
  left_count: number;
}): [number, string][] {
  const items: [number, string][] = [
    [month.active, month.active === 1 ? "activo" : "activos"],
    [month.new, month.new === 1 ? "nuevo" : "nuevos"],
    [month.left_count, month.left_count === 1 ? "dejó" : "dejaron"],
  ];
  if (month.on_trial > 0) items.push([month.on_trial, "en prueba"]);
  return items;
}
