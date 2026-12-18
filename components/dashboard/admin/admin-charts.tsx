"use client";

import * as React from "react";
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

import { formatBDT, formatNumber } from "@/lib/constants";

export type CategoryRevenue = {
  category: string;
  revenue: number;
  orders: number;
  kg: number;
};

export const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "#c9563c",
];

type TooltipItem = {
  name?: string | number;
  value?: number | string;
  payload?: CategoryRevenue;
};

function RevenueTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<TooltipItem>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs shadow-lg">
      <p className="font-heading text-sm font-semibold text-foreground">{row.category}</p>
      <p className="mt-1 font-semibold text-primary">{formatBDT(row.revenue)}</p>
      <p className="mt-0.5 text-muted-foreground">
        {formatNumber(row.orders)} order{row.orders === 1 ? "" : "s"} ·{" "}
        {formatNumber(row.kg)} kg
      </p>
    </div>
  );
}

function PieTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<TooltipItem>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs shadow-lg">
      <p className="font-heading text-sm font-semibold text-foreground">{row.category}</p>
      <p className="mt-1 font-semibold text-primary">{formatBDT(row.revenue)}</p>
      <p className="mt-0.5 text-muted-foreground">
        {formatNumber(row.orders)} paid order{row.orders === 1 ? "" : "s"}
      </p>
    </div>
  );
}

function compactTaka(value: number) {
  if (value >= 100000) return `৳${(value / 100000).toFixed(value % 100000 === 0 ? 0 : 1)}L`;
  if (value >= 1000) return `৳${Math.round(value / 1000)}k`;
  return `৳${value}`;
}

export function RevenueByCategoryChart({ data }: { data: CategoryRevenue[] }) {
  return (
    <div className="h-[19rem] w-full sm:h-[21rem]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="4 6"
            vertical={false}
            stroke="var(--border)"
          />
          <XAxis
            dataKey="category"
            tickLine={false}
            axisLine={false}
            interval={0}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontWeight: 600 }}
            tickMargin={10}
            angle={data.length > 4 ? -18 : 0}
            textAnchor={data.length > 4 ? "end" : "middle"}
            height={data.length > 4 ? 54 : 36}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            tickFormatter={(value: number) => compactTaka(value)}
            width={56}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.45 }}
            content={(props) => (
              <RevenueTooltip
                active={props.active}
                payload={props.payload as ReadonlyArray<TooltipItem> | undefined}
              />
            )}
          />
          <Bar dataKey="revenue" radius={[8, 8, 2, 2]} maxBarSize={56}>
            {data.map((entry, index) => (
              <Cell key={entry.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RevenueShareChart({ data }: { data: CategoryRevenue[] }) {
  const total = data.reduce((sum, row) => sum + Number(row.revenue || 0), 0);

  return (
    <div className="relative h-[13.5rem] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="revenue"
            nameKey="category"
            innerRadius="62%"
            outerRadius="92%"
            paddingAngle={3}
            strokeWidth={0}
          >
            {data.map((entry, index) => (
              <Cell key={entry.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            content={(props) => (
              <PieTooltip
                active={props.active}
                payload={props.payload as ReadonlyArray<TooltipItem> | undefined}
              />
            )}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[0.65rem] font-bold tracking-wide text-muted-foreground uppercase">
          Total revenue
        </span>
        <span className="font-feature-numeric mt-0.5 font-heading text-lg font-bold text-foreground">
          {compactTaka(total)}
        </span>
      </div>
    </div>
  );
}
