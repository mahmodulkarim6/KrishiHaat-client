"use client";

import * as React from "react";
import Link from "next/link";
import {
  Ban,
  CalendarDays,
  CheckCircle2,
  Eye,
  Info,
  MapPin,
  PackageCheck,
  Pencil,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  Trash2,
  TriangleAlert,
  Truck,
  Weight,
  Wheat,
} from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { BatchStatusBadge } from "@/components/status-badge";
import {
  ConfirmDialog,
  PageHeader,
  Panel,
  TableSkeleton,
} from "@/components/dashboard/ui";
import { EditBatchDialog } from "@/components/dashboard/operator/edit-batch-dialog";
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
import { apiFetch, getErrorMessage } from "@/lib/api";
import {
  BATCH_STATUSES,
  formatBDT,
  formatDate,
  formatNumber,
  isHarvestPassed,
} from "@/lib/constants";
import type { AppUser, Batch, BatchStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | BatchStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All Batches" },
  ...BATCH_STATUSES.map((status) => ({
    value: status as StatusFilter,
    label: status.charAt(0).toUpperCase() + status.slice(1),
  })),
];

const TRANSITION_COPY: Record<
  "dispatched" | "delivered" | "cancelled",
  {
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    icon: React.ReactNode;
  }
> = {
  dispatched: {
    title: "Mark this batch as dispatched?",
    description:
      "All confirmed orders for this batch will move to Dispatched so buyers can see their harvest is on the way. A dispatched batch can only move forward to Delivered.",
    confirmLabel: "Mark as Dispatched",
    destructive: false,
    icon: <Truck className="size-5" />,
  },
  delivered: {
    title: "Mark this batch as delivered?",
    description:
      "All dispatched orders for this batch will be marked as Delivered. Delivered is a final status and buyers will be able to leave reviews afterwards.",
    confirmLabel: "Mark as Delivered",
    destructive: false,
    icon: <PackageCheck className="size-5" />,
  },
  cancelled: {
    title: "Cancel this harvest batch?",
    description:
      "This action is permanent and cannot be undone. Every confirmed & paid order will be cancelled and marked as Refund Pending, and all pending unpaid orders will be cancelled. Open batches are also removed from buyer search immediately.",
    confirmLabel: "Yes, cancel this batch",
    destructive: true,
    icon: <TriangleAlert className="size-5" />,
  },
};

export default function OperatorMyBatchesPage() {
  const { user } = useDashboardUser();

  const batchesQuery = useAsyncData<Batch[]>(
    () => apiFetch<Batch[]>("/operator/batches"),
    []
  );
  const profileQuery = useAsyncData<AppUser & { isVerified?: boolean }>(
    () => apiFetch<AppUser & { isVerified?: boolean }>("/users/profile"),
    []
  );

  const isVerified = Boolean(profileQuery.data?.isVerified ?? user?.isVerified);
  const batches = React.useMemo(() => batchesQuery.data ?? [], [batchesQuery.data]);

  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [editingBatch, setEditingBatch] = React.useState<Batch | null>(null);
  const [deletingBatch, setDeletingBatch] = React.useState<Batch | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [transition, setTransition] = React.useState<{
    batch: Batch;
    nextStatus: "dispatched" | "delivered" | "cancelled";
  } | null>(null);
  const [transitioning, setTransitioning] = React.useState(false);

  const counts = React.useMemo(() => {
    const map: Record<string, number> = { all: batches.length };
    BATCH_STATUSES.forEach((status) => {
      map[status] = batches.filter((batch) => batch.status === status).length;
    });
    return map;
  }, [batches]);

  const filtered =
    statusFilter === "all"
      ? batches
      : batches.filter((batch) => batch.status === statusFilter);

  function replaceBatch(updated: Batch) {
    batchesQuery.setData((prev) =>
      prev
        ? prev.map((item) =>
            item._id === updated._id
              ? {
                  ...item,
                  ...updated,
                  soldKg: Math.max(0, updated.totalKg - updated.availableKg),
                }
              : item
          )
        : prev
    );
  }

  async function handleDelete() {
    if (!deletingBatch || deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/batches/${deletingBatch._id}`, { method: "DELETE" });
      toast.success("Batch deleted.");
      batchesQuery.setData((prev) =>
        prev ? prev.filter((item) => item._id !== deletingBatch._id) : prev
      );
      setDeletingBatch(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  async function handleTransition() {
    if (!transition || transitioning) return;
    const { batch, nextStatus } = transition;
    setTransitioning(true);
    try {
      const result = await apiFetch<{ batch: Batch; modifiedOrders: number }>(
        `/batches/${batch._id}/status`,
        { method: "PATCH", body: JSON.stringify({ status: nextStatus }) }
      );
      replaceBatch(result.batch);
      const orderNote =
        result.modifiedOrders > 0
          ? ` ${result.modifiedOrders} order${result.modifiedOrders === 1 ? "" : "s"} updated.`
          : "";
      toast.success(`Batch marked as ${nextStatus}.${orderNote}`);
      setTransition(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setTransitioning(false);
    }
  }

  function openTransition(batch: Batch, nextStatus: "dispatched" | "delivered" | "cancelled") {
    if (!isVerified) {
      toast.error("Your operator account must be verified by an admin first.");
      return;
    }
    setTransition({ batch, nextStatus });
  }

  const loading = batchesQuery.loading;

  return (
    <div>
      <PageHeader
        eyebrow="Operator Dashboard"
        title="My Harvest Batches"
        description="Edit open batches, move harvests through dispatch and delivery, or cancel a batch when plans change."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                batchesQuery.reload();
                profileQuery.reload();
              }}
              disabled={loading}
              className="rounded-full"
            >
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

      {!isVerified && !profileQuery.loading && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
          <p className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 size-4.5 shrink-0" />
            <span>
              <span className="font-semibold">Your account is awaiting verification.</span>{" "}
              You can view your batches, but editing, status changes and publishing
              unlock once an admin verifies your farm.
            </span>
          </p>
          <Button
            render={<Link href="/dashboard/operator" />}
            variant="outline"
            size="sm"
            className="shrink-0 rounded-full border-amber-300 bg-white/70 text-amber-900 hover:bg-white dark:border-amber-500/30 dark:bg-transparent dark:text-amber-100"
          >
            View status
          </Button>
        </div>
      )}

      <Panel className="overflow-hidden">
        {/* Status filter tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-muted/25 px-4 py-3">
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

        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : batchesQuery.error ? (
          <div className="p-5">
            <EmptyState
              icon={<Wheat className="size-6" />}
              title="Could not load your batches"
              description={batchesQuery.error}
              action={
                <Button variant="outline" onClick={batchesQuery.reload} className="rounded-full">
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
              title="You haven't listed any harvest batches yet"
              description={
                isVerified
                  ? "Create your first batch with a real harvest date, available quantity and farm-gate price. Buyers can start pre-ordering right away."
                  : "Once your operator account is verified by an admin, you can list your first harvest batch."
              }
              action={
                isVerified ? (
                  <Button render={<Link href="/dashboard/operator/add-batch" />} className="rounded-full">
                    <PlusCircle className="size-4" />
                    Add your first batch
                  </Button>
                ) : (
                  <Button render={<Link href="/dashboard/operator" />} variant="outline" className="rounded-full">
                    Back to overview
                  </Button>
                )
              }
              className="border-0 bg-transparent py-10 shadow-none"
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Wheat className="size-6" />}
              title={`No ${statusFilter} batches`}
              description={`You don't have any batches with the status "${statusFilter}" right now.`}
              action={
                <Button
                  variant="outline"
                  onClick={() => setStatusFilter("all")}
                  className="rounded-full"
                >
                  Show all batches
                </Button>
              }
              className="border-0 bg-transparent py-10 shadow-none"
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden xl:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Batch</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Harvest date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Orders</TableHead>
                    <TableHead className="pr-5 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((batch) => {
                    const soldKg = Math.max(0, batch.totalKg - batch.availableKg);
                    const isOpen = batch.status === "open";
                    const harvestPassed = isHarvestPassed(batch.harvestDate);
                    return (
                      <TableRow key={batch._id} className="align-top">
                        <TableCell className="max-w-[17rem] py-4 pl-5">
                          <div className="flex items-start gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={batch.image}
                              alt={batch.title}
                              className="size-12 shrink-0 rounded-xl object-cover"
                            />
                            <div className="min-w-0">
                              <Link
                                href={`/batches/${batch._id}`}
                                className="line-clamp-2 font-semibold text-foreground hover:text-primary"
                              >
                                {batch.title}
                              </Link>
                              <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="size-3" />
                                {batch.district} · {batch.cropName}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <p className="font-semibold text-foreground">
                            {formatBDT(batch.pricePerKg)}
                          </p>
                          <p className="text-xs text-muted-foreground">per kg</p>
                          <p className="mt-1 text-[0.68rem] text-muted-foreground">
                            Min {formatNumber(batch.minOrderKg)} kg · +{formatBDT(batch.deliveryCharge)}
                          </p>
                        </TableCell>
                        <TableCell className="min-w-[9rem]">
                          <p className="text-xs font-semibold text-foreground">
                            {formatNumber(soldKg)} sold / {formatNumber(batch.totalKg)} kg
                          </p>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{
                                width: `${Math.min(100, batch.totalKg ? (soldKg / batch.totalKg) * 100 : 0)}%`,
                              }}
                            />
                          </div>
                          <p className="mt-1 text-[0.68rem] text-muted-foreground">
                            {formatNumber(batch.availableKg)} kg available
                          </p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                            <CalendarDays className="size-3.5 text-muted-foreground" />
                            {formatDate(batch.harvestDate)}
                          </span>
                          {isOpen && harvestPassed && (
                            <p className="mt-1 text-[0.68rem] font-semibold text-destructive">
                              Date passed — orders closed
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          <BatchStatusBadge status={batch.status} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <p className="text-sm font-semibold text-foreground">
                            {formatNumber(batch.paidOrders ?? 0)} paid
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatNumber(batch.ordersCount ?? 0)} total attempt
                            {(batch.ordersCount ?? 0) === 1 ? "" : "s"}
                          </p>
                          <Link
                            href={`/dashboard/operator/my-batches/${batch._id}`}
                            className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                          >
                            <Eye className="size-3" />
                            View Orders
                          </Link>
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            {isOpen && (
                              <div className="flex flex-wrap justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  onClick={() => openTransition(batch, "dispatched")}
                                  disabled={!isVerified}
                                  className="rounded-full"
                                  title="Move confirmed orders to dispatched"
                                >
                                  <Truck className="size-3.5" />
                                  Mark Dispatched
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    if (!isVerified) {
                                      toast.error("Your operator account must be verified by an admin first.");
                                      return;
                                    }
                                    setEditingBatch(batch);
                                  }}
                                  disabled={!isVerified}
                                  className="rounded-full"
                                >
                                  <Pencil className="size-3.5" />
                                  Edit
                                </Button>
                              </div>
                            )}
                            {batch.status === "dispatched" && (
                              <Button
                                size="sm"
                                onClick={() => openTransition(batch, "delivered")}
                                disabled={!isVerified}
                                className="rounded-full"
                              >
                                <PackageCheck className="size-3.5" />
                                Mark Delivered
                              </Button>
                            )}
                            {isOpen && (
                              <div className="flex flex-wrap justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => openTransition(batch, "cancelled")}
                                  disabled={!isVerified}
                                  className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                  <Ban className="size-3.5" />
                                  Cancel Batch
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    if (!isVerified) {
                                      toast.error("Your operator account must be verified by an admin first.");
                                      return;
                                    }
                                    if (!batch.canDelete) {
                                      toast.error("This batch has confirmed orders and cannot be deleted.");
                                      return;
                                    }
                                    setDeletingBatch(batch);
                                  }}
                                  disabled={!isVerified || !batch.canDelete}
                                  title={
                                    batch.canDelete
                                      ? "Delete this batch"
                                      : "Batches with confirmed orders cannot be deleted"
                                  }
                                  className="rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                >
                                  <Trash2 className="size-3.5" />
                                  Delete
                                </Button>
                              </div>
                            )}
                            {(batch.status === "delivered" || batch.status === "cancelled") && (
                              <span className="inline-flex items-center gap-1 text-[0.68rem] font-medium text-muted-foreground">
                                <CheckCircle2 className="size-3" />
                                Final status — no further changes
                              </span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile / tablet cards */}
            <ul className="divide-y divide-border/70 xl:hidden">
              {filtered.map((batch) => {
                const soldKg = Math.max(0, batch.totalKg - batch.availableKg);
                const isOpen = batch.status === "open";
                const harvestPassed = isHarvestPassed(batch.harvestDate);
                return (
                  <li key={batch._id} className="p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={batch.image}
                        alt={batch.title}
                        className="size-16 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <Link
                            href={`/batches/${batch._id}`}
                            className="line-clamp-2 flex-1 text-sm font-semibold text-foreground hover:text-primary"
                          >
                            {batch.title}
                          </Link>
                          <BatchStatusBadge status={batch.status} />
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3" />
                            {batch.district}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="size-3" />
                            {formatDate(batch.harvestDate)}
                          </span>
                          <span className="font-semibold text-foreground">
                            {formatBDT(batch.pricePerKg)}/kg
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Stock progress */}
                    <div className="mt-3 rounded-xl bg-muted/50 p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">
                          {formatNumber(soldKg)} kg sold
                        </span>
                        <span className="text-muted-foreground">
                          {formatNumber(batch.availableKg)} kg available of{" "}
                          {formatNumber(batch.totalKg)} kg
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-background">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{
                            width: `${Math.min(100, batch.totalKg ? (soldKg / batch.totalKg) * 100 : 0)}%`,
                          }}
                        />
                      </div>
                      <p className="mt-2 text-[0.68rem] text-muted-foreground">
                        Min order {formatNumber(batch.minOrderKg)} kg · Delivery{" "}
                        {formatBDT(batch.deliveryCharge)} ·{" "}
                        {formatNumber(batch.paidOrders ?? 0)} paid of{" "}
                        {formatNumber(batch.ordersCount ?? 0)} order attempt
                        {(batch.ordersCount ?? 0) === 1 ? "" : "s"}
                      </p>
                    </div>

                    {isOpen && harvestPassed && (
                      <p className="mt-2 flex items-center gap-1.5 text-[0.7rem] font-semibold text-destructive">
                        <Info className="size-3.5" />
                        Harvest date has passed — buyers can no longer order from this batch.
                      </p>
                    )}

                    {/* Actions */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        render={<Link href={`/dashboard/operator/my-batches/${batch._id}`} />}
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                      >
                        <Eye className="size-3.5" />
                        View Orders
                      </Button>
                      {isOpen && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => openTransition(batch, "dispatched")}
                            disabled={!isVerified}
                            className="rounded-full"
                          >
                            <Truck className="size-3.5" />
                            Mark Dispatched
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (!isVerified) {
                                toast.error("Your operator account must be verified by an admin first.");
                                return;
                              }
                              setEditingBatch(batch);
                            }}
                            disabled={!isVerified}
                            className="rounded-full"
                          >
                            <Pencil className="size-3.5" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openTransition(batch, "cancelled")}
                            disabled={!isVerified}
                            className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Ban className="size-3.5" />
                            Cancel Batch
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (!isVerified) {
                                toast.error("Your operator account must be verified by an admin first.");
                                return;
                              }
                              if (!batch.canDelete) {
                                toast.error("This batch has confirmed orders and cannot be deleted.");
                                return;
                              }
                              setDeletingBatch(batch);
                            }}
                            disabled={!isVerified || !batch.canDelete}
                            title={
                              batch.canDelete
                                ? "Delete this batch"
                                : "Batches with confirmed orders cannot be deleted"
                            }
                            className="rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                            Delete
                          </Button>
                        </>
                      )}
                      {batch.status === "dispatched" && (
                        <Button
                          size="sm"
                          onClick={() => openTransition(batch, "delivered")}
                          disabled={!isVerified}
                          className="rounded-full"
                        >
                          <PackageCheck className="size-3.5" />
                          Mark Delivered
                        </Button>
                      )}
                    </div>
                    {!batch.canDelete && isOpen && (
                      <p className="mt-2 flex items-center gap-1.5 text-[0.68rem] text-muted-foreground">
                        <Weight className="size-3" />
                        Delete is disabled because this batch has confirmed orders. Cancel
                        the batch instead if you can no longer fulfil it.
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Panel>

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        Status flow: <span className="font-semibold text-foreground">Open → Dispatched → Delivered</span>{" "}
        (or <span className="font-semibold text-foreground">Open → Cancelled</span>). Delivered
        and Cancelled are final. Batches can only be edited while open, and only
        deleted when no confirmed orders exist.
      </p>

      {/* Edit dialog */}
      <EditBatchDialog
        batch={editingBatch}
        onOpenChange={(open) => {
          if (!open) setEditingBatch(null);
        }}
        onSaved={(updated) => {
          replaceBatch(updated);
        }}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deletingBatch)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletingBatch(null);
        }}
        title="Delete this harvest batch?"
        description={
          <>
            <span className="font-semibold text-foreground">{deletingBatch?.title}</span>{" "}
            will be permanently removed along with any unpaid order attempts. This is
            only allowed because the batch has no confirmed orders.
          </>
        }
        confirmLabel="Delete batch"
        onConfirm={handleDelete}
        loading={deleting}
        destructive
      />

      {/* Status transition confirmation */}
      <ConfirmDialog
        open={Boolean(transition)}
        onOpenChange={(open) => {
          if (!open && !transitioning) setTransition(null);
        }}
        title={transition ? TRANSITION_COPY[transition.nextStatus].title : ""}
        description={
          transition ? (
            <>
              <span className="font-semibold text-foreground">{transition.batch.title}</span>
              {" — "}
              {TRANSITION_COPY[transition.nextStatus].description}
              {transition.nextStatus === "cancelled" && (
                <span className="mt-2 block rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">
                  {transition.batch.paidOrders
                    ? `${transition.batch.paidOrders} confirmed paid order${transition.batch.paidOrders === 1 ? "" : "s"} will be cancelled with payment status Refund Pending.`
                    : "No confirmed paid orders will be affected."}
                </span>
              )}
            </>
          ) : null
        }
        confirmLabel={
          transition ? TRANSITION_COPY[transition.nextStatus].confirmLabel : "Confirm"
        }
        onConfirm={handleTransition}
        loading={transitioning}
        destructive={transition ? TRANSITION_COPY[transition.nextStatus].destructive : false}
      />
    </div>
  );
}
