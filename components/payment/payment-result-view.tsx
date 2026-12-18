"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Home,
  Loader2,
  Package,
  ReceiptText,
  RefreshCw,
  ShieldAlert,
  TriangleAlert,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { formatBDT, formatDateTime, formatNumber } from "@/lib/constants";
import type { Order } from "@/lib/types";
import { cn } from "@/lib/utils";

type Variant = "success" | "fail" | "cancel";

function PaymentResultContent({ variant }: { variant: Variant }) {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";
  const tranId = searchParams.get("tranId") || "";
  const batchId = searchParams.get("batchId") || "";
  const reason = searchParams.get("reason") || "";
  const status = searchParams.get("status") || "";
  const isRefundPending = variant === "success" && status === "refund_pending";

  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [order, setOrder] = React.useState<Order | null>(null);
  const [loadingOrder, setLoadingOrder] = React.useState(false);

  React.useEffect(() => {
    if (!orderId || sessionPending || !session?.user) return;
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingOrder(true);
    apiFetch<Order>(`/orders/${orderId}`)
      .then((data) => {
        if (active) setOrder(data);
      })
      .catch(() => {
        // Order summary is a nice-to-have; the result itself is already final.
      })
      .finally(() => {
        if (active) setLoadingOrder(false);
      });
    return () => {
      active = false;
    };
  }, [orderId, session, sessionPending]);

  const config =
    variant === "success"
      ? isRefundPending
        ? {
            tone: "amber",
            icon: <TriangleAlert className="size-12" strokeWidth={1.8} />,
            badge: "Payment received · Refund pending",
            title: "Your payment went through, but this batch just sold out",
            description:
              "Another buyer confirmed the last kilograms a moment before your payment was validated. You have NOT lost your money — your payment is recorded as VALID and your order is marked as Refund Pending.",
            iconBg: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
            ring: "ring-amber-200 dark:ring-amber-500/25",
          }
        : {
            tone: "green",
            icon: <CheckCircle2 className="size-12" strokeWidth={1.8} />,
            badge: "Payment successful",
            title: "Your pre-order is confirmed!",
            description:
              "Thank you for supporting Bangladeshi farmers. Your payment has been verified and your kilograms are now reserved. The farmer will harvest and dispatch your order around the harvest date — you can track every update from your dashboard.",
            iconBg: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
            ring: "ring-emerald-200 dark:ring-emerald-500/25",
          }
      : variant === "fail"
        ? {
            tone: "red",
            icon: <XCircle className="size-12" strokeWidth={1.8} />,
            badge: "Payment failed",
            title: "Your payment could not be completed",
            description:
              "The payment gateway did not confirm this transaction, so the order was not confirmed and no kilograms were reserved. No money has been taken for this attempt. You can try again from the batch page.",
            iconBg: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
            ring: "ring-rose-200 dark:ring-rose-500/25",
          }
        : {
            tone: "slate",
            icon: <Ban className="size-12" strokeWidth={1.8} />,
            badge: "Payment cancelled",
            title: "You cancelled the payment",
            description:
              "The checkout was closed before payment was completed, so the order was not confirmed and no money was deducted. Your kilograms were not reserved — feel free to pre-order again while the batch is still open.",
            iconBg: "bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300",
            ring: "ring-slate-200 dark:ring-slate-500/25",
          };

  const batchHref = batchId ? `/batches/${batchId}` : "/batches";
  const retryHref = batchId ? `/batches/${batchId}#pre-order` : "/batches";
  const myOrdersHref = "/dashboard/user/orders";

  return (
    <div className="container-shell flex justify-center py-12 sm:py-16">
      <div className="w-full max-w-2xl">
        <div
          className={cn(
            "relative overflow-hidden rounded-[2rem] border border-border bg-card p-6 text-center shadow-xl shadow-primary/5 ring-1 sm:p-10",
            config.ring
          )}
        >
          <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-50" />

          <div className="relative">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 16 }}
              className={cn(
                "mx-auto flex size-24 items-center justify-center rounded-full",
                config.iconBg
              )}
            >
              {config.icon}
            </motion.div>

            <span
              className={cn(
                "mt-5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase",
                config.iconBg
              )}
            >
              {config.badge}
            </span>

            <h1 className="mt-3 font-heading text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
              {config.title}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
              {config.description}
            </p>

            {isRefundPending && (
              <div className="mx-auto mt-5 max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left text-sm text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-100">
                <p className="flex items-center gap-2 font-semibold">
                  <ShieldAlert className="size-4.5 shrink-0" />
                  What happens next?
                </p>
                <ul className="mt-2 space-y-1.5 pl-6 text-xs leading-relaxed marker:text-amber-500">
                  <li>Your payment is safely recorded as VALID against this transaction.</li>
                  <li>The order is marked Cancelled with payment status Refund Pending.</li>
                  <li>
                    Our team will process your refund to the original payment method.
                    Keep your transaction ID (shown below) for reference.
                  </li>
                  <li>You can also pre-order from another open batch right away.</li>
                </ul>
              </div>
            )}

            {variant === "fail" && reason && (
              <div className="mx-auto mt-5 flex max-w-xl items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-left text-sm text-rose-800 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-200">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <p>
                  <span className="font-semibold">Gateway message: </span>
                  {reason}
                </p>
              </div>
            )}

            {/* Order summary */}
            {(order || loadingOrder) && (
              <div className="mx-auto mt-7 max-w-xl rounded-2xl border border-border bg-background/80 p-4 text-left sm:p-5">
                {loadingOrder && !order ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    Loading order summary...
                  </div>
                ) : order ? (
                  <>
                    <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                      <ReceiptText className="size-3.5" />
                      Order summary
                    </p>
                    <div className="mt-3 flex items-start gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={order.image}
                        alt={order.batchTitle}
                        className="size-16 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 font-heading text-base leading-snug font-semibold text-foreground">
                          {order.batchTitle}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {order.farmName} · {order.deliveryDistrict}
                        </p>
                        <p className="mt-1 text-sm font-bold text-primary">
                          {formatNumber(order.quantityKg)} kg · {formatBDT(order.totalAmount)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-1 text-[0.68rem] font-bold uppercase",
                          order.paymentStatus === "paid"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : order.paymentStatus === "refund_pending"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300"
                        )}
                      >
                        {order.paymentStatus === "refund_pending"
                          ? "Refund pending"
                          : order.paymentStatus === "paid"
                            ? "Paid"
                            : "Unpaid"}
                      </span>
                    </div>
                    <dl className="mt-4 grid gap-2 border-t border-dashed border-border pt-3 text-xs sm:grid-cols-2">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted-foreground">Order status</dt>
                        <dd className="font-semibold capitalize">{order.status}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted-foreground">Order placed</dt>
                        <dd className="font-semibold">{formatDateTime(order.createdAt)}</dd>
                      </div>
                    </dl>
                  </>
                ) : null}
              </div>
            )}

            {/* Transaction references */}
            {(tranId || orderId) && (
              <div className="mx-auto mt-5 flex max-w-xl flex-wrap items-center justify-center gap-x-5 gap-y-1.5 rounded-2xl bg-muted/60 px-4 py-3 text-xs text-muted-foreground">
                {tranId && (
                  <span>
                    Transaction ID:{" "}
                    <span className="font-mono font-semibold text-foreground">{tranId}</span>
                  </span>
                )}
                {orderId && (
                  <span>
                    Order ID:{" "}
                    <span className="font-mono font-semibold text-foreground">
                      …{orderId.slice(-8)}
                    </span>
                  </span>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              {variant === "success" && !isRefundPending ? (
                <>
                  <Button
                    render={<Link href={myOrdersHref} />}
                    size="xl"
                    className="h-11 rounded-full px-6 shadow-lg shadow-primary/20"
                  >
                    <Package className="size-4.5" />
                    View My Orders
                  </Button>
                  <Button
                    render={<Link href="/batches" />}
                    variant="outline"
                    size="xl"
                    className="h-11 rounded-full border-primary/20 px-6"
                  >
                    Browse More Harvests
                    <ArrowRight className="size-4.5" />
                  </Button>
                </>
              ) : variant === "success" && isRefundPending ? (
                <>
                  <Button
                    render={<Link href={myOrdersHref} />}
                    size="xl"
                    className="h-11 rounded-full px-6 shadow-lg shadow-primary/20"
                  >
                    <Package className="size-4.5" />
                    View My Orders
                  </Button>
                  <Button
                    render={<Link href="/batches" />}
                    variant="outline"
                    size="xl"
                    className="h-11 rounded-full border-primary/20 px-6"
                  >
                    Pre-order another batch
                    <ArrowRight className="size-4.5" />
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    render={<Link href={retryHref} />}
                    size="xl"
                    className="h-11 rounded-full px-6 shadow-lg shadow-primary/20"
                  >
                    <RefreshCw className="size-4.5" />
                    {batchId ? "Try Again" : "Browse Open Batches"}
                  </Button>
                  <Button
                    render={<Link href={myOrdersHref} />}
                    variant="outline"
                    size="xl"
                    className="h-11 rounded-full border-primary/20 px-6"
                  >
                    <Clock className="size-4.5" />
                    View My Orders
                  </Button>
                </>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
              {batchId && variant !== "success" && (
                <Link href={batchHref} className="font-medium underline-offset-4 hover:text-primary hover:underline">
                  Back to batch details
                </Link>
              )}
              <Link href="/" className="inline-flex items-center gap-1 font-medium underline-offset-4 hover:text-primary hover:underline">
                <Home className="size-3.5" />
                Back to Home
              </Link>
              {!session?.user && !sessionPending && (
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent(isRefundPending || variant === "success" ? myOrdersHref : "/batches")}`}
                  className="font-medium underline-offset-4 hover:text-primary hover:underline"
                >
                  Login to view your orders
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PaymentResultView({ variant }: { variant: Variant }) {
  return (
    <React.Suspense
      fallback={
        <div className="container-shell flex justify-center py-16">
          <div className="h-[30rem] w-full max-w-2xl animate-pulse rounded-[2rem] border border-border bg-card" />
        </div>
      }
    >
      <PaymentResultContent variant={variant} />
    </React.Suspense>
  );
}
