import { BatchGridSkeleton } from "@/components/batch-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Route-group loading UI for every public page (home, batches, about,
 * AI assistant, payment results). The `(public)` layout keeps the real site
 * header and footer mounted; only the page body swaps to this placeholder.
 * `/batches/[id]` keeps its more specific product-detail skeleton.
 */
export default function PublicLoading() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading page...</span>

      {/* Hero band */}
      <section
        aria-hidden="true"
        className="relative overflow-hidden border-b border-border/70 bg-gradient-to-br from-[#f3ead6] via-background to-[#e7f0e2] dark:from-[#1c2c1f] dark:via-background dark:to-[#16261c]"
      >
        <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-60" />
        <div className="container-shell relative grid items-center gap-10 py-12 sm:py-14 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:py-16">
          <div>
            <Skeleton className="h-7 w-40 rounded-full" />
            <div className="mt-5 space-y-2.5">
              <Skeleton className="h-10 w-full max-w-xl sm:h-12" />
              <Skeleton className="h-10 w-4/5 max-w-lg sm:h-12" />
            </div>
            <div className="mt-5 space-y-2">
              <Skeleton className="h-3.5 w-full max-w-lg" />
              <Skeleton className="h-3.5 w-11/12 max-w-md" />
              <Skeleton className="h-3.5 w-3/5 max-w-sm" />
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Skeleton className="h-11 w-36 rounded-full" />
              <Skeleton className="h-11 w-32 rounded-full" />
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3.5 w-24" />
            </div>
          </div>
          <div className="hidden lg:block">
            <Skeleton className="aspect-[4/3] w-full rounded-[2rem]" />
          </div>
        </div>
      </section>

      {/* Listing / content section */}
      <section aria-hidden="true" className="container-shell py-10 sm:py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2.5">
            <Skeleton className="h-6 w-32 rounded-full" />
            <Skeleton className="h-8 w-64 max-w-full sm:w-80" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
          </div>
          <Skeleton className="h-11 w-full rounded-xl sm:w-72" />
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-24 rounded-full" />
          ))}
        </div>

        <div className="mt-8">
          <BatchGridSkeleton count={6} />
        </div>
      </section>
    </div>
  );
}
