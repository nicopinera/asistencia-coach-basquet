// @vitest-environment happy-dom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import {
  CardListSkeleton,
  LoadingRegion,
  SkeletonBlock,
} from "@/components/Skeleton";

afterEach(cleanup);

describe("Skeleton", () => {
  test("LoadingRegion anuncia 'Cargando…' y esconde el dibujo al lector de pantalla", () => {
    render(
      <LoadingRegion>
        <h2>Plantel</h2>
        <CardListSkeleton count={3} />
      </LoadingRegion>,
    );

    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("Cargando…").className).toContain("sr-only");
    // Lo visual no se anuncia: ni el título ni la lista quedan accesibles.
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
    expect(status.querySelectorAll("li")).toHaveLength(3);
  });

  test("LoadingRegion acepta otra etiqueta", () => {
    render(<LoadingRegion label="Cargando plantel…" />);
    expect(screen.getByRole("status").textContent).toBe("Cargando plantel…");
  });

  test("SkeletonBlock es decorativo y respeta reducir movimiento", () => {
    const { container } = render(<SkeletonBlock className="h-4 w-40" />);
    const block = container.firstElementChild!;
    expect(block.getAttribute("aria-hidden")).toBe("true");
    expect(block.className).toContain("animate-pulse");
    expect(block.className).toContain("motion-reduce:animate-none");
    expect(block.className).toContain("h-4 w-40");
  });
});
