"use client";

import * as React from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*                                 PageHeader                                 */
/* -------------------------------------------------------------------------- */

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[0.68rem] font-bold tracking-[0.16em] text-primary uppercase">
            {eyebrow}
          </p>
        )}
        <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-[1.75rem]">
          {title}
        </h2>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  StatCard                                  */
/* -------------------------------------------------------------------------- */

type Tone = "green" | "amber" | "blue" | "rose" | "violet" | "slate" | "dark";

const TONES: Record<Tone, { icon: string; bar: string; glow: string }> = {
  green: {
    icon: "bg-leaf-soft text-primary dark:bg-emerald-500/15 dark:text-emerald-300",
    bar: "bg-primary",
    glow: "from-emerald-50/70 dark:from-emerald-500/10",
  },
  amber: {
    icon: "bg-[#fbe9cd] text-[#b0670f] dark:bg-amber-500/15 dark:text-amber-300",
    bar: "bg-[#e79a2d]",
    glow: "from-amber-50/70 dark:from-amber-500/10",
  },
  blue: {
    icon: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    bar: "bg-sky-500",
    glow: "from-sky-50/70 dark:from-sky-500/10",
  },
  rose: {
    icon: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
    bar: "bg-rose-500",
    glow: "from-rose-50/70 dark:from-rose-500/10",
  },
  violet: {
    icon: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
    bar: "bg-violet-500",
    glow: "from-violet-50/70 dark:from-violet-500/10",
  },
  slate: {
    icon: "bg-muted text-foreground",
    bar: "bg-muted-foreground",
    glow: "from-muted/60 dark:from-white/5",
  },
  dark: {
    icon: "bg-white/10 text-[#f3c66a] ring-1 ring-white/10",
    bar: "bg-[#e79a2d]",
    glow: "",
  },
};

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "green",
  loading = false,
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: React.ReactNode;
  tone?: Tone;
  loading?: boolean;
  className?: string;
}) {
  const t = TONES[tone];
  const featured = tone === "dark";
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-5 shadow-sm transition-shadow hover:shadow-md",
        featured
          ? "border-[#143222] bg-[#143222] text-[#f6fbf4] shadow-[#143222]/15 dark:border-emerald-500/30"
          : "border-border bg-card",
        className
      )}
    >
      {featured ? (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#22663d] via-[#143222] to-[#0e2418]" />
      ) : (
        <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent", t.glow)} />
      )}
      <span className={cn("absolute top-0 left-0 h-full w-1", t.bar)} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              "text-xs font-semibold tracking-wide uppercase",
              featured ? "text-[#b9d3c1]" : "text-muted-foreground"
            )}
          >
            {label}
          </p>
          {loading ? (
            <Skeleton className={cn("mt-2 h-8 w-24", featured && "bg-white/15")} />
          ) : (
            <p
              className={cn(
                "font-feature-numeric mt-1.5 font-heading text-[1.75rem] leading-none font-bold tracking-tight",
                featured ? "text-[#f3c66a]" : "text-foreground"
              )}
            >
              {value}
            </p>
          )}
          {hint && !loading && (
            <div
              className={cn(
                "mt-2 text-xs leading-snug",
                featured ? "text-[#b9d3c1]" : "text-muted-foreground"
              )}
            >
              {hint}
            </div>
          )}
        </div>
        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl", t.icon)}>
          {icon}
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                ConfirmDialog                               */
/* -------------------------------------------------------------------------- */

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  loading = false,
  destructive = true,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  loading?: boolean;
  destructive?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!loading) onOpenChange(next);
      }}
    >
      <AlertDialogContent className="data-[size=default]:sm:max-w-lg">
        <AlertDialogHeader>
          <AlertDialogMedia
            className={cn(
              destructive
                ? "bg-destructive/10 text-destructive"
                : "bg-leaf-soft text-primary"
            )}
          >
            <AlertTriangle className="size-5" />
          </AlertDialogMedia>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? (
            <AlertDialogDescription render={<div />} className="text-sm leading-relaxed">
              {description}
            </AlertDialogDescription>
          ) : null}
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading} className="rounded-lg">
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? "destructive" : "default"}
            disabled={loading}
            onClick={onConfirm}
            className={cn(
              "rounded-lg",
              destructive
                ? "bg-destructive text-white hover:bg-destructive/90 dark:bg-destructive dark:text-white"
                : "shadow-sm shadow-primary/20"
            )}
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Loading helpers                              */
/* -------------------------------------------------------------------------- */

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-2.5 p-4">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-8 w-full rounded-lg" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Panel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card shadow-sm", className)}>
      {children}
    </div>
  );
}
