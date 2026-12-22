"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  BarChart3,
  Clock,
  Hourglass,
  Leaf,
  PackageOpen,
  PieChart as PieChartIcon,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  Sprout,
  TrendingUp,
  Weight,
  Wheat,
} from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { BatchStatusBadge } from "@/components/status-badge";
import {
  ChartEmpty,
  ChartPanel,
  DonutBreakdown,
  HorizontalBars,
  MonthlyBarChart,
  OpenBatchesGrid,
  formatTaka,
  type MonthlyPoint,
} from "@/components/dashboard/charts";
import {
  PageHeader,
  Panel,
  StatCard,
  TableSkeleton,
} from "@/components/dashboard/ui";
import { useAsyncData, useDashboardUser } from "@/components/dashboard/use-dashboard";
import { Button } from "@/components/ui/button";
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
  formatBDT,
  formatDate,
  formatNumber,
} from "@/lib/constants";
import type { AppUser, OperatorDashboardResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

function monthLabel(key: string, fallback: string) {
  const [year, month] = String(key || "").split("-").map(Number);
  if (!year || !month) return fallback;
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function OperatorOverviewPage() {
  const { user } = useDashboardUser();
  const { data, loading, error, reload } = useAsyncData<{
    dashboard: OperatorDashboardResponse;
    profile: AppUser & { isVerified?: boolean };
  }>(async () => {
    const [dashboard, profile] = await Promise.all([
      apiFetch<OperatorDashboardResponse>("/operator/dashboard"),
      apiFetch<AppUser & { isVerified?: boolean }>("/users/profile"),
    ]);
    return { dashboard, profile };
  }, []);

  // Merge the freshest verification state from the DB with the session user.
  const isVerified = Boolean(data?.profile?.isVerified ?? user?.isVerified);
  const farmName = data?.profile?.farmName || user?.farmName || user?.name || "your farm";
  const stats = data?.dashboard.stats;
  const recentBatches = data?.dashboard.recentBatches ?? [];
  const openBatches =
    data?.dashboard.openBatches ?? recentBatches.filter((batch) => batch.status === "open");
  const topBatches = (
    data?.dashboard.topBatches ??
    [...recentBatches]
      .filter((batch) => (batch.soldKg ?? 0) > 0)
      .sort((a, b) => (b.soldKg ?? 0) - (a.soldKg ?? 0))
  ).slice(0, 6);

  const monthlyRevenuePoints = React.useMemo<MonthlyPoint[]>(
    () =>
      (data?.dashboard.charts?.monthlyRevenue ?? []).map((row) => ({
        label: row.label,
        value: row.revenue,
        highlight: row.isCurrent,
        title: monthLabel(row.key, row.label),
        sub: `${formatNumber(row.transactions)} valid payment${row.transactions === 1 ? "" : "s"}`,
      })),
    [data]
  );

  const revenueByCrop = React.useMemo(
    () =>
      (data?.dashboard.charts?.revenueByCrop ?? []).map((row) => ({
        name: row.crop || "Other",
        value: row.revenue,
      })),
    [data]
  );

  const totalMonthlyRevenue = monthlyRevenuePoints.reduce((sum, row) => sum + row.value, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Operator Overview"
        title={`Welcome back, ${farmName}`}
        description="Track your harvest batches, sold kilograms and revenue from valid payments."
        actions={
          <>
            <Button variant="outline" onClick={reload} disabled={loading} className="rounded-full">
              <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              Refresh
            </Button>
            {isVerified ? (
              <Button
                render={<Link href="/dashboard/operator/add-batch" />}
                className="rounded-full shadow-sm shadow-primary/20"
              >
                <PlusCircle className="size-4" />
                Add Batch
              </Button>
            ) : (
              <Button disabled className="rounded-full">
                <PlusCircle className="size-4" />
                Add Batch
              </Button>
            )}
          </>
        }
      />

      {/* Verification banner */}
      {!isVerified && (
        <div className="mb-6 overflow-hidden rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-50 to-[#fff8ec] shadow-sm dark:border-amber-500/30 dark:from-amber-500/10 dark:to-transparent">
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
              <Hourglass className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading text-lg font-semibold text-amber-950 dark:text-amber-100">
                  Your operator account is pending verification
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[0.65rem] font-bold tracking-wide text-amber-900 uppercase dark:bg-amber-500/20 dark:text-amber-200">
                  <ShieldAlert className="size-3" />
                  Not verified
                </span>
              </div>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-amber-900/80 dark:text-amber-100/70">
                A KrishiHaat admin needs to review and verify{" "}
                <span className="font-semibold">{farmName}</span> before you can
                add harvest batches. Your account is already in the admin queue —
                no further action is needed from you right now. You can check back
                here anytime.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={reload}
                  disabled={loading}
                  className="rounded-full border-amber-300 bg-white/70 text-amber-900 hover:bg-white dark:border-amber-500/30 dark:bg-transparent dark:text-amber-100"
                >
                  <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
                  Check verification status
                </Button>
                <Button
                  render={<Link href="/dashboard/profile" />}
                  variant="ghost"
                  size="sm"
                  className="rounded-full text-amber-900 hover:bg-amber-100/70 dark:text-amber-100 dark:hover:bg-amber-500/10"
                >
                  Complete your profile
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isVerified && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-leaf/25 bg-leaf-soft/60 px-4 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-primary">
            <BadgeCheck className="size-4.5" />
            Verified farmer group — buyers can see your verified badge on every batch.
          </p>
          <Link
            href="/dashboard/operator/add-batch"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
          >
            List a new harvest
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      )}

      {error ? (
        <EmptyState
          icon={<Wheat className="size-7" />}
          title="Could not load your operator dashboard"
          description={error}
          action={
            <Button variant="outline" className="rounded-full" onClick={reload}>
              Try again
            </Button>
          }
          className="mb-6"
        />
      ) : null}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Batches"
          value={formatNumber(stats?.totalBatches)}
          hint={`${formatNumber(stats?.totalKgOffered)} kg offered in total`}
          icon={<Wheat className="size-5" />}
          tone="green"
          loading={loading}
        />
        <StatCard
          label="Open Batches"
          value={formatNumber(stats?.openBatches)}
          hint="Currently accepting pre-orders"
          icon={<PackageOpen className="size-5" />}
          tone="amber"
          loading={loading}
        />
        <StatCard
          label="Total Kg Sold"
          value={`${formatNumber(stats?.totalKgSold)} kg`}
          hint={`${formatNumber(stats?.paidOrders)} paid order${stats?.paidOrders === 1 ? "" : "s"}`}
          icon={<Weight className="size-5" />}
          tone="blue"
          loading={loading}
        />
        <StatCard
          label="Total Revenue"
          value={formatBDT(stats?.totalRevenue)}
          hint={`From ${formatNumber(stats?.validTransactions)} VALID payment transaction${stats?.validTransactions === 1 ? "" : "s"}`}
          icon={<Banknote className="size-5" />}
          tone="dark"
          loading={loading}
        />
      </div>

      {/* Charts row 1: monthly revenue + revenue by crop */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ChartPanel
          title="Monthly revenue"
          subtitle="Valid payments on your batches over the last 8 months. This month is highlighted in yellow."
          loading={loading}
        >
          {totalMonthlyRevenue <= 0 ? (
            <ChartEmpty
              icon={BarChart3}
              title="No revenue in this period yet"
              description="Monthly revenue will appear here as buyers complete payments on your batches."
            />
          ) : (
            <MonthlyBarChart data={monthlyRevenuePoints} formatValue={formatTaka} />
          )}
        </ChartPanel>

        <ChartPanel
          title="Revenue by crop"
          subtitle="Hover or tap a slice to see the amount."
          loading={loading}
        >
          {revenueByCrop.length === 0 ? (
            <ChartEmpty
              icon={PieChartIcon}
              title="No revenue to break down yet"
              description="Once a payment is validated, your crop-wise revenue share shows up here."
            />
          ) : (
            <DonutBreakdown
              data={revenueByCrop}
              centerLabel="Total revenue"
              formatValue={formatTaka}
            />
          )}
        </ChartPanel>
      </div>

      {/* Charts row 2: kg sold per batch + open batches */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)]">
        <ChartPanel
          title="Kg sold per batch"
          subtitle="Top batches by booked kilograms."
          loading={loading}
        >
          {topBatches.length === 0 ? (
            <ChartEmpty
              icon={Weight}
              title="No kilograms sold yet"
              description="Once buyers pre-order and pay for your batches, the top sellers will be ranked here."
            />
          ) : (
            <HorizontalBars
              data={topBatches.map((batch) => ({
                label: batch.title,
                value: Number(
                  batch.soldKg ?? Math.max(0, Number(batch.totalKg) - Number(batch.availableKg))
                ),
              }))}
            />
          )}
        </ChartPanel>

        <ChartPanel
          title="Open batches"
          subtitle="How much of each batch is booked."
          loading={loading}
          action={
            isVerified ? (
              <Button
                render={<Link href="/dashboard/operator/add-batch" />}
                size="sm"
                className="rounded-full bg-[#e79a2d] text-[#2a1a03] shadow-sm hover:bg-[#f0a63a]"
              >
                <PlusCircle className="size-3.5" />
                Add a batch
              </Button>
            ) : (
              <Button
                size="sm"
                disabled
                className="rounded-full bg-[#e79a2d] text-[#2a1a03] opacity-60"
              >
                <PlusCircle className="size-3.5" />
                Add a batch
              </Button>
            )
          }
        >
          {openBatches.length === 0 ? (
            <ChartEmpty
              icon={Sprout}
              title="No open batches right now"
              description={
                isVerified
                  ? "List an upcoming harvest so buyers can start pre-ordering."
                  : "Open batches will appear here once your account is verified and you list a harvest."
              }
              action={
                isVerified ? (
                  <Button
                    render={<Link href="/dashboard/operator/add-batch" />}
                    size="sm"
                    className="rounded-full"
                  >
                    <PlusCircle className="size-3.5" />
                    Add a batch
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <OpenBatchesGrid batches={openBatches} />
          )}
        </ChartPanel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Recent batches */}
        <Panel className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h3 className="font-heading text-lg font-semibold text-foreground">
                Recent batches
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Your five most recently listed harvest batches.
              </p>
            </div>
            <Button
              render={<Link href="/dashboard/operator/my-batches" />}
              variant="ghost"
              size="sm"
              className="rounded-full"
            >
              View all batches
              <ArrowRight className="size-3.5" />
            </Button>
          </div>

          {loading ? (
            <TableSkeleton rows={4} cols={4} />
          ) : recentBatches.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<Sprout className="size-6" />}
                title="No harvest batches yet"
                description={
                  isVerified
                    ? "List your first upcoming harvest so buyers can pre-order directly from your farm."
                    : "Once an admin verifies your account, you'll be able to list your first harvest batch here."
                }
                action={
                  isVerified ? (
                    <Button render={<Link href="/dashboard/operator/add-batch" />} className="rounded-full">
                      <PlusCircle className="size-4" />
                      Add your first batch
                    </Button>
                  ) : undefined
                }
                className="border-0 bg-transparent py-8 shadow-none"
              />
            </div>
          ) : (
            <>
              <div className="hidden sm:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-5">Batch</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Sold / Total</TableHead>
                      <TableHead>Harvest</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="pr-5 text-right">Orders</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentBatches.map((batch) => (
                      <TableRow key={batch._id}>
                        <TableCell className="max-w-[16rem] py-3.5 pl-5">
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={batch.image}
                              alt={batch.title}
                              className="size-11 shrink-0 rounded-xl object-cover"
                            />
                            <div className="min-w-0">
                              <p className="line-clamp-1 font-semibold text-foreground">
                                {batch.title}
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {batch.cropName} · {batch.district}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm font-semibold">
                          {formatBDT(batch.pricePerKg)}
                          <span className="font-normal text-muted-foreground">/kg</span>
                        </TableCell>
                        <TableCell className="text-sm">
                          <span className="font-semibold text-foreground">
                            {formatNumber(batch.soldKg)}
                          </span>
                          <span className="text-muted-foreground">
                            {" "}/ {formatNumber(batch.totalKg)} kg
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDate(batch.harvestDate)}
                        </TableCell>
                        <TableCell>
                          <BatchStatusBadge status={batch.status} />
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <Link
                            href={`/dashboard/operator/my-batches/${batch._id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                          >
                            View orders
                            <ArrowRight className="size-3" />
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile list */}
              <ul className="divide-y divide-border/70 sm:hidden">
                {recentBatches.map((batch) => (
                  <li key={batch._id} className="p-4">
                    <div className="flex items-start gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={batch.image}
                        alt={batch.title}
                        className="size-14 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-semibold text-foreground">
                          {batch.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatNumber(batch.soldKg)} / {formatNumber(batch.totalKg)} kg sold
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <BatchStatusBadge status={batch.status} />
                          <span className="text-xs font-semibold text-foreground">
                            {formatBDT(batch.pricePerKg)}/kg
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button
                      render={<Link href={`/dashboard/operator/my-batches/${batch._id}`} />}
                      variant="outline"
                      size="sm"
                      className="mt-3 w-full rounded-full"
                    >
                      View orders
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>

        {/* Side column */}
        <div className="space-y-5">
          <div className="relative overflow-hidden rounded-2xl bg-[#12301f] p-5 text-emerald-50 shadow-sm">
            <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-20" />
            <div className="pointer-events-none absolute -top-10 -right-10 size-36 rounded-full bg-[#e79a2d]/25 blur-2xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[0.65rem] font-bold tracking-wide text-[#f6c16a] uppercase ring-1 ring-white/15">
                <TrendingUp className="size-3" />
                Grow your sales
              </span>
              <p className="mt-3 font-heading text-lg leading-snug font-semibold text-white">
                List your next harvest while it&apos;s still growing
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-50/70">
                Pre-orders work best when buyers can plan ahead. Add your upcoming
                harvest with a realistic date and let &ldquo;Moju&rdquo; our AI
                assistant help you write descriptions and suggest fair prices.
              </p>
              {isVerified ? (
                <Button
                  render={<Link href="/dashboard/operator/add-batch" />}
                  size="sm"
                  className="mt-4 rounded-full bg-[#f0a63a] text-[#2a1a03] hover:bg-[#f6b65c]"
                >
                  <PlusCircle className="size-3.5" />
                  Add a harvest batch
                </Button>
              ) : (
                <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-emerald-50/75">
                  <Clock className="size-3.5" />
                  Available after verification
                </p>
              )}
            </div>
          </div>

          <Panel className="p-2">
            {[
              {
                href: "/dashboard/operator/my-batches",
                icon: Wheat,
                title: "My Batches",
                text: "Edit, dispatch and manage statuses",
              },
              {
                href: "/dashboard/operator/add-batch",
                icon: PlusCircle,
                title: "Add Batch",
                text: isVerified ? "Create a new harvest listing" : "Unlocks after verification",
              },
              {
                href: "/dashboard/profile",
                icon: Leaf,
                title: "Farm Profile",
                text: "Keep your farm details up to date",
              },
            ].map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.title}
                  href={link.href}
                  className="flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted/60"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-leaf-soft text-primary">
                    <Icon className="size-4.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-foreground">
                      {link.title}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {link.text}
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              );
            })}
          </Panel>
        </div>
      </div>
    </div>
  );
}
