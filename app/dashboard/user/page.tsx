"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CalendarClock,
  CreditCard,
  Leaf,
  PackageCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  Weight,
} from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/status-badge";
import { PageHeader, Panel, StatCard, TableSkeleton } from "@/components/dashboard/ui";
import { useAsyncData, useDashboardUser } from "@/components/dashboard/use-dashboard";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import {
  formatBDT,
  formatDate,
  formatNumber,
} from "@/lib/constants";
import type { UserOrdersResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function UserOverviewPage() {
  const { user } = useDashboardUser();
  const { data, loading, error, reload } = useAsyncData<UserOrdersResponse>(
    () => apiFetch<UserOrdersResponse>("/orders/my"),
    []
  );

  const stats = data?.stats;
  const orders = data?.orders ?? [];
  const recentOrders = orders.slice(0, 5);
  const activeOrders = orders.filter((order) =>
    ["pending", "confirmed", "dispatched"].includes(order.status)
  );
  const nextHarvest = [...activeOrders]
    .filter((order) => order.status === "confirmed")
    .sort(
      (a, b) => new Date(a.harvestDate).getTime() - new Date(b.harvestDate).getTime()
    )[0];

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

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Recent orders */}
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

        {/* Side column */}
        <div className="space-y-5">
          {/* Next harvest card */}
          <div className="relative overflow-hidden rounded-2xl bg-[#12301f] p-5 text-emerald-50 shadow-sm">
            <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-20" />
            <div className="pointer-events-none absolute -top-10 -right-10 size-36 rounded-full bg-[#e79a2d]/25 blur-2xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[0.65rem] font-bold tracking-wide text-[#f6c16a] uppercase ring-1 ring-white/15">
                <CalendarClock className="size-3" />
                Next harvest
              </span>
              {loading ? (
                <div className="mt-4 space-y-2">
                  <div className="h-5 w-3/4 animate-pulse rounded bg-white/15" />
                  <div className="h-3.5 w-1/2 animate-pulse rounded bg-white/10" />
                </div>
              ) : nextHarvest ? (
                <>
                  <p className="mt-3 font-heading text-lg leading-snug font-semibold text-white">
                    {nextHarvest.batchTitle}
                  </p>
                  <p className="mt-1 text-xs text-emerald-50/70">
                    From {nextHarvest.farmName} · {nextHarvest.deliveryDistrict}
                  </p>
                  <p className="mt-4 font-heading text-2xl font-bold text-[#f6c16a]">
                    {formatDate(nextHarvest.harvestDate)}
                  </p>
                  <p className="mt-1 text-xs text-emerald-50/70">
                    {formatNumber(nextHarvest.quantityKg)} kg reserved for you
                  </p>
                  <Button
                    render={<Link href="/dashboard/user/orders" />}
                    variant="outline"
                    size="sm"
                    className="mt-4 rounded-full border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                  >
                    Track my order
                    <ArrowRight className="size-3.5" />
                  </Button>
                </>
              ) : (
                <>
                  <p className="mt-3 font-heading text-lg leading-snug font-semibold text-white">
                    Nothing on the harvest calendar yet
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-emerald-50/70">
                    Pre-order an open batch and its harvest date will show up
                    right here.
                  </p>
                  <Button
                    render={<Link href="/batches" />}
                    size="sm"
                    className="mt-4 rounded-full bg-[#f0a63a] text-[#2a1a03] hover:bg-[#f6b65c]"
                  >
                    Find a harvest
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Quick links */}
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
