"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  BarChart3,
  CheckCircle2,
  Clock,
  Hourglass,
  Loader2,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Sprout,
  UserCheck,
  Users,
  Wheat,
} from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import {
  CHART_COLORS,
  RevenueByCategoryChart,
  RevenueShareChart,
} from "@/components/dashboard/admin/admin-charts";
import { PageHeader, Panel, StatCard, TableSkeleton } from "@/components/dashboard/ui";
import { useAsyncData } from "@/components/dashboard/use-dashboard";
import { Button } from "@/components/ui/button";
import { apiFetch, getErrorMessage } from "@/lib/api";
import {
  formatBDT,
  formatDateTime,
  formatNumber,
} from "@/lib/constants";
import type { AdminStats, AppUser } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function AdminOverviewPage() {
  const { data, loading, error, reload, setData } = useAsyncData<{
    stats: AdminStats;
    operators: AppUser[];
  }>(async () => {
    const [stats, operators] = await Promise.all([
      apiFetch<AdminStats>("/admin/stats"),
      apiFetch<AppUser[]>("/admin/users?role=operator"),
    ]);
    return { stats, operators };
  }, []);

  const [verifyingId, setVerifyingId] = React.useState<string | null>(null);

  const stats = data?.stats;
  const operators = data?.operators ?? [];
  const pendingOperators = operators.filter((op) => !op.isVerified);
  const revenueByCategory = stats?.revenueByCategory ?? [];
  const totalCategoryRevenue = revenueByCategory.reduce(
    (sum, row) => sum + Number(row.revenue || 0),
    0
  );

  async function handleVerify(operator: AppUser) {
    const id = operator._id || operator.id;
    if (!id || verifyingId) return;
    setVerifyingId(id);
    try {
      await apiFetch(`/admin/users/${id}/verify`, {
        method: "PATCH",
        body: JSON.stringify({ isVerified: true }),
      });
      toast.success(`${operator.farmName || operator.name} is now a verified operator.`);
      setData((prev) =>
        prev
          ? {
              stats: {
                ...prev.stats,
                verifiedOperators: prev.stats.verifiedOperators + 1,
                pendingOperators: Math.max(0, prev.stats.pendingOperators - 1),
              },
              operators: prev.operators.map((op) =>
                (op._id || op.id) === id ? { ...op, isVerified: true } : op
              ),
            }
          : prev
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setVerifyingId(null);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin Overview"
        title="Platform Overview"
        description="Monitor users, farmer groups, harvest batches and revenue across KrishiHaat."
        actions={
          <>
            <Button variant="outline" onClick={reload} disabled={loading} className="rounded-full">
              <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              Refresh
            </Button>
            <Button
              render={<Link href="/dashboard/admin/crops" />}
              className="rounded-full shadow-sm shadow-primary/20"
            >
              <Sprout className="size-4" />
              Manage Crops
            </Button>
          </>
        }
      />

      {error ? (
        <EmptyState
          icon={<BarChart3 className="size-7" />}
          title="Could not load platform statistics"
          description={error}
          action={
            <Button variant="outline" className="rounded-full" onClick={reload}>
              Try again
            </Button>
          }
          className="mb-6"
        />
      ) : null}

      {/* Top stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Users"
          value={formatNumber(stats?.totalUsers)}
          hint={
            <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>Buyer accounts</span>
              {stats ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[0.65rem] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <UserCheck className="size-3" />
                  {formatNumber(stats.totalOperators + stats.totalUsers)} total incl. operators
                </span>
              ) : null}
            </span>
          }
          icon={<Users className="size-5" />}
          tone="green"
          loading={loading}
        />
        <StatCard
          label="Total Operators"
          value={formatNumber(stats?.totalOperators)}
          hint={
            stats && stats.pendingOperators > 0 ? (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[0.65rem] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                  <Hourglass className="size-3" />
                  {formatNumber(stats.pendingOperators)} pending
                </span>
                <span>{formatNumber(stats.verifiedOperators)} verified</span>
              </span>
            ) : (
              `${formatNumber(stats?.verifiedOperators)} verified farmer groups`
            )
          }
          icon={<Wheat className="size-5" />}
          tone="amber"
          loading={loading}
        />
        <StatCard
          label="Total Batches"
          value={formatNumber(stats?.totalBatches)}
          hint={`${formatNumber(stats?.openBatches)} open · ${formatNumber(stats?.deliveredBatches)} delivered`}
          icon={<Sprout className="size-5" />}
          tone="blue"
          loading={loading}
        />
        <StatCard
          label="Total Revenue"
          value={formatBDT(stats?.totalRevenue)}
          hint={`${formatNumber(stats?.validTransactions)} VALID payment transaction${stats?.validTransactions === 1 ? "" : "s"}`}
          icon={<Banknote className="size-5" />}
          tone="violet"
          loading={loading}
        />
      </div>

      {/* Charts row */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
                <BarChart3 className="size-4.5 text-primary" />
                Revenue by crop category
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Paid order value across categories (confirmed, dispatched and delivered orders).
              </p>
            </div>
            <span className="rounded-full bg-leaf-soft px-3 py-1 text-xs font-bold text-primary">
              {formatBDT(totalCategoryRevenue)}
            </span>
          </div>

          <div className="mt-4">
            {loading ? (
              <div className="flex h-[19rem] items-center justify-center gap-2 text-sm text-muted-foreground sm:h-[21rem]">
                <Loader2 className="size-4 animate-spin" />
                Loading chart...
              </div>
            ) : revenueByCategory.length === 0 ? (
              <div className="flex h-[19rem] flex-col items-center justify-center gap-2 text-center sm:h-[21rem]">
                <BarChart3 className="size-8 text-muted-foreground/40" />
                <p className="text-sm font-semibold text-foreground">No paid orders yet</p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  Revenue by category will appear here as soon as buyers complete
                  their first pre-order payments.
                </p>
              </div>
            ) : (
              <RevenueByCategoryChart data={revenueByCategory} />
            )}
          </div>
        </Panel>

        <Panel className="flex flex-col p-5">
          <div>
            <h3 className="font-heading text-lg font-semibold text-foreground">
              Revenue share
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              How each category contributes to total sales.
            </p>
          </div>

          {loading ? (
            <div className="mt-4 flex flex-1 items-center justify-center">
              <div className="size-40 animate-pulse rounded-full bg-muted" />
            </div>
          ) : revenueByCategory.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center">
              <ReceiptText className="size-8 text-muted-foreground/40" />
              <p className="text-xs text-muted-foreground">No revenue data to show yet.</p>
            </div>
          ) : (
            <>
              <div className="mt-2">
                <RevenueShareChart data={revenueByCategory} />
              </div>
              <ul className="mt-3 space-y-2.5">
                {revenueByCategory.map((row, index) => {
                  const share =
                    totalCategoryRevenue > 0
                      ? Math.round((row.revenue / totalCategoryRevenue) * 100)
                      : 0;
                  return (
                    <li key={row.category} className="flex items-center gap-2.5 text-xs">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: CHART_COLORS[index % CHART_COLORS.length],
                        }}
                      />
                      <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                        {row.category}
                      </span>
                      <span className="text-muted-foreground">
                        {formatNumber(row.orders)} order{row.orders === 1 ? "" : "s"}
                      </span>
                      <span className="w-10 text-right font-bold text-foreground">
                        {share}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Panel>
      </div>

      {/* Pending operators + quick links */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h3 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
                <ShieldCheck className="size-4.5 text-[#b0670f] dark:text-amber-300" />
                Pending operator verifications
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Verify farmer groups so they can start listing harvest batches.
              </p>
            </div>
            <Button
              render={<Link href="/dashboard/admin/users?role=operator" />}
              variant="ghost"
              size="sm"
              className="rounded-full"
            >
              Manage users
              <ArrowRight className="size-3.5" />
            </Button>
          </div>

          {loading ? (
            <TableSkeleton rows={2} cols={4} />
          ) : pendingOperators.length === 0 ? (
            <div className="flex items-center gap-3 px-5 py-6">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-leaf-soft text-primary">
                <CheckCircle2 className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  All operators are verified 🎉
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  There are no pending operator applications right now.
                </p>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {pendingOperators.map((operator) => {
                const id = operator._id || operator.id || "";
                return (
                  <li
                    key={id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fbe9cd] font-heading text-sm font-bold text-[#8a4b08] dark:bg-amber-500/15 dark:text-amber-300">
                      {(operator.farmName || operator.name || "O").charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {operator.farmName || "Unnamed farm"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {operator.name} · {operator.email}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.68rem] text-muted-foreground">
                        <span>{operator.district || "—"}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" />
                          Registered {formatDateTime(operator.createdAt)}
                        </span>
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleVerify(operator)}
                      disabled={verifyingId === id}
                      className="shrink-0 rounded-full"
                    >
                      {verifyingId === id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <BadgeCheck className="size-3.5" />
                      )}
                      Verify operator
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel className="p-2">
          {[
            {
              href: "/dashboard/admin/users",
              icon: Users,
              title: "Users & Operators",
              text: pendingOperators.length
                ? `${pendingOperators.length} operator${pendingOperators.length === 1 ? "" : "s"} waiting`
                : "Everyone verified",
            },
            {
              href: "/dashboard/admin/crops",
              icon: Sprout,
              title: "Crop Management",
              text: "Add, edit, activate or deactivate crops",
            },
            {
              href: "/dashboard/admin/batches",
              icon: Wheat,
              title: "All Batches",
              text: "Read-only view of every harvest",
            },
            {
              href: "/dashboard/admin/transactions",
              icon: ReceiptText,
              title: "Transactions",
              text: "All payment records and valid revenue",
            },
          ].map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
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
  );
}
