"use client";

import { Button } from "@/components/Button";

/** ADR-04: el PDF lo arma el navegador ("Guardar como PDF" en la ventana de impresión). */
export function PrintButton() {
  return (
    <Button type="button" onClick={() => window.print()}>
      Guardar como PDF
    </Button>
  );
}
