export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-[9px] bg-warning-tint px-3 py-2 font-semibold text-danger"
    >
      {message}
    </p>
  );
}
