"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Leaf,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Wheat,
  X,
} from "lucide-react";

import { BatchCard } from "@/components/batch-card";
import { BatchGridSkeleton } from "@/components/batch-skeleton";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getErrorMessage, publicFetch } from "@/lib/api";
import { CROP_CATEGORIES, DISTRICTS, formatNumber } from "@/lib/constants";
import type { Batch, BatchListResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "harvest-asc", label: "Harvest date: soonest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

const SELECT_CLASS =
  "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40";

function getPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function BatchesExplorer() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";
  const district = searchParams.get("district") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [searchInput, setSearchInput] = React.useState(search);
  const [data, setData] = React.useState<BatchListResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);
  const gridTopRef = React.useRef<HTMLDivElement | null>(null);
  const requestIdRef = React.useRef(0);

  // Keep the input in sync when the URL changes from outside (reset, back/forward).
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSearchInput(search);
  }, [search]);

  const updateParams = React.useCallback(
    (patch: Record<string, string | null>, options: { resetPage?: boolean } = {}) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(patch).forEach(([key, value]) => {
        if (value === null || value === "") next.delete(key);
        else next.set(key, value);
      });
      if (options.resetPage !== false) next.delete("page");
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Debounced search -> URL
  React.useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return;
    const timer = window.setTimeout(() => {
      updateParams({ search: trimmed || null });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [searchInput, search, updateParams]);

  // Fetch from the API whenever the URL query changes.
  React.useEffect(() => {
    const id = ++requestIdRef.current;
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "9");
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (district) params.set("district", district);
    if (sort) params.set("sort", sort);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    publicFetch<BatchListResponse>(`/batches?${params.toString()}`)
      .then((result) => {
        if (requestIdRef.current !== id) return;
        setData(result);
      })
      .catch((err) => {
        if (requestIdRef.current !== id) return;
        setError(getErrorMessage(err));
        setData(null);
      })
      .finally(() => {
        if (requestIdRef.current === id) setLoading(false);
      });
  }, [page, search, category, district, sort, reloadKey]);

  const hasFilters = Boolean(search || category || district || sort !== "newest");

  function resetFilters() {
    setSearchInput("");
    router.push(pathname, { scroll: false });
  }

  function goToPage(nextPage: number) {
    updateParams({ page: nextPage > 1 ? String(nextPage) : null }, { resetPage: false });
    requestAnimationFrame(() => {
      gridTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const batches: Batch[] = data?.batches ?? [];

  return (
    <div className="container-shell py-8 sm:py-10">
      {/* Filters */}
      <div className="rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <form
          className="grid gap-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            updateParams({ search: searchInput.trim() || null });
          }}
        >
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search mango, honey, rice, hilsa..."
              aria-label="Search harvest batches"
              className="h-10 rounded-xl pr-9 pl-10 text-sm"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchInput("")}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <select
            value={category}
            onChange={(event) => updateParams({ category: event.target.value || null })}
            aria-label="Filter by crop category"
            className={SELECT_CLASS}
          >
            <option value="">All categories</option>
            {CROP_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={district}
            onChange={(event) => updateParams({ district: event.target.value || null })}
            aria-label="Filter by district"
            className={SELECT_CLASS}
          >
            <option value="">All districts</option>
            {DISTRICTS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(event) =>
              updateParams({ sort: event.target.value === "newest" ? null : event.target.value })
            }
            aria-label="Sort harvest batches"
            className={SELECT_CLASS}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={resetFilters}
            disabled={!hasFilters && !searchInput}
            className="h-10 rounded-xl px-4"
            title="Reset all filters"
          >
            <RotateCcw className="size-4" />
            <span className="lg:hidden xl:inline">Reset</span>
          </Button>
        </form>

        {/* Active filter chips + count */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-dashed border-border pt-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <SlidersHorizontal className="size-3.5" />
            {loading ? "Loading harvests..." : `${formatNumber(total)} ${total === 1 ? "batch" : "batches"} found`}
          </span>

          {search && (
            <FilterChip label={`Search: "${search}"`} onRemove={() => updateParams({ search: null })} />
          )}
          {category && (
            <FilterChip label={category} onRemove={() => updateParams({ category: null })} />
          )}
          {district && (
            <FilterChip label={district} onRemove={() => updateParams({ district: null })} />
          )}
          {sort !== "newest" && (
            <FilterChip
              label={SORT_OPTIONS.find((o) => o.value === sort)?.label || sort}
              onRemove={() => updateParams({ sort: null })}
            />
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      <div ref={gridTopRef} className="mt-8 scroll-mt-24">
        {loading ? (
          <BatchGridSkeleton count={6} />
        ) : error ? (
          <EmptyState
            icon={<Leaf className="size-7" />}
            title="Could not load harvest batches"
            description={error}
            action={
              <Button onClick={() => setReloadKey((k) => k + 1)} variant="outline" className="rounded-full">
                Try again
              </Button>
            }
          />
        ) : batches.length === 0 ? (
          <EmptyState
            icon={<Wheat className="size-7" />}
            title="No harvest batches match your filters"
            description="Try a different crop, district or search term — or reset the filters to see every open pre-order."
            action={
              <Button onClick={resetFilters} className="rounded-full">
                <RotateCcw className="size-4" />
                Reset filters
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {batches.map((batch, index) => (
              <BatchCard key={batch._id} batch={batch} index={index} />
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {!loading && !error && batches.length > 0 && totalPages > 1 && (
        <nav
          className="mt-10 flex flex-wrap items-center justify-center gap-2"
          aria-label="Pagination"
        >
          <Button
            variant="outline"
            size="lg"
            className="h-10 rounded-xl px-3"
            disabled={page <= 1}
            onClick={() => goToPage(page - 1)}
          >
            <ChevronLeft className="size-4" />
            Previous
          </Button>

          <div className="flex items-center gap-1.5">
            {getPageNumbers(page, totalPages).map((item, index) =>
              item === "ellipsis" ? (
                <span
                  key={`ellipsis-${index}`}
                  className="px-1.5 text-sm text-muted-foreground"
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => goToPage(item)}
                  aria-current={item === page ? "page" : undefined}
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl text-sm font-semibold transition-colors",
                    item === page
                      ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                      : "border border-border bg-card text-foreground hover:bg-muted"
                  )}
                >
                  {item}
                </button>
              )
            )}
          </div>

          <Button
            variant="outline"
            size="lg"
            className="h-10 rounded-xl px-3"
            disabled={page >= totalPages}
            onClick={() => goToPage(page + 1)}
          >
            Next
            <ChevronRight className="size-4" />
          </Button>
        </nav>
      )}
    </div>
  );
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-leaf-soft py-1 pr-1 pl-3 text-xs font-semibold text-primary">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove filter ${label}`}
        className="flex size-4.5 items-center justify-center rounded-full transition-colors hover:bg-primary/15"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}
