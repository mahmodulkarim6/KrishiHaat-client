import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  ShoppingBasket,
  Star,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  daysUntil,
  formatBDT,
  formatDate,
  formatNumber,
  isHarvestPassed,
} from "@/lib/constants";
import type { Batch } from "@/lib/types";
import { cn } from "@/lib/utils";

export function getBatchAvailability(batch: Batch) {
  const soldOut = Number(batch.availableKg) <= 0;
  const harvestPassed = isHarvestPassed(batch.harvestDate);
  const canOrder = batch.status === "open" && !soldOut && !harvestPassed;
  return { soldOut, harvestPassed, canOrder };
}

export function HarvestProgress({
  totalKg,
  availableKg,
  className,
}: {
  totalKg: number;
  availableKg: number;
  className?: string;
}) {
  const soldKg = Math.max(0, Number(totalKg) - Number(availableKg));
  const soldPercent =
    Number(totalKg) > 0 ? Math.min(100, Math.round((soldKg / Number(totalKg)) * 100)) : 0;

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-muted-foreground">
          {soldPercent}% pre-ordered
        </span>
        <span className="font-semibold text-foreground">
          {formatNumber(availableKg)} kg left
        </span>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={soldPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Pre-order progress"
      >
        <div
          className={cn(
            "h-full rounded-full transition-all",
            soldPercent >= 100
              ? "bg-destructive"
              : "bg-gradient-to-r from-primary to-[#e79a2d]"
          )}
          style={{ width: `${Math.max(soldPercent, 3)}%` }}
        />
      </div>
    </div>
  );
}

export function BatchCard({ batch, index = 0 }: { batch: Batch; index?: number }) {
  const { soldOut, harvestPassed, canOrder } = getBatchAvailability(batch);
  const days = daysUntil(batch.harvestDate);
  const isOpen = batch.status === "open";

  return (
    <Card
      className="group/card flex h-full flex-col gap-0 p-0 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10 hover:ring-primary/25"
      data-index={index}
    >
      {/* Image */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        <Link href={`/batches/${batch._id}`} aria-label={batch.title} className="block size-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={batch.image}
            alt={batch.title}
            loading={index < 3 ? "eager" : "lazy"}
            className="size-full object-cover transition-transform duration-500 group-hover/card:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        </Link>

        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
          {isOpen && !soldOut ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[0.68rem] font-bold tracking-wide text-primary uppercase shadow-sm backdrop-blur">
              <span className="size-1.5 animate-pulse rounded-full bg-leaf" />
              Open
            </span>
          ) : isOpen && soldOut ? (
            <span className="rounded-full bg-rose-600 px-2.5 py-1 text-[0.68rem] font-bold tracking-wide text-white uppercase shadow-sm">
              Sold Out
            </span>
          ) : (
            <span className="rounded-full bg-slate-900/85 px-2.5 py-1 text-[0.68rem] font-bold tracking-wide text-white uppercase capitalize shadow-sm backdrop-blur">
              {batch.status}
            </span>
          )}
        </div>

        <Badge
          variant="outline"
          className="pointer-events-none absolute top-3 right-3 rounded-full border-white/25 bg-black/40 px-2.5 py-1 text-[0.68rem] font-semibold text-white backdrop-blur"
        >
          {batch.category}
        </Badge>

        <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-semibold text-white drop-shadow">
          <CalendarDays className="size-3.5" />
          {harvestPassed ? (
            <span>Harvested {formatDate(batch.harvestDate)}</span>
          ) : isOpen ? (
            <span>
              Harvest in {days} {days === 1 ? "day" : "days"} · {formatDate(batch.harvestDate)}
            </span>
          ) : (
            <span>Harvest: {formatDate(batch.harvestDate)}</span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 p-4 pt-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide text-primary uppercase">
              {batch.cropName}
            </span>
            {batch.rating ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                <Star className="size-3.5 fill-amber-400 text-amber-400" />
                {batch.rating}
                <span className="font-normal text-muted-foreground">
                  ({batch.reviewCount})
                </span>
              </span>
            ) : null}
          </div>
          <Link href={`/batches/${batch._id}`} className="block">
            <h3 className="line-clamp-2 font-heading text-lg leading-snug font-semibold text-foreground transition-colors group-hover/card:text-primary">
              {batch.title}
            </h3>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5 text-leaf" />
            <span className="max-w-[11rem] truncate font-medium text-foreground/80">
              {batch.farmName}
            </span>
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5 text-[#d9822b]" />
            {batch.district}
          </span>
        </div>

        <HarvestProgress totalKg={batch.totalKg} availableKg={batch.availableKg} />

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-dashed border-border pt-3">
          <div>
            <p className="font-heading text-xl leading-none font-bold text-foreground">
              {formatBDT(batch.pricePerKg)}
              <span className="ml-1 font-sans text-xs font-medium text-muted-foreground">
                / kg
              </span>
            </p>
            <p className="mt-1 text-[0.7rem] text-muted-foreground">
              Min order {formatNumber(batch.minOrderKg)} kg · Delivery {formatBDT(batch.deliveryCharge)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          <Button
            render={<Link href={`/batches/${batch._id}`} />}
            variant="outline"
            size="lg"
            className="flex-1 rounded-xl"
          >
            View Details
          </Button>
          {canOrder ? (
            <Button
              render={<Link href={`/batches/${batch._id}#pre-order`} />}
              size="lg"
              className="flex-1 rounded-xl shadow-sm shadow-primary/20"
            >
              <ShoppingBasket className="size-4" />
              Pre-order
            </Button>
          ) : (
            <Button
              size="lg"
              disabled
              className="flex-1 rounded-xl"
              title={
                soldOut
                  ? "This batch is sold out"
                  : harvestPassed
                    ? "Harvest date has passed"
                    : `This batch is ${batch.status}`
              }
            >
              {soldOut ? "Sold Out" : harvestPassed ? "Harvest Passed" : "Unavailable"}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

export function BatchLinkArrow() {
  return <ArrowRight className="size-4" />;
}
