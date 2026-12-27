import { LoadingRegion, SkeletonBlock } from "@/components/Skeleton";

export function SheetSkeleton() {
  return (
    <LoadingRegion label="Preparando el informe…" className="flex flex-col">
      <SkeletonBlock className="h-[60vh] w-full" />
    </LoadingRegion>
  );
}
