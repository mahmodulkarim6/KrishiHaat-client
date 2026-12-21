import { Skeleton } from "@/components/ui/skeleton";

/**
 * Loading UI for every dashboard route (buyer, operator, admin and profile).
 * It renders inside the dashboard layout, so the sidebar and top bar stay
 * interactive while the next page's content loads.
 */
export default function DashboardLoading() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading dashboard...</span>

      {/* Page header */}
      <div
        aria-hidden="true"
        className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div className="min-w-0">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-3 h-8 w-56 max-w-full sm:h-9 sm:w-72" />
          <Skeleton className="mt-3 h-3.5 w-full max-w-xl" />
          <Skeleton className="mt-2 h-3.5 w-2/3 max-w-md" />
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-32 rounded-full" />
        </div>
      </div>

      {/* Stat cards */}
      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm"
          >
            <span className="absolute top-0 left-0 h-full w-1 bg-muted" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-3 h-8 w-28" />
                <Skeleton className="mt-3 h-3 w-32 max-w-full" />
              </div>
              <Skeleton className="size-11 shrink-0 rounded-2xl" />
            </div>
          </div>
        ))}
      </div>

      {/* Main content + side column */}
      <div
        aria-hidden="true"
        className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
      >
        <div className="min-w-0 space-y-6">
          {/* List / table panel */}
          <div className="rounded-2xl border border-border bg-card shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div className="space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3 w-56 max-w-full" />
              </div>
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
            <div className="space-y-3.5 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="size-9 shrink-0 rounded-xl" />
                  <Skeleton className="h-3.5 flex-1" />
                  <Skeleton className="hidden h-3.5 w-24 sm:block" />
                  <Skeleton className="h-3.5 w-16" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              ))}
            </div>
          </div>

          {/* Chart panel */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="space-y-2">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-3 w-64 max-w-full" />
            </div>
            <div className="mt-6 flex h-48 items-end gap-3 sm:gap-4">
              {[42, 68, 54, 82, 60, 90, 48, 72].map((height, i) => (
                <Skeleton
                  key={i}
                  className="flex-1 rounded-t-lg"
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <Skeleton className="h-3 w-24" />
            <div className="mt-4 space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="size-10 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-4/5" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <Skeleton className="h-3 w-28" />
            <div className="mt-4 space-y-3">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-11/12" />
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="mt-4 h-10 w-full rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
