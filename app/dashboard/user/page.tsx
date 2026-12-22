"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  BarChart3,
  CalendarClock,
  CreditCard,
  Leaf,
  ListChecks,
  PackageCheck,
  PieChart as PieChartIcon,
  ShoppingBag,
  Sparkles,
  Sprout,
  Truck,
  Weight,
} from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/status-badge";
import {
  ChartActionLink,
  ChartEmpty,
  ChartPanel,
  DonutBreakdown,
  HorizontalBars,
  MonthlyBarChart,
  OrderProgressList,
  StatusBreakdown,
  formatTaka,
  type MonthlyPoint,
  type StatusSegment,
} from "@/components/dashboard/charts";
import { PageHeader, Panel, StatCard, TableSkeleton } from "@/components/dashboard/ui";
import { useAsyncData, useDashboardUser } from "@/components/dashboard/use-dashboard";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import {
  formatBDT,
  formatDate,
  formatNumber,
} from "@/lib/constants";
import type { OrderStatus, UserOrdersResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Status colours come from the site's chart palette (`--chart-*` tokens). */
const STATUS_META: Record<OrderStatus, { label: string; color: string }> = {
  pending: { label: "Pending", color: "var(--chart-5)" },
  confirmed: { label: "Confirmed", color: "var(--chart-2)" },
  dispatched: { label: "Dispatched", color: "var(--chart-3)" },
  delivered: { label: "Delivered", color: "var(--chart-1)" },
  cancelled: { label: "Cancelled", color: "#c9563c" },
  failed: { label: "Failed", color: "var(--muted-foreground)" },
};

const STATUS_ORDER: OrderStatus[] = [
  "pending",
  "confirmed",
  "dispatched",
  "delivered",
  "cancelled",
  "failed",
];

function daysToHarvest(dateStr?: string) {
  if (!dateStr) return 0;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return 0;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const harvestDay = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.max(0, Math.round((harvestDay.getTime() - today.getTime()) / 86400000));
}

export default function UserOverviewPage() {
  const { user } = useDashboardUser();
  const { data, loading, error, reload } = useAsyncData<UserOrdersResponse>(
    () => apiFetch<UserOrdersResponse>("/orders/my"),
    []
  );

  const stats = data?.stats;
  const orders = React.useMemo(() => data?.orders ?? [], [data]);
  const recentOrders = orders.slice(0, 5);
  const activeOrders = orders.filter((order) =>
    ["pending", "confirmed", "dispatched"].includes(order.status)
  );
  const nextHarvest = [...activeOrders]
    .filter((order) => order.status === "confirmed")
    .sort(
      (a, b) => new Date(a.harvestDate).getTime() - new Date(b.harvestDate).getTime()
    )[0];

  const paidOrders = React.useMemo(
    () =>
      orders.filter(
        (order) =>
          order.paymentStatus === "paid" &&
          ["confirmed", "dispatched", "delivered"].includes(order.status)
      ),
    [orders]
  );

  const monthlySpending = React.useMemo<MonthlyPoint[]>(() => {
    const now = new Date();
    const buckets = Array.from({ length: 8 }, (_, index) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (7 - index), 1);
      return {
        year: d.getFullYear(),
        month: d.getMonth(),
        label: d.toLocaleString("en-US", { month: "short" }),
        full: d.toLocaleString("en-US", { month: "long", year: "numeric" }),
        value: 0,
        orders: 0,
        highlight: index === 7,
      };
    });
    for (const order of paidOrders) {
      const created = new Date(order.createdAt);
      const bucket = buckets.find(
        (b) => b.year === created.getFullYear() && b.month === created.getMonth()
      );
      if (bucket) {
        bucket.value += Number(order.totalAmount || 0);
        bucket.orders += 1;
      }
    }
    return buckets.map((bucket) => ({
      label: bucket.label,
      value: bucket.value,
      highlight: bucket.highlight,
      title: bucket.full,
      sub: `${formatNumber(bucket.orders)} paid order${bucket.orders === 1 ? "" : "s"}`,
    }));
  }, [paidOrders]);

  const spendingByCrop = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const order of paidOrders) {
      const key = order.cropName || order.batchTitle || "Other";
      map.set(key, (map.get(key) ?? 0) + Number(order.totalAmount || 0));
    }
    return Array.from(map, ([name, value]) => ({ name, value })).sort(
      (a, b) => b.value - a.value
    );
  }, [paidOrders]);

  const mostBoughtCrops = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const order of paidOrders) {
      const key = order.cropName || order.batchTitle || "Other";
      map.set(key, (map.get(key) ?? 0) + Number(order.quantityKg || 0));
    }
    return Array.from(map, ([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [paidOrders]);

  const statusItems = React.useMemo<StatusSegment[]>(
    () =>
      STATUS_ORDER.map((status) => ({
        label: STATUS_META[status].label,
        color: STATUS_META[status].color,
        count: orders.filter((order) => order.status === status).length,
      })).filter((item) => item.count > 0),
    [orders]
  );

  const onTheWayOrders = React.useMemo(
    () =>
      orders
        .filter((order) => order.status === "confirmed" || order.status === "dispatched")
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === "dispatched" ? -1 : 1;
          return new Date(a.harvestDate).getTime() - new Date(b.harvestDate).getTime();
        })
        .slice(0, 4),
    [orders]
  );

  const totalMonthlySpending = monthlySpending.reduce((sum, row) => sum + row.value, 0);
  const harvestDays = nextHarvest ? daysToHarvest(nextHarvest.harvestDate) : 0;

  const firstName = (user?.name || "friend").split(" ")[0];

  return (
    <div>
      <PageHeader
        eyebrow="Buyer Overview"
        title={`Assalamu alaikum, ${firstName}!`}
        description="Here is a snapshot of your pre-orders, payments and upcoming harvests."
        actions={
          <Button
            render={<Link href="/batches" />}
            className="rounded-full shadow-sm shadow-primary/20"
          >
            <Leaf className="size-4" />
            Browse harvests
          </Button>
        }
      />

      {error ? (
        <EmptyState
          icon={<ShoppingBag className="size-7" />}
          title="Could not load your dashboard"
          description={error}
          action={
            <Button variant="outline" className="rounded-full" onClick={reload}>
              Try again
            </Button>
          }
          className="mb-6"
        />
      ) : null}

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Orders"
          value={formatNumber(stats?.totalOrders)}
          hint="Every pre-order you have placed"
          icon={<ShoppingBag className="size-5" />}
          tone="green"
          loading={loading}
        />
        <StatCard
          label="Active Orders"
          value={formatNumber(stats?.activeOrders)}
          hint="Pending, confirmed or on the way"
          icon={<Truck className="size-5" />}
          tone="amber"
          loading={loading}
        />
        <StatCard
          label="Total Kg Purchased"
          value={`${formatNumber(stats?.totalKgPurchased)} kg`}
          hint="Fresh harvests reserved for your family"
          icon={<Weight className="size-5" />}
          tone="blue"
          loading={loading}
        />
        <StatCard
          label="Total Spent"
          value={formatBDT(stats?.totalSpent)}
          hint="Across all valid pre-order payments"
          icon={<Banknote className="size-5" />}
          tone="violet"
          loading={loading}
        />
      </div>

      {/* Next harvest strip */}
      <div className="mt-5">
        {loading ? (
          <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="size-16 shrink-0 animate-pulse rounded-2xl bg-muted sm:size-[4.5rem]" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24 animate-pulse rounded-full bg-muted" />
              <div className="h-5 w-2/3 animate-pulse rounded-full bg-muted" />
              <div className="h-3 w-1/2 animate-pulse rounded-full bg-muted" />
            </div>
            <div className="hidden size-[4.5rem] shrink-0 animate-pulse rounded-2xl bg-muted sm:block" />
          </div>
        ) : nextHarvest ? (
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-5">
            <div className="flex min-w-0 items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={nextHarvest.image}
                alt={nextHarvest.batchTitle}
                className="size-16 shrink-0 rounded-2xl object-cover ring-1 ring-border/70 sm:size-[4.5rem]"
              />
              <div className="min-w-0">
                <p className="text-[0.65rem] font-bold tracking-[0.16em] text-primary uppercase">
                  Next harvest
                </p>
                <Link
                  href={`/batches/${nextHarvest.batchId}`}
                  className="mt-0.5 line-clamp-1 font-heading text-lg leading-snug font-semibold text-foreground transition-colors hover:text-primary"
                >
                  {nextHarvest.batchTitle}
                </Link>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatNumber(nextHarvest.quantityKg)} kg from{" "}
                  {nextHarvest.farmName || "your farm"} · harvest on{" "}
                  {formatDate(nextHarvest.harvestDate)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center sm:items-end">
              <div className="flex size-[4.5rem] flex-col items-center justify-center rounded-2xl border border-[#ecd4ac] bg-[#fbe9cd] text-center dark:border-amber-500/25 dark:bg-amber-500/15">
                <span className="font-heading text-2xl leading-none font-bold text-[#8a4b08] dark:text-amber-300">
                  {harvestDays <= 0 ? "Today" : harvestDays}
                </span>
                <span className="mt-1 text-[0.58rem] font-bold tracking-wide text-[#8a4b08]/80 uppercase dark:text-amber-200/80">
                  {harvestDays <= 0
                    ? "harvest day"
                    : harvestDays === 1
                      ? "day to go"
                      : "days to go"}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-border bg-card/70 p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-leaf-soft text-primary">
                <CalendarClock className="size-5" />
              </span>
              <div>
                <p className="font-heading text-base font-semibold text-foreground">
                  Nothing on the harvest calendar yet
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Pre-order an open batch and its harvest countdown will show up right here.
                </p>
              </div>
            </div>
            <Button
              render={<Link href="/batches" />}
              variant="outline"
              size="sm"
              className="rounded-full"
            >
              Find a harvest
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        )}
      </div>

      {/* Charts row 1: monthly spending + spending by crop */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ChartPanel
          title="Monthly spending"
          subtitle="Paid pre-orders over the last 8 months. This month is highlighted in yellow."
          loading={loading}
        >
          {totalMonthlySpending <= 0 ? (
            <ChartEmpty
              icon={BarChart3}
              title="No paid pre-orders yet"
              description="Your monthly spending chart will fill up as soon as you complete your first pre-order payment."
            />
          ) : (
            <MonthlyBarChart data={monthlySpending} formatValue={formatTaka} />
          )}
        </ChartPanel>

        <ChartPanel
          title="Spending by crop"
          subtitle="Hover or tap a slice to see the amount."
          loading={loading}
        >
          {spendingByCrop.length === 0 ? (
            <ChartEmpty
              icon={PieChartIcon}
              title="No spending to break down yet"
              description="Once a pre-order payment is confirmed, your spend by crop shows up here."
            />
          ) : (
            <DonutBreakdown
              data={spendingByCrop}
              centerLabel="Total spent"
              formatValue={formatTaka}
            />
          )}
        </ChartPanel>
      </div>

      {/* Charts row 2: orders by status + most bought crops | on the way to you */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <ChartPanel
            title="Orders by status"
            subtitle={`${formatNumber(orders.length)} order${orders.length === 1 ? "" : "s"} in total`}
            loading={loading}
          >
            {statusItems.length === 0 ? (
              <ChartEmpty
                icon={ListChecks}
                title="No orders yet"
                description="Your order status breakdown will appear after your first pre-order."
              />
            ) : (
              <StatusBreakdown items={statusItems} />
            )}
          </ChartPanel>

          <ChartPanel
            title="Most bought crops"
            subtitle="By kg across paid pre-orders."
            loading={loading}
          >
            {mostBoughtCrops.length === 0 ? (
              <ChartEmpty
                icon={Sprout}
                title="No harvests bought yet"
                description="Paid pre-orders by crop will be ranked here in kilograms."
              />
            ) : (
              <HorizontalBars data={mostBoughtCrops} />
            )}
          </ChartPanel>
        </div>

        <ChartPanel
          title="On the way to you"
          subtitle="Confirmed and dispatched pre-orders heading your way."
          loading={loading}
          action={<ChartActionLink href="/dashboard/user/orders">All orders</ChartActionLink>}
        >
          {onTheWayOrders.length === 0 ? (
            <ChartEmpty
              icon={Truck}
              title="Nothing on the way yet"
              description="Confirmed pre-orders will show their delivery progress here."
              action={
                <Button
                  render={<Link href="/batches" />}
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                >
                  Browse harvests
                </Button>
              }
            />
          ) : (
            <OrderProgressList orders={onTheWayOrders} />
          )}
        </ChartPanel>
      </div>

      {/* Recent orders + quick links */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h3 className="font-heading text-lg font-semibold text-foreground">
                Recent orders
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Your latest harvest pre-orders and their live status.
              </p>
            </div>
            <Button
              render={<Link href="/dashboard/user/orders" />}
              variant="ghost"
              size="sm"
              className="rounded-full"
            >
              View all
              <ArrowRight className="size-3.5" />
            </Button>
          </div>

          {loading ? (
            <TableSkeleton rows={4} cols={4} />
          ) : recentOrders.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<ShoppingBag className="size-6" />}
                title="No pre-orders yet"
                description="Reserve your first harvest directly from a verified farmer group — it only takes a minute."
                action={
                  <Button render={<Link href="/batches" />} className="rounded-full">
                    Explore harvest batches
                  </Button>
                }
                className="border-0 bg-transparent py-8 shadow-none"
              />
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {recentOrders.map((order) => (
                <li
                  key={order._id}
                  className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={order.image}
                    alt={order.batchTitle}
                    className="size-14 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/batches/${order.batchId}`}
                      className="line-clamp-1 font-semibold text-foreground hover:text-primary"
                    >
                      {order.batchTitle}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {order.farmName} · {formatNumber(order.quantityKg)} kg ·{" "}
                      <span className="font-semibold text-foreground">
                        {formatBDT(order.totalAmount)}
                      </span>
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[0.7rem] text-muted-foreground">
                      <CalendarClock className="size-3" />
                      Harvest {formatDate(order.harvestDate)} · Placed{" "}
                      {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:flex-col sm:items-end">
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-5">
          <Panel className="p-2">
            {[
              {
                href: "/dashboard/user/orders",
                icon: PackageCheck,
                title: "My Orders",
                text: "Track and filter every pre-order",
              },
              {
                href: "/dashboard/user/payments",
                icon: CreditCard,
                title: "Payment History",
                text: "Valid, failed and cancelled payments",
              },
              {
                href: "/ai-assistant",
                icon: Sparkles,
                title: "AI Harvest Assistant",
                text: "Ask Moju what to pre-order next",
              },
              {
                href: "/batches",
                icon: Leaf,
                title: "Harvest Batches",
                text: "Browse fresh open harvests",
              },
            ].map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted/60"
                  )}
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
