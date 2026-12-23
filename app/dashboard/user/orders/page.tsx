"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarClock,
  Download,
  ExternalLink,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  ShoppingBag,
  Star,
  StarOff,
} from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/status-badge";
import {
  PageHeader,
  Panel,
  StatCard,
  TableSkeleton,
} from "@/components/dashboard/ui";
import { useAsyncData } from "@/components/dashboard/use-dashboard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch, getErrorMessage } from "@/lib/api";
import {
  ORDER_STATUS_FILTERS,
  formatBDT,
  formatDate,
  formatDateTime,
  formatNumber,
} from "@/lib/constants";
import { downloadOrderInvoice } from "@/lib/invoice";
import type { Order, UserOrdersResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

type Filter = (typeof ORDER_STATUS_FILTERS)[number];

const INVOICE_ORDER_STATUSES: Order["status"][] = [
  "confirmed",
  "dispatched",
  "delivered",
];

function canDownloadInvoice(order: Order) {
  return (
    order.paymentStatus === "paid" &&
    INVOICE_ORDER_STATUSES.includes(order.status)
  );
}

function countForFilter(orders: Order[], filter: Filter) {
  if (filter === "All") return orders.length;
  return orders.filter((order) => order.status === filter.toLowerCase()).length;
}

export default function UserOrdersPage() {
  const { data, loading, error, reload, setData } =
    useAsyncData<UserOrdersResponse>(() => apiFetch<UserOrdersResponse>("/orders/my"), []);
  const [filter, setFilter] = React.useState<Filter>("All");

  // Review dialog state
  const [reviewOrder, setReviewOrder] = React.useState<Order | null>(null);
  const [rating, setRating] = React.useState(0);
  const [hoverRating, setHoverRating] = React.useState(0);
  const [reviewText, setReviewText] = React.useState("");
  const [submittingReview, setSubmittingReview] = React.useState(false);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = React.useState<string | null>(null);

  const orders = data?.orders ?? [];
  const filteredOrders =
    filter === "All"
      ? orders
      : orders.filter((order) => order.status === filter.toLowerCase());

  function openReview(order: Order) {
    setReviewOrder(order);
    setRating(order.rating || 0);
    setHoverRating(0);
    setReviewText(order.review || "");
  }

  async function handleSubmitReview() {
    if (!reviewOrder || submittingReview) return;
    if (rating < 1) {
      toast.error("Please select a star rating first.");
      return;
    }
    setSubmittingReview(true);
    try {
      const result = await apiFetch<{ rating: number; review: string; reviewedAt: string }>(
        `/orders/${reviewOrder._id}/review`,
        {
          method: "POST",
          body: JSON.stringify({ rating, review: reviewText.trim() }),
        }
      );
      toast.success("Thanks! Your review is now live on the batch page.");
      setData((prev) =>
        prev
          ? {
              ...prev,
              orders: prev.orders.map((order) =>
                order._id === reviewOrder._id
                  ? {
                      ...order,
                      rating: result.rating,
                      review: result.review,
                      reviewedAt: result.reviewedAt,
                    }
                  : order
              ),
            }
          : prev
      );
      setReviewOrder(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleDownloadInvoice(order: Order) {
    if (downloadingInvoiceId) return;
    setDownloadingInvoiceId(order._id);
    try {
      const filename = await downloadOrderInvoice(order._id, order.tranId);
      toast.success(`Invoice downloaded: ${filename}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDownloadingInvoiceId(null);
    }
  }

  const stats = data?.stats;

  return (
    <div>
      <PageHeader
        eyebrow="Buyer Dashboard"
        title="My Orders"
        description="Track every harvest pre-order from confirmation to doorstep delivery — download a PDF invoice for any paid order."
        actions={
          <>
            <Button variant="outline" onClick={reload} disabled={loading} className="rounded-full">
              <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              Refresh
            </Button>
            <Button render={<Link href="/batches" />} className="rounded-full shadow-sm shadow-primary/20">
              <ShoppingBag className="size-4" />
              New pre-order
            </Button>
          </>
        }
      />

      {/* Mini stats */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Orders"
          value={formatNumber(stats?.totalOrders)}
          icon={<ShoppingBag className="size-5" />}
          tone="green"
          loading={loading}
        />
        <StatCard
          label="Active Orders"
          value={formatNumber(stats?.activeOrders)}
          icon={<CalendarClock className="size-5" />}
          tone="amber"
          loading={loading}
        />
        <StatCard
          label="Kg Purchased"
          value={`${formatNumber(stats?.totalKgPurchased)} kg`}
          icon={<Star className="size-5" />}
          tone="blue"
          loading={loading}
        />
        <StatCard
          label="Total Spent"
          value={formatBDT(stats?.totalSpent)}
          icon={<ExternalLink className="size-5" />}
          tone="violet"
          loading={loading}
        />
      </div>

      <Panel className="overflow-hidden">
        {/* Filter tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-muted/25 px-4 py-3">
          {ORDER_STATUS_FILTERS.map((item) => {
            const active = filter === item;
            const count = countForFilter(orders, item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                aria-pressed={active}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                    : "bg-background text-muted-foreground ring-1 ring-border hover:text-foreground"
                )}
              >
                {item}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px text-[0.65rem] font-bold",
                    active ? "bg-white/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : error ? (
          <div className="p-5">
            <EmptyState
              icon={<ShoppingBag className="size-6" />}
              title="Could not load your orders"
              description={error}
              action={
                <Button variant="outline" onClick={reload} className="rounded-full">
                  Try again
                </Button>
              }
              className="border-0 bg-transparent py-8 shadow-none"
            />
          </div>
        ) : orders.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<ShoppingBag className="size-6" />}
              title="You haven't placed any pre-orders yet"
              description="Browse open harvest batches from verified farmer groups and reserve your share before harvest day."
              action={
                <Button render={<Link href="/batches" />} className="rounded-full">
                  Explore harvest batches
                </Button>
              }
              className="border-0 bg-transparent py-10 shadow-none"
            />
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<StarOff className="size-6" />}
              title={`No ${filter.toLowerCase()} orders`}
              description={`You don't have any orders with the status "${filter}" right now.`}
              action={
                <Button variant="outline" onClick={() => setFilter("All")} className="rounded-full">
                  Show all orders
                </Button>
              }
              className="border-0 bg-transparent py-10 shadow-none"
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Harvest batch</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Order status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Placed on</TableHead>
                    <TableHead className="pr-5 text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => {
                    const canReview =
                      order.status === "delivered" &&
                      order.paymentStatus === "paid" &&
                      !order.rating;
                    const invoiceAvailable = canDownloadInvoice(order);
                    return (
                      <TableRow key={order._id}>
                        <TableCell className="max-w-[19rem] py-3.5 pl-5">
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={order.image}
                              alt={order.batchTitle}
                              className="size-12 shrink-0 rounded-xl object-cover"
                            />
                            <div className="min-w-0">
                              <Link
                                href={`/batches/${order.batchId}`}
                                className="line-clamp-1 font-semibold text-foreground hover:text-primary"
                              >
                                {order.batchTitle}
                              </Link>
                              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                {order.farmName} · {order.deliveryDistrict}
                              </p>
                              <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
                                Harvest {formatDate(order.harvestDate)} · {order.tranId}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="font-semibold text-foreground">
                            {formatNumber(order.quantityKg)} kg
                          </p>
                          <p className="text-xs text-muted-foreground">
                            @ {formatBDT(order.pricePerKg)}/kg
                          </p>
                        </TableCell>
                        <TableCell>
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
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDateTime(order.createdAt)}
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            {canReview ? (
                              <Button
                                size="sm"
                                onClick={() => openReview(order)}
                                className="rounded-full"
                              >
                                <MessageSquarePlus className="size-3.5" />
                                Write review
                              </Button>
                            ) : order.rating ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                                <Star className="size-3.5 fill-[#e79a2d] text-[#e79a2d]" />
                                {order.rating}.0 reviewed
                              </span>
                            ) : (
                              <Link
                                href={`/batches/${order.batchId}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                              >
                                View batch
                                <ExternalLink className="size-3" />
                              </Link>
                            )}
                            {invoiceAvailable && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDownloadInvoice(order)}
                                disabled={downloadingInvoiceId === order._id}
                                aria-label={`Download invoice PDF for ${order.batchTitle}`}
                                className="rounded-full"
                              >
                                {downloadingInvoiceId === order._id ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                  <Download className="size-3.5" />
                                )}
                                {downloadingInvoiceId === order._id
                                  ? "Preparing..."
                                  : "Download invoice"}
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-border/70 md:hidden">
              {filteredOrders.map((order) => {
                const canReview =
                  order.status === "delivered" &&
                  order.paymentStatus === "paid" &&
                  !order.rating;
                const invoiceAvailable = canDownloadInvoice(order);
                return (
                  <li key={order._id} className="p-4">
                    <div className="flex items-start gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={order.image}
                        alt={order.batchTitle}
                        className="size-16 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/batches/${order.batchId}`}
                          className="line-clamp-2 text-sm font-semibold text-foreground hover:text-primary"
                        >
                          {order.batchTitle}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {order.farmName} · {order.deliveryDistrict}
                        </p>
                        <p className="mt-1 text-sm font-bold text-primary">
                          {formatNumber(order.quantityKg)} kg · {formatBDT(order.totalAmount)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                      <span className="ml-auto text-[0.68rem] text-muted-foreground">
                        {formatDateTime(order.createdAt)}
                      </span>
                    </div>
                    {(canReview || invoiceAvailable) && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {canReview && (
                          <Button
                            size="sm"
                            onClick={() => openReview(order)}
                            className="flex-1 rounded-full"
                          >
                            <MessageSquarePlus className="size-3.5" />
                            Write a review
                          </Button>
                        )}
                        {invoiceAvailable && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDownloadInvoice(order)}
                            disabled={downloadingInvoiceId === order._id}
                            aria-label={`Download invoice PDF for ${order.batchTitle}`}
                            className="flex-1 rounded-full"
                          >
                            {downloadingInvoiceId === order._id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Download className="size-3.5" />
                            )}
                            {downloadingInvoiceId === order._id
                              ? "Preparing..."
                              : "Download invoice"}
                          </Button>
                        )}
                      </div>
                    )}
                    {order.rating ? (
                      <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                        <Star className="size-3.5 fill-[#e79a2d] text-[#e79a2d]" />
                        You rated this {order.rating}/5
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Panel>

      {/* Review dialog */}
      <Dialog
        open={Boolean(reviewOrder)}
        onOpenChange={(open) => {
          if (!open && !submittingReview) setReviewOrder(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-semibold">
              Review your delivered harvest
            </DialogTitle>
            <DialogDescription>
              {reviewOrder?.batchTitle} from {reviewOrder?.farmName}. Your honest
              review helps other buyers and rewards great farmer groups.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label className="mb-2 block">Your rating</Label>
              <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((value) => {
                  const filled = value <= (hoverRating || rating);
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={rating === value}
                      aria-label={`${value} star${value > 1 ? "s" : ""}`}
                      onMouseEnter={() => setHoverRating(value)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(value)}
                      className="rounded-lg p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={cn(
                          "size-8 transition-colors",
                          filled
                            ? "fill-[#e79a2d] text-[#e79a2d]"
                            : "fill-transparent text-muted-foreground/40"
                        )}
                      />
                    </button>
                  );
                })}
                <span className="ml-2 text-sm font-semibold text-muted-foreground">
                  {rating ? `${rating}.0 / 5` : "Tap to rate"}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="review-text">Your review (optional)</Label>
              <Textarea
                id="review-text"
                rows={4}
                maxLength={500}
                placeholder="How was the freshness, taste, packaging and delivery?"
                value={reviewText}
                onChange={(event) => setReviewText(event.target.value)}
                disabled={submittingReview}
                className="rounded-xl"
              />
              <p className="text-right text-[0.68rem] text-muted-foreground">
                {reviewText.length}/500
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReviewOrder(null)}
              disabled={submittingReview}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitReview}
              disabled={submittingReview || rating < 1}
              className="rounded-lg shadow-sm shadow-primary/20"
            >
              {submittingReview && <Loader2 className="size-4 animate-spin" />}
              Submit review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
