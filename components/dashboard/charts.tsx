"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight, Check, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatDate, formatNumber } from "@/lib/constants";
import type { Batch, Order } from "@/lib/types";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*                              Palette & formatters                          */
/* -------------------------------------------------------------------------- */

/**
 * Same chart palette as the admin analytics (`CHART_COLORS` in admin-charts),
 * driven by the site's `--chart-1..5` theme tokens so light/dark modes adapt.
 */
export const DONUT_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "#c9563c",
];

/** Monthly bars: site leaf green for past months, theme amber for the current month. */
export const BAR_COLORS = {
  past: "var(--chart-1)",
  current: "var(--chart-2)",
};

/** Matches the pre-order progress fill used on batch cards. */
const PROGRESS_FILL = "bg-gradient-to-r from-primary to-[#e79a2d]";

/** Full taka amount, e.g. ৳30,450 */
export function formatTaka(value: number) {
  return `৳${Math.round(Number(value) || 0).toLocaleString("en-US")}`;
}

/** Short taka label for chart axes, e.g. ৳20k */
export function compactTaka(value: number) {
  if (value >= 100000) {
    return `৳${(value / 100000).toFixed(value % 100000 === 0 ? 0 : 1)}L`;
  }
  if (value >= 1000) {
    const k = value / 1000;
    return `৳${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `৳${Math.round(value)}`;
}

/* -------------------------------------------------------------------------- */
/*                                Chart panel                                 */
/* -------------------------------------------------------------------------- */

export function ChartSkeleton() {
  return (
    <div className="flex h-[15rem] w-full flex-col justify-end gap-3 rounded-xl bg-muted/30 p-4">
      <div className="flex flex-1 items-end gap-3">
        {[35, 58, 30, 64, 42, 72, 50, 88].map((height, index) => (
          <div
            key={index}
            className="flex-1 animate-pulse rounded-t-lg bg-muted"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
      <div className="flex gap-3">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="h-2.5 flex-1 animate-pulse rounded-full bg-muted" />
        ))}
      </div>
    </div>
  );
}

export function ChartPanel({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
  loading = false,
}: {
  title: string;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  loading?: boolean;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-3">
        <div className="min-w-0">
          <h3 className="font-heading text-lg leading-snug font-semibold text-foreground">
            {title}
          </h3>
          {subtitle ? (
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className={cn("flex-1 px-5 pb-5", bodyClassName)}>
        {loading ? <ChartSkeleton /> : children}
      </div>
    </section>
  );
}

export function ChartEmpty({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[13rem] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-5 py-6 text-center",
        className
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground/70">
        <Icon className="size-5" />
      </span>
      <p className="font-heading text-sm font-semibold text-foreground">{title}</p>
      {description ? (
        <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-1.5">{action}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Monthly bar chart                            */
/* -------------------------------------------------------------------------- */

export type MonthlyPoint = {
  label: string;
  value: number;
  highlight?: boolean;
  title?: string;
  sub?: string;
};

type BarTooltipItem = { payload?: MonthlyPoint };

function MonthlyBarTooltip({
  active,
  payload,
  formatValue,
}: {
  active?: boolean;
  payload?: ReadonlyArray<BarTooltipItem>;
  formatValue: (value: number) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs shadow-lg">
      <p className="font-heading text-sm font-semibold text-foreground">
        {row.title || row.label}
      </p>
      <p className="font-feature-numeric mt-0.5 text-sm font-bold text-primary">
        {formatValue(row.value)}
      </p>
      {row.sub ? <p className="mt-0.5 text-muted-foreground">{row.sub}</p> : null}
    </div>
  );
}

export function MonthlyBarChart({
  data,
  formatValue = formatTaka,
  className,
}: {
  data: MonthlyPoint[];
  formatValue?: (value: number) => string;
  className?: string;
}) {
  return (
    <div className={cn("h-[16rem] w-full sm:h-[17rem]", className)}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 4, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeOpacity={0.75} vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval={0}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontWeight: 600 }}
            tickMargin={10}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={50}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            tickFormatter={(value: number) => compactTaka(value)}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.4 }}
            content={(props) => (
              <MonthlyBarTooltip
                active={props.active}
                payload={props.payload as ReadonlyArray<BarTooltipItem> | undefined}
                formatValue={formatValue}
              />
            )}
          />
          <Bar dataKey="value" radius={[10, 10, 3, 3]} maxBarSize={46}>
            {data.map((entry) => (
              <Cell
                key={`${entry.label}-${entry.title ?? ""}`}
                fill={entry.highlight ? BAR_COLORS.current : BAR_COLORS.past}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Donut breakdown                               */
/* -------------------------------------------------------------------------- */

export type DonutDatum = { name: string; value: number };

function groupDonutData(data: DonutDatum[], limit = 5): DonutDatum[] {
  const sorted = [...data]
    .filter((row) => Number(row.value) > 0)
    .sort((a, b) => b.value - a.value);
  if (sorted.length <= limit) return sorted;
  const top = sorted.slice(0, limit);
  const rest = sorted.slice(limit).reduce((sum, row) => sum + row.value, 0);
  return [...top, { name: "Other crops", value: rest }];
}

export function DonutBreakdown({
  data,
  centerLabel,
  formatValue = formatTaka,
  className,
}: {
  data: DonutDatum[];
  centerLabel: string;
  formatValue?: (value: number) => string;
  className?: string;
}) {
  const rows = groupDonutData(data);
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  const activeRow =
    activeIndex !== null && activeIndex >= 0 && activeIndex < rows.length
      ? rows[activeIndex]
      : null;

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-5 sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="relative size-[11.5rem] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={rows}
              dataKey="value"
              nameKey="name"
              innerRadius="66%"
              outerRadius="96%"
              paddingAngle={3}
              cornerRadius={5}
              stroke="none"
              onMouseEnter={(_, index) => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
              onClick={(_, index) =>
                setActiveIndex((current) => (current === index ? null : index))
              }
            >
              {rows.map((entry, index) => (
                <Cell
                  key={entry.name}
                  fill={DONUT_COLORS[index % DONUT_COLORS.length]}
                  fillOpacity={activeIndex === null || activeIndex === index ? 1 : 0.38}
                  className="cursor-pointer outline-none transition-opacity duration-200"
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
          {activeRow ? (
            <>
              <span className="line-clamp-2 text-[0.64rem] leading-tight font-bold tracking-wide text-muted-foreground uppercase">
                {activeRow.name}
              </span>
              <span className="font-feature-numeric mt-1 font-heading text-lg leading-none font-bold text-foreground">
                {formatValue(activeRow.value)}
              </span>
              <span className="mt-1 text-[0.65rem] font-medium text-muted-foreground">
                {total > 0 ? Math.round((activeRow.value / total) * 100) : 0}% of total
              </span>
            </>
          ) : (
            <>
              <span className="text-[0.6rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                {centerLabel}
              </span>
              <span className="font-feature-numeric mt-1 font-heading text-[1.35rem] leading-none font-bold text-foreground">
                {formatValue(total)}
              </span>
            </>
          )}
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 space-y-0.5">
        {rows.map((row, index) => {
          const share = total > 0 ? Math.round((row.value / total) * 100) : 0;
          const color = DONUT_COLORS[index % DONUT_COLORS.length];
          const dimmed = activeIndex !== null && activeIndex !== index;
          return (
            <li key={row.name}>
              <button
                type="button"
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => setActiveIndex(null)}
                onClick={() =>
                  setActiveIndex((current) => (current === index ? null : index))
                }
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  dimmed ? "opacity-55" : "opacity-100",
                  activeIndex === index ? "bg-muted/60" : "hover:bg-muted/40"
                )}
              >
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">
                  {row.name}
                </span>
                <span className="font-feature-numeric shrink-0 text-xs font-bold text-foreground">
                  {formatValue(row.value)}
                </span>
                <span className="font-feature-numeric w-8 shrink-0 text-right text-[0.68rem] text-muted-foreground">
                  {share}%
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             Status breakdown                               */
/* -------------------------------------------------------------------------- */

export type StatusSegment = {
  label: string;
  count: number;
  color: string;
};

export function StatusBreakdown({ items }: { items: StatusSegment[] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  if (total <= 0) return null;

  return (
    <div>
      <div
        className="flex h-3.5 w-full items-stretch gap-[3px]"
        role="img"
        aria-label={items.map((item) => `${item.label}: ${item.count}`).join(", ")}
      >
        {items.map((item) => (
          <span
            key={item.label}
            title={`${item.label}: ${formatNumber(item.count)}`}
            className="h-full min-w-[6px] rounded-[4px] transition-[width] duration-500 first:rounded-l-full last:rounded-r-full only:rounded-full"
            style={{
              width: `${(item.count / total) * 100}%`,
              backgroundColor: item.color,
            }}
          />
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="flex-1 text-xs font-medium text-muted-foreground">
              {item.label}
            </span>
            <span className="font-feature-numeric text-xs font-bold text-foreground">
              {formatNumber(item.count)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Horizontal bars                               */
/* -------------------------------------------------------------------------- */

export type HorizontalBarDatum = { label: string; value: number };

export function HorizontalBars({
  data,
  formatValue = (value: number) => `${formatNumber(value)} kg`,
  className,
}: {
  data: HorizontalBarDatum[];
  formatValue?: (value: number) => string;
  className?: string;
}) {
  const max = Math.max(...data.map((row) => row.value), 0);

  return (
    <ul className={cn("space-y-4", className)}>
      {data.map((row) => {
        const width =
          max > 0
            ? Math.min(100, Math.max((row.value / max) * 100, row.value > 0 ? 3 : 0))
            : 0;
        return (
          <li key={row.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span
                className="min-w-0 truncate text-sm font-semibold text-foreground"
                title={row.label}
              >
                {row.label}
              </span>
              <span className="font-feature-numeric shrink-0 text-sm font-bold text-foreground">
                {formatValue(row.value)}
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-700 ease-out",
                  PROGRESS_FILL
                )}
                style={{ width: `${width}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* -------------------------------------------------------------------------- */
/*                          Order fulfilment progress                         */
/* -------------------------------------------------------------------------- */

const ORDER_STEPS = ["Confirmed", "Dispatched", "Delivered"] as const;

export function OrderProgressList({ orders }: { orders: Order[] }) {
  return (
    <ol className="divide-y divide-border/70">
      {orders.map((order) => {
        const stepIndex = order.status === "dispatched" ? 1 : 0;
        return (
          <li key={order._id} className="py-3.5 first:pt-0.5 last:pb-0">
            <Link
              href={`/batches/${order.batchId}`}
              className="line-clamp-1 text-sm font-semibold text-foreground transition-colors hover:text-primary"
            >
              {order.batchTitle}
            </Link>
            <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
              {formatNumber(order.quantityKg)} kg, harvest {formatDate(order.harvestDate)}
            </p>
            <div className="mt-2.5 flex items-center gap-1.5">
              {ORDER_STEPS.map((label, index) => {
                const reached = index <= stepIndex;
                return (
                  <React.Fragment key={label}>
                    {index > 0 ? (
                      <span
                        className={cn(
                          "h-0.5 w-4 rounded-full sm:w-6",
                          index <= stepIndex ? "bg-primary/60" : "bg-border"
                        )}
                      />
                    ) : null}
                    <span
                      title={label}
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full text-[0.62rem] font-bold transition-colors",
                        reached
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground ring-1 ring-border"
                      )}
                    >
                      {index < stepIndex ? (
                        <Check className="size-3.5" strokeWidth={3} />
                      ) : (
                        index + 1
                      )}
                      <span className="sr-only">{label}</span>
                    </span>
                  </React.Fragment>
                );
              })}
              <span className="ml-1.5 text-[0.68rem] font-bold tracking-wide text-primary uppercase">
                {order.status}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* -------------------------------------------------------------------------- */
/*                         Open batches (operator)                            */
/* -------------------------------------------------------------------------- */

export function OpenBatchesGrid({ batches }: { batches: Batch[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {batches.map((batch) => {
        const soldKg =
          batch.soldKg ?? Math.max(0, Number(batch.totalKg) - Number(batch.availableKg));
        const percent =
          batch.totalKg > 0 ? Math.min(100, Math.round((soldKg / batch.totalKg) * 100)) : 0;
        const soldOut = batch.availableKg <= 0;
        return (
          <Link
            key={batch._id}
            href={`/dashboard/operator/my-batches/${batch._id}`}
            className="group rounded-xl border border-border/70 bg-muted/35 p-3.5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-muted/60 hover:shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <p
                className="line-clamp-2 text-sm leading-snug font-semibold text-foreground group-hover:text-primary"
                title={batch.title}
              >
                {batch.title}
              </p>
              {soldOut ? (
                <span className="shrink-0 rounded-full bg-rose-600 px-2 py-0.5 text-[0.58rem] font-bold tracking-wide text-white uppercase">
                  Sold Out
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-[0.68rem] text-muted-foreground">
              Harvest {formatDate(batch.harvestDate)} · {formatTaka(batch.pricePerKg)}/kg
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-700 ease-out",
                  soldOut ? "bg-destructive" : PROGRESS_FILL
                )}
                style={{ width: `${Math.max(soldOut ? 100 : percent, percent > 0 ? 3 : 0)}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[0.68rem] text-muted-foreground">
              <span>{formatNumber(soldKg)} kg booked</span>
              <span className="font-semibold text-foreground/80">
                {formatNumber(Math.max(0, batch.availableKg))} kg left
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

/** Small ghost link used in chart panel headers ("All orders ->"). */
export function ChartActionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Button
      render={<Link href={href} />}
      variant="ghost"
      size="sm"
      className="rounded-full"
    >
      {children}
      <ArrowRight className="size-3.5" />
    </Button>
  );
}
