"use client";

import * as React from "react";
import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  RefreshCw,
  ReceiptText,
  ShieldCheck,
  TriangleAlert,
  Wallet,
} from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PaymentRecordStatusBadge } from "@/components/status-badge";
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
import { formatBDT, formatDateTime, formatNumber } from "@/lib/constants";
import type { PaymentRecord, PaymentRecordStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const FILTERS: { value: "ALL" | PaymentRecordStatus; label: string }[] = [
  { value: "ALL", label: "All Payments" },
  { value: "VALID", label: "VALID" },
  { value: "FAILED", label: "FAILED" },
  { value: "CANCELLED", label: "CANCELLED" },
];

const FILTER_STYLES: Record<string, { active: string; dot: string }> = {
  ALL: { active: "bg-primary text-primary-foreground", dot: "bg-white/70" },
  VALID: {
    active: "bg-emerald-600 text-white dark:bg-emerald-500",
    dot: "bg-emerald-200",
  },
  FAILED: { active: "bg-rose-600 text-white dark:bg-rose-500", dot: "bg-rose-200" },
  CANCELLED: {
    active: "bg-slate-700 text-white dark:bg-slate-500",
    dot: "bg-slate-300",
  },
};

export default function UserPaymentsPage() {
  const { data, loading, error, reload } = useAsyncData<PaymentRecord[]>(
    () => apiFetch<PaymentRecord[]>("/payments/my"),
    []
  );
  const [filter, setFilter] = React.useState<"ALL" | PaymentRecordStatus>("ALL");

  const payments = data ?? [];
  const filtered =
    filter === "ALL" ? payments : payments.filter((p) => p.status === filter);

  const validPayments = payments.filter((p) => p.status === "VALID");
  const totalValid = validPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const failedCount = payments.filter((p) => p.status === "FAILED").length;
  const cancelledCount = payments.filter((p) => p.status === "CANCELLED").length;

  return (
    <div>
      <PageHeader
        eyebrow="Buyer Dashboard"
        title="Payment History"
        description="Every payment attempt made through the secure checkout — successful, failed or cancelled."
        actions={
          <Button variant="outline" onClick={reload} disabled={loading} className="rounded-full">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Paid"
          value={formatBDT(totalValid)}
          hint={`${validPayments.length} valid transaction${validPayments.length === 1 ? "" : "s"}`}
          icon={<Wallet className="size-5" />}
          tone="green"
          loading={loading}
        />
        <StatCard
          label="Valid Payments"
          value={formatNumber(validPayments.length)}
          hint="Successfully confirmed payments"
          icon={<CheckCircle2 className="size-5" />}
          tone="blue"
          loading={loading}
        />
        <StatCard
          label="Failed Attempts"
          value={formatNumber(failedCount)}
          hint="No money was taken for these"
          icon={<TriangleAlert className="size-5" />}
          tone="rose"
          loading={loading}
        />
        <StatCard
          label="Cancelled"
          value={formatNumber(cancelledCount)}
          hint="Checkout closed before payment"
          icon={<Ban className="size-5" />}
          tone="amber"
          loading={loading}
        />
      </div>

      <Panel className="overflow-hidden">
        {/* Status filter tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-muted/25 px-4 py-3">
          {FILTERS.map((item) => {
            const active = filter === item.value;
            const count =
              item.value === "ALL"
                ? payments.length
                : payments.filter((p) => p.status === item.value).length;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                aria-pressed={active}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wide transition-colors",
                  active
                    ? FILTER_STYLES[item.value].active
                    : "bg-background text-muted-foreground ring-1 ring-border hover:text-foreground"
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px text-[0.65rem]",
                    active
                      ? `bg-white/20 ${FILTER_STYLES[item.value].dot}`
                      : "bg-muted text-muted-foreground"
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
              icon={<CreditCard className="size-6" />}
              title="Could not load your payments"
              description={error}
              action={
                <Button variant="outline" onClick={reload} className="rounded-full">
                  Try again
                </Button>
              }
              className="border-0 bg-transparent py-8 shadow-none"
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<ReceiptText className="size-6" />}
              title={
                payments.length === 0
                  ? "No payment attempts yet"
                  : `No ${filter === "ALL" ? "" : filter.toLowerCase()} payments`
              }
              description={
                payments.length === 0
                  ? "Once you pre-order a harvest batch, your payment records will appear here."
                  : "Try selecting a different payment status filter."
              }
              action={
                payments.length === 0 ? (
                  <Button render={<Link href="/batches" />} className="rounded-full">
                    Browse harvest batches
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => setFilter("ALL")} className="rounded-full">
                    Show all payments
                  </Button>
                )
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
                    <TableHead className="pl-5">Transaction</TableHead>
                    <TableHead>Harvest</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead className="pr-5">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((payment) => (
                    <TableRow key={payment._id}>
                      <TableCell className="py-3.5 pl-5">
                        <p className="font-mono text-xs font-semibold text-foreground">
                          {payment.tranId}
                        </p>
                        {payment.valId && (
                          <p className="mt-0.5 max-w-[11rem] truncate font-mono text-[0.65rem] text-muted-foreground">
                            {payment.valId}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-foreground">{payment.cropName}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {payment.operatorEmail}
                        </p>
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {formatBDT(payment.amount)}
                      </TableCell>
                      <TableCell>
                        <PaymentRecordStatusBadge status={payment.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {payment.cardType || "—"}
                      </TableCell>
                      <TableCell className="pr-5 text-xs text-muted-foreground">
                        {formatDateTime(payment.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-border/70 md:hidden">
              {filtered.map((payment) => (
                <li key={payment._id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{payment.cropName}</p>
                      <p className="mt-0.5 truncate font-mono text-[0.68rem] text-muted-foreground">
                        {payment.tranId}
                      </p>
                    </div>
                    <PaymentRecordStatusBadge status={payment.status} />
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <div>
                      <p className="font-heading text-lg font-bold text-foreground">
                        {formatBDT(payment.amount)}
                      </p>
                      <p className="text-[0.68rem] text-muted-foreground">
                        {payment.cardType || "—"} · {formatDateTime(payment.createdAt)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
        <p className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-leaf" />
          All payments are processed securely through SSLCommerz. Only VALID
          payments are counted towards your total spent.
        </p>
        <Link
          href="/dashboard/user/orders"
          className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
        >
          View my orders
          <ExternalLink className="size-3" />
        </Link>
      </div>
    </div>
  );
}
