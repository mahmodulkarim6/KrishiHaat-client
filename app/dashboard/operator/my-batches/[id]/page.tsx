"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
  Truck,
  Users,
  Weight,
  Wheat,
} from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import {
  BatchStatusBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/status-badge";
import {
  PageHeader,
  Panel,
  StatCard,
  TableSkeleton,
} from "@/components/dashboard/ui";
import { useAsyncData } from "@/components/dashboard/use-dashboard";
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
  formatDateTime,
  formatNumber,
} from "@/lib/constants";
import type { BatchOrdersResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function OperatorBatchOrdersPage() {
  const params = useParams<{ id: string }>();
  const batchId = params?.id || "";

  const { data, loading, error, reload } = useAsyncData<BatchOrdersResponse>(
    () => apiFetch<BatchOrdersResponse>(`/batches/${batchId}/orders`),
    [batchId],
    Boolean(batchId)
  );

  const batch = data?.batch;
  const orders = data?.orders ?? [];
  const summary = data?.summary;

  if (loading) {
    return (
      <div>
        <PageHeader
          eyebrow="Operator Dashboard"
          title="Batch Orders"
          description="Loading buyer orders and batch summary..."
        />
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-[7.25rem] animate-pulse rounded-2xl border border-border bg-card"
            />
          ))}
        </div>
        <Panel className="overflow-hidden">
          <TableSkeleton rows={5} cols={5} />
        </Panel>
      </div>
    );
  }

  if (error || !batch) {
    const missing = Boolean(error && /not found/i.test(error));
    return (
      <div>
        <PageHeader eyebrow="Operator Dashboard" title="Batch Orders" />
        <EmptyState
          icon={<Wheat className="size-7" />}
          title={missing ? "Harvest batch not found" : "Could not load batch orders"}
          description={
            missing
              ? "This batch may have been deleted, or it doesn't belong to your farm account."
              : error || "Something went wrong while loading the orders."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {!missing && (
                <Button variant="outline" onClick={reload} className="rounded-full">
                  <RefreshCw className="size-4" />
                  Try again
                </Button>
              )}
              <Button render={<Link href="/dashboard/operator/my-batches" />} className="rounded-full">
                <ArrowLeft className="size-4" />
                Back to My Batches
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const soldKg = Math.max(0, batch.totalKg - batch.availableKg);
  const paidOrders = orders.filter(
    (order) =>
      order.paymentStatus === "paid" &&
      ["confirmed", "dispatched", "delivered"].includes(order.status)
  );

  return (
    <div>
      <PageHeader
        eyebrow="Operator Dashboard"
        title="Batch Orders"
        description="Every buyer who pre-ordered this harvest, with delivery details and live order status."
        actions={
          <>
            <Button variant="outline" onClick={reload} className="rounded-full">
              <RefreshCw className="size-4" />
              Refresh
            </Button>
            <Button
              render={<Link href="/dashboard/operator/my-batches" />}
              variant="outline"
              className="rounded-full"
            >
              <ArrowLeft className="size-4" />
              All Batches
            </Button>
          </>
        }
      />

      {/* Batch header card */}
      <Panel className="mb-6 overflow-hidden">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={batch.image}
            alt={batch.title}
            className="h-24 w-full shrink-0 rounded-2xl object-cover sm:w-36"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <BatchStatusBadge status={batch.status} />
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-[0.68rem] font-semibold text-muted-foreground">
                {batch.cropName} · {batch.category}
              </span>
            </div>
            <h3 className="mt-2 font-heading text-xl leading-snug font-semibold text-foreground">
              {batch.title}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5" />
                {batch.district}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5" />
                Harvest {formatDate(batch.harvestDate)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Weight className="size-3.5" />
                {formatNumber(batch.totalKg)} kg total · {formatNumber(batch.availableKg)} kg left
              </span>
              <span className="font-semibold text-foreground">
                {formatBDT(batch.pricePerKg)}/kg
              </span>
            </div>
          </div>
          <Button
            render={<Link href={`/batches/${batch._id}`} />}
            variant="outline"
            size="sm"
            className="shrink-0 rounded-full"
          >
            View public page
            <ExternalLink className="size-3.5" />
          </Button>
        </div>
        {/* Stock bar */}
        <div className="border-t border-border bg-muted/25 px-5 py-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">
              {formatNumber(soldKg)} kg pre-ordered
            </span>
            <span className="text-muted-foreground">
              {batch.totalKg > 0
                ? Math.round((soldKg / batch.totalKg) * 100)
                : 0}
              % of the harvest
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{
                width: `${Math.min(100, batch.totalKg ? (soldKg / batch.totalKg) * 100 : 0)}%`,
              }}
            />
          </div>
        </div>
      </Panel>

      {/* Summary stats */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total Orders"
          value={formatNumber(summary?.totalOrders ?? orders.length)}
          hint="All order attempts for this batch"
          icon={<ShoppingBag className="size-5" />}
          tone="slate"
        />
        <StatCard
          label="Paid Orders"
          value={formatNumber(summary?.paidOrders ?? 0)}
          hint="Confirmed, dispatched or delivered"
          icon={<Users className="size-5" />}
          tone="green"
        />
        <StatCard
          label="Total Kg Sold"
          value={`${formatNumber(summary?.totalKgSold ?? 0)} kg`}
          hint="Paid kilograms only"
          icon={<Weight className="size-5" />}
          tone="blue"
        />
        <StatCard
          label="Kg Left"
          value={`${formatNumber(summary?.kgLeft ?? batch.availableKg)} kg`}
          hint="Still available for pre-order"
          icon={<Truck className="size-5" />}
          tone="amber"
        />
        <StatCard
          label="Revenue"
          value={formatBDT(summary?.revenue ?? 0)}
          hint="From paid orders on this batch"
          icon={<Banknote className="size-5" />}
          tone="violet"
        />
      </div>

      {/* Buyers list */}
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
          <div>
            <h3 className="font-heading text-lg font-semibold text-foreground">
              Buyer list
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {orders.length} order attempt{orders.length === 1 ? "" : "s"} ·{" "}
              {paidOrders.length} paid order{paidOrders.length === 1 ? "" : "s"} ready
              for fulfilment
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1 text-[0.68rem] font-bold tracking-wide text-primary uppercase">
            <ReceiptText className="size-3.5" />
            {paidOrders.length} confirmed buyers
          </span>
        </div>

        {orders.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<ShoppingBag className="size-6" />}
              title="No orders for this batch yet"
              description="When buyers pre-order and complete payment, their delivery details will appear here."
              action={
                <Button render={<Link href="/batches" />} variant="outline" className="rounded-full">
                  View public batch page
                </Button>
              }
              className="border-0 bg-transparent py-8 shadow-none"
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Buyer</TableHead>
                    <TableHead>Delivery</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="pr-5">Placed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order._id} className="align-top">
                      <TableCell className="py-4 pl-5">
                        <p className="font-semibold text-foreground">{order.buyerName}</p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Mail className="size-3" />
                          {order.buyerEmail}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Phone className="size-3" />
                          {order.buyerPhone}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-[15rem]">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                          <MapPin className="size-3.5 text-muted-foreground" />
                          {order.deliveryDistrict}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {order.deliveryAddress}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <p className="font-semibold text-foreground">
                          {formatNumber(order.quantityKg)} kg
                        </p>
                        <p className="text-xs text-muted-foreground">
                          @ {formatBDT(order.pricePerKg)}/kg
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <p className="font-semibold text-foreground">
                          {formatBDT(order.totalAmount)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          incl. {formatBDT(order.deliveryCharge)} delivery
                        </p>
                      </TableCell>
                      <TableCell>
                        <OrderStatusBadge status={order.status} />
                      </TableCell>
                      <TableCell>
                        <PaymentStatusBadge status={order.paymentStatus} />
                        <p className="mt-1 max-w-[9rem] truncate font-mono text-[0.65rem] text-muted-foreground">
                          {order.tranId}
                        </p>
                      </TableCell>
                      <TableCell className="pr-5 text-xs text-muted-foreground">
                        {formatDateTime(order.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-border/70 lg:hidden">
              {orders.map((order) => (
                <li key={order._id} className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{order.buyerName}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Mail className="size-3" />
                        {order.buyerEmail}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Phone className="size-3" />
                        {order.buyerPhone}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl bg-muted/50 p-3 text-xs">
                    <p className="flex items-start gap-1.5 leading-relaxed text-foreground">
                      <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                      <span>
                        <span className="font-semibold">{order.deliveryDistrict}</span> —{" "}
                        <span className="text-muted-foreground">{order.deliveryAddress}</span>
                      </span>
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border pt-2.5">
                      <span className="font-semibold text-foreground">
                        {formatNumber(order.quantityKg)} kg × {formatBDT(order.pricePerKg)}
                      </span>
                      <span className="font-heading text-base font-bold text-primary">
                        {formatBDT(order.totalAmount)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[0.68rem] text-muted-foreground">
                      Placed {formatDateTime(order.createdAt)} · {order.tranId}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      <p className={cn("mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground")}>
        <Truck className="mt-0.5 size-3.5 shrink-0" />
        Use the status buttons on the My Batches page to dispatch or deliver this
        batch — all matching orders are updated together automatically.
      </p>
    </div>
  );
}
