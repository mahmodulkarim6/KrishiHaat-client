"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarDays,
  Eye,
  ExternalLink,
  MapPin,
  RefreshCw,
  Search,
  Store,
  Wheat,
  X,
} from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { BatchStatusBadge } from "@/components/status-badge";
import { PageHeader, Panel, TableSkeleton } from "@/components/dashboard/ui";
import { useAsyncData } from "@/components/dashboard/use-dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import {
  BATCH_STATUSES,
  formatBDT,
  formatDate,
  formatNumber,
} from "@/lib/constants";
import type { Batch, BatchStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | BatchStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All Batches" },
  ...BATCH_STATUSES.map((status) => ({
    value: status as StatusFilter,
    label: status.charAt(0).toUpperCase() + status.slice(1),
  })),
];

export default function AdminBatchesPage() {
  const { data, loading, error, reload } = useAsyncData<Batch[]>(
    () => apiFetch<Batch[]>("/admin/batches"),
    []
  );

  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [search, setSearch] = React.useState("");

  const batches = React.useMemo(() => data ?? [], [data]);

  const counts = React.useMemo(() => {
    const map: Record<string, number> = { all: batches.length };
    BATCH_STATUSES.forEach((status) => {
      map[status] = batches.filter((batch) => batch.status === status).length;
    });
    return map;
  }, [batches]);

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    return batches.filter((batch) => {
      if (statusFilter !== "all" && batch.status !== statusFilter) return false;
      if (!term) return true;
      return `${batch.title} ${batch.cropName} ${batch.operatorName} ${batch.operatorEmail} ${batch.farmName} ${batch.district}`
        .toLowerCase()
        .includes(term);
    });
  }, [batches, statusFilter, search]);

  return (
    <div>
      <PageHeader
        eyebrow="Admin Dashboard"
        title="All Harvest Batches"
        description="A read-only view of every harvest batch on KrishiHaat. Operators manage their own batches — admins can inspect and filter them here."
        actions={
          <Button variant="outline" onClick={reload} disabled={loading} className="rounded-full">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      <Panel className="overflow-hidden">
        {/* Filter bar */}
        <div className="flex flex-col gap-3 border-b border-border bg-muted/25 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                      : "bg-background text-muted-foreground ring-1 ring-border hover:text-foreground"
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-px text-[0.65rem] font-bold",
                      active
                        ? "bg-white/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {counts[tab.value] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search batch, farm, crop, district..."
              aria-label="Search batches"
              className="h-10 rounded-xl bg-background pr-9 pl-10 text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : error ? (
          <div className="p-5">
            <EmptyState
              icon={<Wheat className="size-6" />}
              title="Could not load batches"
              description={error}
              action={
                <Button variant="outline" onClick={reload} className="rounded-full">
                  Try again
                </Button>
              }
              className="border-0 bg-transparent py-8 shadow-none"
            />
          </div>
        ) : batches.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Wheat className="size-6" />}
              title="No harvest batches have been listed yet"
              description="Once verified operators publish their harvests, every batch will show up here for monitoring."
              className="border-0 bg-transparent py-10 shadow-none"
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Wheat className="size-6" />}
              title="No batches match your filters"
              description="Try a different status tab or clear your search term."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                  }}
                  className="rounded-full"
                >
                  Clear filters
                </Button>
              }
              className="border-0 bg-transparent py-10 shadow-none"
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Batch</TableHead>
                    <TableHead>Operator</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Sold / Total</TableHead>
                    <TableHead>Harvest</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Listed</TableHead>
                    <TableHead className="pr-5 text-right">View</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((batch) => {
                    const soldKg = Math.max(
                      0,
                      batch.soldKg ?? batch.totalKg - batch.availableKg
                    );
                    return (
                      <TableRow key={batch._id} className="align-middle">
                        <TableCell className="max-w-[17rem] py-3.5 pl-5">
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={batch.image}
                              alt={batch.title}
                              className="size-12 shrink-0 rounded-xl bg-muted object-cover"
                            />
                            <div className="min-w-0">
                              <p className="line-clamp-1 font-semibold text-foreground">
                                {batch.title}
                              </p>
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                <span>{batch.cropName}</span>
                                <span>·</span>
                                <MapPin className="size-3" />
                                {batch.district}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[13rem]">
                          <p className="flex items-center gap-1.5 truncate text-sm font-medium text-foreground">
                            <Store className="size-3.5 shrink-0 text-muted-foreground" />
                            <span className="truncate">{batch.farmName || "—"}</span>
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {batch.operatorName} · {batch.operatorEmail}
                          </p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm font-semibold text-foreground">
                          {formatBDT(batch.pricePerKg)}
                          <span className="font-normal text-muted-foreground">/kg</span>
                        </TableCell>
                        <TableCell className="min-w-[8.5rem]">
                          <p className="text-xs font-semibold text-foreground">
                            {formatNumber(soldKg)} / {formatNumber(batch.totalKg)} kg
                          </p>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{
                                width: `${Math.min(
                                  100,
                                  batch.totalKg ? (soldKg / batch.totalKg) * 100 : 0
                                )}%`,
                              }}
                            />
                          </div>
                          <p className="mt-1 text-[0.68rem] text-muted-foreground">
                            {formatNumber(batch.availableKg)} kg available
                          </p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="size-3.5" />
                            {formatDate(batch.harvestDate)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <BatchStatusBadge status={batch.status} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          {formatDate(batch.createdAt)}
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <Button
                            render={<Link href={`/batches/${batch._id}`} />}
                            variant="outline"
                            size="sm"
                            className="rounded-full"
                          >
                            <Eye className="size-3.5" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-border/70 lg:hidden">
              {filtered.map((batch) => {
                const soldKg = Math.max(
                  0,
                  batch.soldKg ?? batch.totalKg - batch.availableKg
                );
                return (
                  <li key={batch._id} className="p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={batch.image}
                        alt={batch.title}
                        className="size-16 shrink-0 rounded-xl bg-muted object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="line-clamp-2 flex-1 text-sm font-semibold text-foreground">
                            {batch.title}
                          </p>
                          <BatchStatusBadge status={batch.status} />
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Store className="size-3" />
                          {batch.farmName} · {batch.operatorName}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3" />
                            {batch.district}
                          </span>
                          <span>{batch.cropName}</span>
                          <span className="font-semibold text-foreground">
                            {formatBDT(batch.pricePerKg)}/kg
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 rounded-xl bg-muted/50 p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">
                          {formatNumber(soldKg)} / {formatNumber(batch.totalKg)} kg sold
                        </span>
                        <span className="text-muted-foreground">
                          {formatNumber(batch.availableKg)} kg left
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-background">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{
                            width: `${Math.min(
                              100,
                              batch.totalKg ? (soldKg / batch.totalKg) * 100 : 0
                            )}%`,
                          }}
                        />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[0.68rem] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="size-3" />
                          Harvest {formatDate(batch.harvestDate)}
                        </span>
                        <span>Listed {formatDate(batch.createdAt)}</span>
                      </div>
                    </div>
                    <Button
                      render={<Link href={`/batches/${batch._id}`} />}
                      variant="outline"
                      size="sm"
                      className="mt-3 w-full rounded-full"
                    >
                      View public batch page
                      <ExternalLink className="size-3.5" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Panel>

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Wheat className="mt-0.5 size-3.5 shrink-0" />
        Admin access to batches is intentionally read-only. Operators control batch
        edits and the Open → Dispatched → Delivered / Cancelled lifecycle from their
        own dashboard.
      </p>
    </div>
  );
}
