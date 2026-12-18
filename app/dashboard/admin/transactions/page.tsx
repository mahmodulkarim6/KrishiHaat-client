"use client";

import * as React from "react";
import {
  Ban,
  Banknote,
  CheckCircle2,
  CreditCard,
  ReceiptText,
  RefreshCw,
  Search,
  ShieldCheck,
  TriangleAlert,
  X,
} from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PaymentRecordStatusBadge } from "@/components/status-badge";
import { PageHeader, Panel, StatCard, TableSkeleton } from "@/components/dashboard/ui";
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
import { formatBDT, formatDateTime, formatNumber } from "@/lib/constants";
import type { AdminPaymentsResponse, PaymentRecord, PaymentRecordStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type Filter = "ALL" | PaymentRecordStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All Transactions" },
  { value: "VALID", label: "VALID" },
  { value: "FAILED", label: "FAILED" },
  { value: "CANCELLED", label: "CANCELLED" },
];

const FILTER_ACTIVE: Record<Filter, string> = {
  ALL: "bg-primary text-primary-foreground shadow-sm shadow-primary/20",
  VALID: "bg-emerald-600 text-white shadow-sm dark:bg-emerald-500",
  FAILED: "bg-rose-600 text-white shadow-sm dark:bg-rose-500",
  CANCELLED: "bg-slate-700 text-white shadow-sm dark:bg-slate-500",
};

export default function AdminTransactionsPage() {
  const { data, loading, error, reload } = useAsyncData<AdminPaymentsResponse>(
    () => apiFetch<AdminPaymentsResponse>("/admin/payments"),
    []
  );

  const [filter, setFilter] = React.useState<Filter>("ALL");
  const [search, setSearch] = React.useState("");

  const payments = React.useMemo(() => data?.payments ?? [], [data]);

  const counts = React.useMemo(() => {
    const map: Record<Filter, number> = {
      ALL: payments.length,
      VALID: 0,
      FAILED: 0,
      CANCELLED: 0,
    };
    payments.forEach((payment) => {
      if (payment.status in map) map[payment.status] += 1;
    });
    return map;
  }, [payments]);

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    return payments.filter((payment) => {
      if (filter !== "ALL" && payment.status !== filter) return false;
      if (!term) return true;
      return `${payment.tranId} ${payment.valId || ""} ${payment.buyerEmail} ${payment.operatorEmail} ${payment.cropName} ${payment.cardType || ""}`
        .toLowerCase()
        .includes(term);
    });
  }, [payments, filter, search]);

  const filteredTotal = useMemoTotal(filtered);

  return (
    <div>
      <PageHeader
        eyebrow="Admin Dashboard"
        title="Transactions"
        description="Every payment attempt recorded by the server. Only VALID transactions count towards platform revenue — including payments kept as VALID for orders awaiting a refund."
        actions={
          <Button variant="outline" onClick={reload} disabled={loading} className="rounded-full">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      {/* Stat cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Valid Revenue"
          value={formatBDT(data?.totalValidRevenue ?? 0)}
          hint="Sum of all VALID payment records"
          icon={<Banknote className="size-5" />}
          tone="green"
          loading={loading}
        />
        <StatCard
          label="Valid Transactions"
          value={formatNumber(data?.validCount ?? counts.VALID)}
          hint="Successfully validated payments"
          icon={<CheckCircle2 className="size-5" />}
          tone="blue"
          loading={loading}
        />
        <StatCard
          label="Failed Transactions"
          value={formatNumber(counts.FAILED)}
          hint="Gateway declined or failed payments"
          icon={<TriangleAlert className="size-5" />}
          tone="rose"
          loading={loading}
        />
        <StatCard
          label="Cancelled Transactions"
          value={formatNumber(counts.CANCELLED)}
          hint="Checkout closed before payment"
          icon={<Ban className="size-5" />}
          tone="amber"
          loading={loading}
        />
      </div>

      <Panel className="overflow-hidden">
        {/* Filter bar */}
        <div className="flex flex-col gap-3 border-b border-border bg-muted/25 px-4 py-3.5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map((item) => {
              const active = filter === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wide transition-colors",
                    active
                      ? FILTER_ACTIVE[item.value]
                      : "bg-background text-muted-foreground ring-1 ring-border hover:text-foreground"
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-px text-[0.65rem]",
                      active
                        ? "bg-white/20 text-white"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {counts[item.value]}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative w-full xl:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search transaction, buyer, operator..."
              aria-label="Search transactions"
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

        {/* Filtered result summary */}
        {!loading && !error && payments.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-2.5 text-xs text-muted-foreground">
            <span>
              Showing{" "}
              <span className="font-semibold text-foreground">{formatNumber(filtered.length)}</span>{" "}
              of {formatNumber(payments.length)} transaction
              {payments.length === 1 ? "" : "s"}
              {filter !== "ALL" ? ` · ${filter}` : ""}
              {search.trim() ? ` · matching "${search.trim()}"` : ""}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-leaf" />
              {filter === "VALID" || filter === "ALL" ? (
                <>
                  VALID total shown:{" "}
                  <span className="font-bold text-foreground">{formatBDT(filteredTotal)}</span>
                </>
              ) : (
                <>
                  {filter} amount:{" "}
                  <span className="font-bold text-foreground">{formatBDT(filteredTotal)}</span>
                </>
              )}
            </span>
          </div>
        )}

        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : error ? (
          <div className="p-5">
            <EmptyState
              icon={<ReceiptText className="size-6" />}
              title="Could not load transactions"
              description={error}
              action={
                <Button variant="outline" onClick={reload} className="rounded-full">
                  Try again
                </Button>
              }
              className="border-0 bg-transparent py-8 shadow-none"
            />
          </div>
        ) : payments.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<CreditCard className="size-6" />}
              title="No transactions recorded yet"
              description="Payment attempts will appear here as soon as buyers start checking out harvest batches."
              className="border-0 bg-transparent py-10 shadow-none"
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<ReceiptText className="size-6" />}
              title="No transactions match your filters"
              description="Try a different status tab or clear your search term."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setFilter("ALL");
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
                    <TableHead className="pl-5">Transaction</TableHead>
                    <TableHead>Buyer</TableHead>
                    <TableHead>Harvest &amp; operator</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead className="pr-5">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((payment) => (
                    <TableRow key={payment._id} className="align-middle">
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
                      <TableCell className="max-w-[13rem] text-xs text-muted-foreground">
                        <span className="block truncate">{payment.buyerEmail}</span>
                      </TableCell>
                      <TableCell className="max-w-[14rem]">
                        <p className="text-sm font-semibold text-foreground">
                          {payment.cropName}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {payment.operatorEmail}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-semibold text-foreground">
                        {formatBDT(payment.amount)}
                        <span className="ml-1 text-[0.65rem] font-normal text-muted-foreground">
                          {payment.currency || "BDT"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <PaymentRecordStatusBadge status={payment.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {payment.cardType || "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap pr-5 text-xs text-muted-foreground">
                        {formatDateTime(payment.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-border/70 lg:hidden">
              {filtered.map((payment) => (
                <li key={payment._id} className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{payment.cropName}</p>
                      <p className="mt-0.5 truncate font-mono text-[0.68rem] text-muted-foreground">
                        {payment.tranId}
                      </p>
                    </div>
                    <PaymentRecordStatusBadge status={payment.status} />
                  </div>
                  <div className="mt-3 rounded-xl bg-muted/50 p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-heading text-lg font-bold text-foreground">
                        {formatBDT(payment.amount)}
                      </span>
                      <span className="text-muted-foreground">
                        {payment.cardType || "—"} · {formatDateTime(payment.createdAt)}
                      </span>
                    </div>
                    <div className="mt-2 space-y-1 border-t border-dashed border-border pt-2 text-muted-foreground">
                      <p className="truncate">
                        <span className="font-semibold text-foreground">Buyer:</span>{" "}
                        {payment.buyerEmail}
                      </p>
                      <p className="truncate">
                        <span className="font-semibold text-foreground">Operator:</span>{" "}
                        {payment.operatorEmail}
                      </p>
                      {payment.valId && (
                        <p className="truncate font-mono text-[0.65rem]">
                          {payment.valId}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
        Payment records are created by the payment gateway callback. FAILED and
        CANCELLED records never reduce batch stock, and a VALID payment is kept even
        when the batch sold out mid-payment — in that case its order is marked
        Cancelled with payment status Refund Pending.
      </p>
    </div>
  );
}

function useMemoTotal(payments: PaymentRecord[]) {
  return React.useMemo(
    () => payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
    [payments]
  );
}
