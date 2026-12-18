import type { Metadata } from "next";
import { Suspense } from "react";
import { Leaf, ShieldCheck, Sparkles, Truck } from "lucide-react";

import { BatchesExplorer } from "@/components/batches/batches-explorer";
import { BatchGridSkeleton } from "@/components/batch-skeleton";

export const metadata: Metadata = {
  title: "Harvest Batches",
  description:
    "Browse open harvest batches from verified Bangladeshi farmer groups. Search, filter by category or district, and pre-order your share before harvest day.",
};

export default function BatchesPage() {
  return (
    <div>
      {/* Page header */}
      <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-br from-[#f3ead6] via-background to-[#e7f0e2] dark:from-[#1c2c1f] dark:via-background dark:to-[#16261c]">
        <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-60" />
        <div className="container-shell relative py-10 sm:py-14">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbe9cd] px-3 py-1 text-xs font-bold tracking-wide text-[#8a4b08] uppercase dark:bg-amber-500/15 dark:text-amber-300">
            <Leaf className="size-3.5" />
            Harvest Marketplace
          </span>
          <h1 className="mt-3 max-w-2xl font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl lg:text-5xl">
            Pre-order this season&apos;s harvest before it&apos;s picked
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Every batch below comes directly from a verified farmer group, with a
            real harvest date, transparent pricing and live availability. Reserve
            your share now and pay securely at checkout.
          </p>

          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-leaf" />
              Verified farmer groups only
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="size-4 text-leaf" />
              Delivered across all 64 districts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="size-4 text-leaf" />
              AI storage &amp; recipe tips on every batch
            </span>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="container-shell py-8 sm:py-10">
            <div className="h-[9.5rem] animate-pulse rounded-3xl border border-border bg-card" />
            <div className="mt-8">
              <BatchGridSkeleton count={6} />
            </div>
          </div>
        }
      >
        <BatchesExplorer />
      </Suspense>
    </div>
  );
}
