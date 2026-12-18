import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function BatchCardSkeleton() {
  return (
    <Card className="flex h-full flex-col gap-0 p-0">
      <Skeleton className="aspect-[16/10] w-full rounded-none rounded-t-xl" />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-3/4" />
        <div className="flex gap-3">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3.5 w-20" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="flex items-center justify-between border-t border-dashed border-border pt-3">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-3.5 w-16" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 flex-1 rounded-xl" />
          <Skeleton className="h-9 flex-1 rounded-xl" />
        </div>
      </div>
    </Card>
  );
}

export function BatchGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <BatchCardSkeleton key={i} />
      ))}
    </div>
  );
}
