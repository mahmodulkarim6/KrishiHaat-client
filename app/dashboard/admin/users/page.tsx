"use client";

import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  BadgeX,
  Hourglass,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { ConfirmDialog, PageHeader, Panel, TableSkeleton } from "@/components/dashboard/ui";
import { useAsyncData } from "@/components/dashboard/use-dashboard";
import { RoleBadge, UserAvatar } from "@/components/site-header";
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
import { apiFetch, getErrorMessage } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/constants";
import type { AppUser } from "@/lib/types";
import { cn } from "@/lib/utils";

type RoleFilter = "all" | "user" | "operator" | "admin";

const ROLE_TABS: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "All Users" },
  { value: "user", label: "Buyers" },
  { value: "operator", label: "Operators" },
  { value: "admin", label: "Admins" },
];

function AdminUsersContent() {
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role");
  const { data, loading, error, reload, setData } = useAsyncData<AppUser[]>(
    () => apiFetch<AppUser[]>("/admin/users"),
    []
  );

  const [roleFilter, setRoleFilter] = React.useState<RoleFilter>(
    initialRole === "user" || initialRole === "operator" || initialRole === "admin"
      ? initialRole
      : "all"
  );
  const [search, setSearch] = React.useState("");
  const [verifyTarget, setVerifyTarget] = React.useState<{
    user: AppUser;
    nextValue: boolean;
  } | null>(null);
  const [verifying, setVerifying] = React.useState(false);

  const users = React.useMemo(() => data ?? [], [data]);

  const counts = React.useMemo(() => {
    const map: Record<RoleFilter, number> = {
      all: users.length,
      user: 0,
      operator: 0,
      admin: 0,
    };
    users.forEach((user) => {
      const role = (user.role || "user") as RoleFilter;
      if (role in map) map[role] += 1;
    });
    return map;
  }, [users]);

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== "all" && (user.role || "user") !== roleFilter) return false;
      if (!term) return true;
      return `${user.name} ${user.email} ${user.farmName || ""} ${user.phone || ""} ${user.district || ""}`
        .toLowerCase()
        .includes(term);
    });
  }, [users, roleFilter, search]);

  const pendingCount = users.filter((u) => u.role === "operator" && !u.isVerified).length;

  async function handleVerify() {
    if (!verifyTarget || verifying) return;
    const { user, nextValue } = verifyTarget;
    const id = user._id || user.id;
    if (!id) return;
    setVerifying(true);
    try {
      await apiFetch(`/admin/users/${id}/verify`, {
        method: "PATCH",
        body: JSON.stringify({ isVerified: nextValue }),
      });
      setData((prev) =>
        prev
          ? prev.map((item) =>
              (item._id || item.id) === id ? { ...item, isVerified: nextValue } : item
            )
          : prev
      );
      toast.success(
        nextValue
          ? `${user.farmName || user.name} is now verified and can add batches.`
          : `${user.farmName || user.name} has been unverified. Batch management is locked.`
      );
      setVerifyTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin Dashboard"
        title="Users & Operators"
        description="Review every registered account. Only operator accounts can be verified or unverified — verified operators can publish and manage harvest batches."
        actions={
          <Button variant="outline" onClick={reload} disabled={loading} className="rounded-full">
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      {/* Mini stats */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "All accounts",
            value: counts.all,
            icon: Users,
            tone: "bg-leaf-soft text-primary",
          },
          {
            label: "Buyers",
            value: counts.user,
            icon: UserRound,
            tone: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
          },
          {
            label: "Operators",
            value: counts.operator,
            icon: Store,
            tone: "bg-[#fbe9cd] text-[#b0670f] dark:bg-amber-500/15 dark:text-amber-300",
          },
          {
            label: "Pending verification",
            value: pendingCount,
            icon: Hourglass,
            tone:
              pendingCount > 0
                ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200"
                : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-sm"
            >
              <span className={cn("flex size-10 items-center justify-center rounded-xl", stat.tone)}>
                <Icon className="size-5" />
              </span>
              <div>
                <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                <p className="font-heading text-xl font-bold text-foreground">
                  {loading ? "—" : formatNumber(stat.value)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <Panel className="overflow-hidden">
        {/* Tabs + search */}
        <div className="flex flex-col gap-3 border-b border-border bg-muted/25 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {ROLE_TABS.map((tab) => {
              const active = roleFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setRoleFilter(tab.value)}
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
                    {counts[tab.value]}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email, farm..."
              aria-label="Search users"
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

        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : error ? (
          <div className="p-5">
            <EmptyState
              icon={<Users className="size-6" />}
              title="Could not load users"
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
              icon={<Users className="size-6" />}
              title="No accounts match your filters"
              description="Try a different role tab or clear your search term."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setRoleFilter("all");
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
                    <TableHead className="pl-5">User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Farm / District</TableHead>
                    <TableHead>Verification</TableHead>
                    <TableHead className="pr-5 text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((user) => {
                    const id = user._id || user.id || "";
                    const isOperator = user.role === "operator";
                    return (
                      <TableRow key={id} className="align-middle">
                        <TableCell className="max-w-[16rem] py-3.5 pl-5">
                          <div className="flex items-center gap-3">
                            <UserAvatar name={user.name} image={user.image} className="size-10" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-foreground">
                                {user.name}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                Joined {formatDate(user.createdAt)}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <RoleBadge role={user.role} />
                        </TableCell>
                        <TableCell className="max-w-[14rem]">
                          <p className="flex items-center gap-1.5 truncate text-xs text-foreground">
                            <Mail className="size-3.5 shrink-0 text-muted-foreground" />
                            <span className="truncate">{user.email}</span>
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Phone className="size-3.5 shrink-0" />
                            {user.phone || "—"}
                          </p>
                        </TableCell>
                        <TableCell className="max-w-[13rem]">
                          {isOperator ? (
                            <>
                              <p className="flex items-center gap-1.5 truncate text-xs font-semibold text-foreground">
                                <Store className="size-3.5 shrink-0 text-muted-foreground" />
                                <span className="truncate">{user.farmName || "—"}</span>
                              </p>
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                                <MapPin className="size-3.5 shrink-0" />
                                {user.district || "—"}
                              </p>
                            </>
                          ) : (
                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <MapPin className="size-3.5 shrink-0" />
                              {user.district || "—"}
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          {isOperator ? (
                            user.isVerified ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                                <BadgeCheck className="size-3.5" />
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                                <Hourglass className="size-3.5" />
                                Pending
                              </span>
                            )
                          ) : (
                            <span className="text-xs text-muted-foreground">Not applicable</span>
                          )}
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          {isOperator ? (
                            user.isVerified ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setVerifyTarget({ user, nextValue: false })}
                                className="rounded-full border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10"
                              >
                                <BadgeX className="size-3.5" />
                                Unverify
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                onClick={() => setVerifyTarget({ user, nextValue: true })}
                                className="rounded-full shadow-sm shadow-primary/20"
                              >
                                <ShieldCheck className="size-3.5" />
                                Verify operator
                              </Button>
                            )
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-border/70 lg:hidden">
              {filtered.map((user) => {
                const id = user._id || user.id || "";
                const isOperator = user.role === "operator";
                return (
                  <li key={id} className="p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <UserAvatar name={user.name} image={user.image} className="size-11" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="truncate font-semibold text-foreground">{user.name}</p>
                          <RoleBadge role={user.role} />
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                          <Mail className="size-3 shrink-0" />
                          <span className="truncate">{user.email}</span>
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Phone className="size-3" />
                          {user.phone || "—"}
                          <span className="mx-1">·</span>
                          <MapPin className="size-3" />
                          {user.district || "—"}
                        </p>
                        {isOperator && (
                          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                              <Store className="size-3" />
                              {user.farmName || "Unnamed farm"}
                            </span>
                            {user.isVerified ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[0.65rem] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                                <BadgeCheck className="size-3" />
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[0.65rem] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                                <Hourglass className="size-3" />
                                Pending
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                    {isOperator && (
                      <div className="mt-3">
                        {user.isVerified ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setVerifyTarget({ user, nextValue: false })}
                            className="w-full rounded-full border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10"
                          >
                            <BadgeX className="size-3.5" />
                            Unverify operator
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => setVerifyTarget({ user, nextValue: true })}
                            className="w-full rounded-full"
                          >
                            <ShieldCheck className="size-3.5" />
                            Verify operator
                          </Button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Panel>

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
        Verified operators can create, edit, dispatch and cancel batches. Unverified
        operators keep their account but every batch-management action is blocked until
        they are verified again. Admin accounts cannot be created from the public
        registration page.
      </p>

      <ConfirmDialog
        open={Boolean(verifyTarget)}
        onOpenChange={(open) => {
          if (!open && !verifying) setVerifyTarget(null);
        }}
        title={
          verifyTarget?.nextValue
            ? "Verify this operator?"
            : "Unverify this operator?"
        }
        description={
          verifyTarget ? (
            verifyTarget.nextValue ? (
              <>
                <span className="font-semibold text-foreground">
                  {verifyTarget.user.farmName || verifyTarget.user.name}
                </span>{" "}
                ({verifyTarget.user.email}) will become a{" "}
                <span className="font-semibold text-foreground">verified operator</span>.
                They will immediately be able to publish new harvest batches and manage
                their existing ones.
              </>
            ) : (
              <>
                <span className="font-semibold text-foreground">
                  {verifyTarget.user.farmName || verifyTarget.user.name}
                </span>{" "}
                ({verifyTarget.user.email}) will lose verified status and will not be
                able to add, edit, dispatch, cancel or delete any batch until verified
                again. Existing listings remain visible to buyers.
              </>
            )
          ) : null
        }
        confirmLabel={
          verifying
            ? "Saving..."
            : verifyTarget?.nextValue
              ? "Verify operator"
              : "Unverify operator"
        }
        onConfirm={handleVerify}
        loading={verifying}
        destructive={!verifyTarget?.nextValue}
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div>
          <PageHeader eyebrow="Admin Dashboard" title="Users & Operators" />
          <Panel className="overflow-hidden">
            <TableSkeleton rows={6} cols={5} />
          </Panel>
        </div>
      }
    >
      <AdminUsersContent />
    </Suspense>
  );
}
