"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Leaf,
  MapPin,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Star,
  Truck,
  Users,
  Wheat,
} from "lucide-react";

import { BatchCard } from "@/components/batch-card";
import { BatchGridSkeleton } from "@/components/batch-skeleton";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { publicFetch, getErrorMessage } from "@/lib/api";
import { CROP_CATEGORIES } from "@/lib/constants";
import type { Batch, BatchListResponse } from "@/lib/types";

const HERO_IMAGES = {
  main: "https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?w=1000&q=80",
  honey:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Dipper_stick_and_honey_in_a_jar.jpg/960px-Dipper_stick_and_honey_in_a_jar.jpg",
  rice: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80",
  field:
    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1400&q=80",
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0 },
};

const CATEGORY_META: Record<
  string,
  { emoji: string; blurb: string; tint: string }
> = {
  Fruit: {
    emoji: "🥭",
    blurb: "Mangoes, lychees & seasonal sweet picks",
    tint: "from-amber-100 to-orange-50 dark:from-amber-500/15 dark:to-orange-500/5",
  },
  Vegetable: {
    emoji: "🥔",
    blurb: "Fresh daily vegetables from cold stores",
    tint: "from-lime-100 to-emerald-50 dark:from-lime-500/15 dark:to-emerald-500/5",
  },
  "Rice & Grain": {
    emoji: "🌾",
    blurb: "Aromatic rice & grains, freshly milled",
    tint: "from-yellow-100 to-amber-50 dark:from-yellow-500/15 dark:to-amber-500/5",
  },
  Fish: {
    emoji: "🐟",
    blurb: "River hilsa & export-grade shrimp on ice",
    tint: "from-sky-100 to-cyan-50 dark:from-sky-500/15 dark:to-cyan-500/5",
  },
  "Honey & Dairy": {
    emoji: "🍯",
    blurb: "Raw wild honey & farm-fresh dairy",
    tint: "from-orange-100 to-yellow-50 dark:from-orange-500/15 dark:to-yellow-500/5",
  },
  Spice: {
    emoji: "🌶️",
    blurb: "Sun-dried chillies & bold kitchen spices",
    tint: "from-rose-100 to-red-50 dark:from-rose-500/15 dark:to-red-500/5",
  },
};

const STEPS = [
  {
    icon: ShoppingBasket,
    title: "Browse open harvests",
    description:
      "Explore live batches from verified farmer groups with real harvest dates, farm details and transparent prices.",
  },
  {
    icon: CreditCard,
    title: "Pre-order & pay securely",
    description:
      "Reserve your share before harvest and pay through the secure SSLCommerz checkout with your card or mobile wallet.",
  },
  {
    icon: PackageCheck,
    title: "Farmers harvest & pack",
    description:
      "Once the harvest date arrives, farmers pick and pack your order fresh, with careful grading and safe packaging.",
  },
  {
    icon: Truck,
    title: "Delivered farm to home",
    description:
      "Your harvest travels straight from the farm to your door in your district — no middlemen, no cold-storage mystery.",
  },
];

const TRUST_ITEMS = [
  {
    icon: ShieldCheck,
    title: "Verified farmer groups",
    description: "Every operator is reviewed and approved by our admin team before listing a batch.",
  },
  {
    icon: CalendarClock,
    title: "Pre-order before harvest",
    description: "Reserve this season's produce ahead of time so farmers know exactly what to harvest.",
  },
  {
    icon: CreditCard,
    title: "Secure SSLCommerz checkout",
    description: "Pay safely with bKash, Nagad, cards and more. Your payment is tracked and protected.",
  },
  {
    icon: Truck,
    title: "Fresh, farm-gate packing",
    description: "Harvested, sorted and packed at the farm, then delivered straight to your doorstep.",
  },
];

const TESTIMONIALS = [
  {
    name: "Nusrat Jahan",
    district: "Dhaka",
    text: "The Himsagar mangoes arrived fragrant and perfectly ripened in hay. Knowing exactly which farm grew them makes such a difference.",
    rating: 5,
  },
  {
    name: "Tanvir Ahmed",
    district: "Chattogram",
    text: "Pre-ordering was simple and the tracking updates kept me informed from harvest to delivery. The hilsa was packed beautifully on ice.",
    rating: 5,
  },
  {
    name: "Farhana Akter",
    district: "Sylhet",
    text: "I love that I am paying the farming families fairly instead of middlemen. The Chinigura rice is now a staple in our kitchen.",
    rating: 5,
  },
];

export function HomeView() {
  const [batches, setBatches] = React.useState<Batch[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadBatches = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await publicFetch<BatchListResponse>(
        "/batches?available=true&sort=newest&limit=6&page=1"
      );
      setBatches(data.batches || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadBatches();
  }, [loadBatches]);

  return (
    <div className="flex flex-col">
      {/* ============================== HERO ============================== */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-70" />
        <div className="pointer-events-none absolute -top-24 -left-24 size-[26rem] rounded-full bg-[#f6d9a4]/60 blur-3xl dark:bg-amber-500/10" />
        <div className="pointer-events-none absolute top-24 -right-24 size-[24rem] rounded-full bg-[#cfe6cf]/60 blur-3xl dark:bg-emerald-500/10" />

        <div className="container-shell relative grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:py-20">
          {/* Left copy */}
          <motion.div
            initial="hidden"
            animate="show"
            transition={{ staggerChildren: 0.09, delayChildren: 0.05 }}
            className="max-w-2xl"
          >
            <motion.div variants={fadeUp} transition={{ duration: 0.5 }}>
              <span className="inline-flex items-center gap-2 rounded-full border border-leaf/20 bg-card/80 px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm backdrop-blur">
                <Sprout className="size-3.5 text-leaf" />
                Farm-to-Home Harvest Pre-Order Platform
                <span className="ml-1 hidden rounded-full bg-[#fbe9cd] px-2 py-0.5 text-[0.65rem] font-bold text-[#8a4b08] sm:inline">
                  Bangladesh
                </span>
              </span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              transition={{ duration: 0.55 }}
              className="mt-5 font-heading text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-foreground sm:text-5xl lg:text-[3.6rem]"
            >
              Pre-order this season&apos;s{" "}
              <span className="relative inline-block whitespace-nowrap text-primary">
                harvest,
                <svg
                  viewBox="0 0 220 14"
                  preserveAspectRatio="none"
                  className="absolute -bottom-1.5 left-0 h-3 w-full text-[#e79a2d]"
                  aria-hidden="true"
                >
                  <path
                    d="M3 10C50 3 120 2 217 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{" "}
              straight from the farm.
            </motion.h1>

            <motion.p
              variants={fadeUp}
              transition={{ duration: 0.55 }}
              className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              KrishiHaat connects you directly with verified Bangladeshi farmer
              groups. Reserve mangoes, aromatic rice, wild honey, fresh hilsa
              and more before they are harvested — then get them delivered fresh
              to your door at a fair price.
            </motion.p>

            <motion.div
              variants={fadeUp}
              transition={{ duration: 0.55 }}
              className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <Button
                render={<Link href="/batches" />}
                size="xl"
                className="h-12 rounded-full px-6 text-[0.95rem] shadow-lg shadow-primary/25"
              >
                Explore Harvest Batches
                <ArrowRight className="size-4.5" />
              </Button>
              <Button
                render={<Link href="/ai-assistant" />}
                variant="outline"
                size="xl"
                className="h-12 rounded-full border-primary/20 bg-card/70 px-6 text-[0.95rem] backdrop-blur hover:bg-card"
              >
                <Sparkles className="size-4.5 text-[#d9822b]" />
                Ask our Harvest Assistant
              </Button>
            </motion.div>

            <motion.div
              variants={fadeUp}
              transition={{ duration: 0.55 }}
              className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-border/80 pt-6"
            >
              {[
                { value: "100%", label: "Verified farmer groups" },
                { value: "64", label: "Districts covered" },
                { value: "0", label: "Middlemen involved" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="font-heading text-2xl font-bold text-primary sm:text-3xl">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs leading-snug font-medium text-muted-foreground">
                    {stat.label}
                  </p>
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Right collage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut", delay: 0.15 }}
            className="relative mx-auto w-full max-w-lg lg:max-w-none"
          >
            <div className="relative h-[26rem] sm:h-[30rem]">
              {/* Main image */}
              <div className="absolute top-6 right-2 left-8 overflow-hidden rounded-[2rem] border-4 border-card bg-muted shadow-2xl shadow-primary/15 sm:left-12">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={HERO_IMAGES.main}
                  alt="Fresh ripe mangoes from a Bangladeshi orchard"
                  className="h-[21rem] w-full object-cover sm:h-[25rem]"
                />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 to-transparent" />
                <div className="absolute bottom-4 left-5 text-white">
                  <p className="text-[0.68rem] font-bold tracking-[0.18em] uppercase opacity-85">
                    Now open for pre-order
                  </p>
                  <p className="font-heading text-xl font-semibold">
                    Rajshahi Himsagar Mango
                  </p>
                </div>
              </div>

              {/* Floating honey image */}
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-1 right-0 hidden w-32 rotate-3 overflow-hidden rounded-2xl border-4 border-card shadow-xl sm:block lg:w-36"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={HERO_IMAGES.honey}
                  alt="Raw wild honey jar"
                  className="h-28 w-full object-cover lg:h-32"
                />
              </motion.div>

              {/* Floating rice image */}
              <motion.div
                animate={{ y: [0, 9, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
                className="absolute -bottom-2 left-0 hidden w-28 -rotate-6 overflow-hidden rounded-2xl border-4 border-card shadow-xl sm:block lg:w-32"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={HERO_IMAGES.rice}
                  alt="Aromatic Chinigura rice"
                  className="h-24 w-full object-cover lg:h-28"
                />
              </motion.div>

              {/* Countdown card */}
              <motion.div
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
                className="absolute bottom-10 -left-1 flex items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 pr-4 shadow-xl backdrop-blur sm:left-0"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-leaf-soft text-leaf">
                  <CalendarClock className="size-5" />
                </span>
                <div>
                  <p className="text-[0.68rem] font-semibold tracking-wide text-muted-foreground uppercase">
                    Next harvest
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    Chandpur Padma Hilsa · in 12 days
                  </p>
                </div>
              </motion.div>

              {/* Secure pay card */}
              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 0.9 }}
                className="absolute top-1/2 -right-1 hidden items-center gap-2 rounded-2xl border border-border bg-card/95 px-3.5 py-2.5 shadow-xl backdrop-blur md:flex lg:-right-2"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <ShieldCheck className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-foreground">Secure payment</p>
                  <p className="text-[0.65rem] text-muted-foreground">via SSLCommerz</p>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============================ TRUST STRIP =========================== */}
      <section className="border-y border-border/70 bg-card/60">
        <div className="container-shell grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="flex gap-3.5"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-leaf-soft text-primary">
                  <Icon className="size-5" />
                </span>
                <div>
                  <h3 className="font-sans text-sm font-bold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ========================= LATEST HARVEST BATCHES ==================== */}
      <section className="relative py-16 sm:py-20">
        <div className="container-shell">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbe9cd] px-3 py-1 text-xs font-bold tracking-wide text-[#8a4b08] uppercase dark:bg-amber-500/15 dark:text-amber-300">
                <Wheat className="size-3.5" />
                Fresh Harvests
              </span>
              <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
                Open for pre-order right now
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Reserve your share of this season&apos;s harvest directly from
                verified farmer groups before it is picked.
              </p>
            </div>
            <Button
              render={<Link href="/batches" />}
              variant="outline"
              size="lg"
              className="h-10 w-fit rounded-full border-primary/20 px-5"
            >
              View all batches
              <ArrowRight className="size-4" />
            </Button>
          </div>

          <div className="mt-9">
            {loading ? (
              <BatchGridSkeleton count={6} />
            ) : error ? (
              <EmptyState
                icon={<Leaf className="size-7" />}
                title="Could not load the harvest batches"
                description={error}
                action={
                  <Button onClick={loadBatches} variant="outline" className="rounded-full">
                    Try again
                  </Button>
                }
              />
            ) : batches.length === 0 ? (
              <EmptyState
                icon={<Wheat className="size-7" />}
                title="No open batches at the moment"
                description="New harvests are listed every week. Check back soon for this season's fresh produce."
                action={
                  <Button render={<Link href="/batches" />} className="rounded-full">
                    Browse all batches
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {batches.map((batch, index) => (
                  <motion.div
                    key={batch._id}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.45, delay: (index % 3) * 0.08 }}
                    className="h-full"
                  >
                    <BatchCard batch={batch} index={index} />
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ============================ HOW IT WORKS =========================== */}
      <section className="relative overflow-hidden border-y border-border/70 bg-card/60 py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-50" />
        <div className="container-shell relative">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase">
              <Leaf className="size-3.5" />
              Simple &amp; Transparent
            </span>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              How KrishiHaat works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              From the farmer&apos;s field to your family&apos;s table in four
              straightforward steps.
            </p>
          </div>

          <div className="relative mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="absolute top-12 right-[12%] left-[12%] hidden h-0.5 bg-gradient-to-r from-transparent via-border to-transparent lg:block" />
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.45, delay: idx * 0.1 }}
                  className="relative flex flex-col items-start rounded-3xl border border-border bg-background p-6 shadow-sm transition-shadow hover:shadow-lg lg:items-center lg:text-center"
                >
                  <div className="relative">
                    <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                      <Icon className="size-6" />
                    </span>
                    <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-[#e79a2d] text-[0.65rem] font-extrabold text-[#3c2504] ring-2 ring-background">
                      {idx + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-semibold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================ CATEGORIES ============================= */}
      <section className="py-16 sm:py-20">
        <div className="container-shell">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
                Shop by category
              </span>
              <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                What are you harvesting today?
              </h2>
            </div>
            <p className="max-w-sm text-sm text-muted-foreground">
              Six categories of seasonal produce, each sourced directly from
              farming communities across Bangladesh.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {CROP_CATEGORIES.map((category, idx) => {
              const meta = CATEGORY_META[category];
              return (
                <motion.div
                  key={category}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                >
                  <Link
                    href={`/batches?category=${encodeURIComponent(category)}`}
                    className={`group flex h-full flex-col rounded-2xl border border-border bg-gradient-to-br p-5 transition-all hover:-translate-y-1 hover:shadow-lg ${meta.tint}`}
                  >
                    <span className="text-3xl transition-transform duration-300 group-hover:scale-110">
                      {meta.emoji}
                    </span>
                    <h3 className="mt-3 font-heading text-base leading-tight font-semibold text-foreground">
                      {category}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {meta.blurb}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary">
                      Explore <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================ WHY KRISHIHAAT ========================= */}
      <section className="border-y border-border/70 bg-card/60 py-16 sm:py-20">
        <div className="container-shell grid items-center gap-12 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55 }}
            className="relative"
          >
            <div className="overflow-hidden rounded-[2rem] border-4 border-card shadow-2xl shadow-primary/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO_IMAGES.field}
                alt="Golden rice fields in rural Bangladesh"
                className="h-[22rem] w-full object-cover sm:h-[27rem]"
              />
            </div>
            <div className="absolute -right-2 -bottom-5 flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-xl sm:right-6">
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#fbe9cd] text-[#b0670f] dark:bg-amber-500/15 dark:text-amber-300">
                <Users className="size-5" />
              </span>
              <div>
                <p className="font-heading text-xl font-bold text-foreground">
                  Fair for farmers
                </p>
                <p className="text-xs text-muted-foreground">
                  Up to 40% more income than middlemen
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55 }}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase">
              <BadgeCheck className="size-3.5" />
              Why KrishiHaat
            </span>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
              Honest food, fair prices, and a real connection to the farm
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              We are building a shorter, fairer food chain for Bangladesh —
              where farmers harvest against real demand and families know
              exactly where their food comes from.
            </p>

            <ul className="mt-7 space-y-4">
              {[
                {
                  title: "Verified operator network",
                  text: "Farmer groups and agri-entrepreneurs are checked and verified by our admin team before listing harvests.",
                },
                {
                  title: "Pre-order, not post-harvest waste",
                  text: "Buyers reserve before harvest so farmers pick only what is sold. Less waste, fresher produce for you.",
                },
                {
                  title: "Transparent batch-level details",
                  text: "Each batch shows the farm, district, harvest date, available quantity, minimum order and real buyer reviews.",
                },
                {
                  title: "AI-powered harvest guidance",
                  text: "Our built-in Harvest Assistant helps you choose the right batch, while farmers get AI price and description help.",
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-leaf" />
                  <div>
                    <p className="text-sm font-bold text-foreground">{item.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                      {item.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <Button
              render={<Link href="/about" />}
              variant="outline"
              size="lg"
              className="mt-8 h-10 rounded-full border-primary/20 px-5"
            >
              Learn more about our mission
              <ArrowRight className="size-4" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* ============================ AI ASSISTANT =========================== */}
      <section className="py-16 sm:py-20">
        <div className="container-shell">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#12301f] px-6 py-12 text-emerald-50 sm:px-10 lg:px-14 lg:py-14">
            <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-20" />
            <div className="pointer-events-none absolute -top-20 -right-16 size-72 rounded-full bg-[#e79a2d]/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-emerald-400/15 blur-3xl" />

            <div className="relative grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-[#f6c16a] uppercase ring-1 ring-white/15">
                  <Sparkles className="size-3.5" />
                  Powered by Google Gemini
                </span>
                <h2 className="mt-4 font-heading text-3xl font-semibold tracking-tight text-balance text-white sm:text-4xl">
                  Meet Moju, your AI Harvest Assistant
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-emerald-50/75 sm:text-base">
                  Not sure which mango batch is right for your family, or how
                  much hilsa to pre-order for a family dinner? Ask Moju. It
                  reads the live open batches from KrishiHaat and recommends
                  only real, available harvests.
                </p>
                <ul className="mt-6 grid gap-2.5 text-sm text-emerald-50/85 sm:grid-cols-2">
                  {[
                    "Recommends live batches only",
                    "Fits your budget & district",
                    "Replies in English or Bangla",
                    "Storage & recipe tips on every batch",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <CheckCircle2 className="size-4 shrink-0 text-[#f0a63a]" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Button
                  render={<Link href="/ai-assistant" />}
                  size="xl"
                  className="mt-8 h-12 rounded-full bg-[#f0a63a] px-6 text-[0.95rem] text-[#2a1a03] hover:bg-[#f6b65c]"
                >
                  <MessageCircle className="size-4.5" />
                  Chat with the Harvest Assistant
                </Button>
              </div>

              {/* Mock chat */}
              <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-4 shadow-2xl backdrop-blur sm:p-5">
                <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                  <span className="flex size-8 items-center justify-center rounded-full bg-[#f0a63a] text-[#2a1a03]">
                    <Sparkles className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">Moju</p>
                    <p className="text-[0.68rem] text-emerald-50/60">
                      Harvest Assistant · live batch data
                    </p>
                  </div>
                  <span className="ml-auto flex items-center gap-1.5 text-[0.68rem] font-medium text-emerald-300">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    Online
                  </span>
                </div>
                <div className="mt-4 space-y-3 text-sm">
                  <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-[#f0a63a] px-3.5 py-2.5 text-[#2a1a03]">
                    I need 5 kg of sweet mangoes under BDT 130/kg in Dhaka.
                  </div>
                  <div className="w-fit max-w-[92%] rounded-2xl rounded-bl-md bg-white/10 px-3.5 py-2.5 text-emerald-50/90 ring-1 ring-white/10">
                    Try <span className="font-semibold text-[#f6c16a]">Rajshahi Himsagar Mango, early harvest</span> —
                    BDT 120/kg from Barind Mango Growers, harvest in 155 days.
                    1,850 kg available, minimum 5 kg, delivery BDT 150.{" "}
                    <span className="text-emerald-50/60">
                      Open /batches/… to pre-order.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================ TESTIMONIALS =========================== */}
      <section className="border-t border-border/70 bg-card/60 py-16 sm:py-20">
        <div className="container-shell">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbe9cd] px-3 py-1 text-xs font-bold tracking-wide text-[#8a4b08] uppercase dark:bg-amber-500/15 dark:text-amber-300">
              <Star className="size-3.5 fill-current" />
              Loved by families
            </span>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              What buyers say about their harvest
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((item, idx) => (
              <motion.figure
                key={item.name}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="flex h-full flex-col rounded-3xl border border-border bg-background p-6 shadow-sm"
              >
                <div className="flex gap-0.5 text-[#e79a2d]">
                  {Array.from({ length: item.rating }).map((_, i) => (
                    <Star key={i} className="size-4 fill-current" />
                  ))}
                </div>
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-foreground/90">
                  “{item.text}”
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-dashed border-border pt-4">
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {item.name.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-foreground">{item.name}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="size-3" />
                      {item.district}
                    </p>
                  </div>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
      </section>

      {/* ============================== CTA BAND ============================= */}
      <section className="py-16 sm:py-20">
        <div className="container-shell">
          <div className="relative overflow-hidden rounded-[2rem] border border-[#e8c58e] bg-gradient-to-br from-[#fbe9cd] via-[#fdf3df] to-[#e9f2e2] px-6 py-12 text-center sm:px-12 dark:border-amber-500/20 dark:from-[#2a2415] dark:via-[#1d2a1c] dark:to-[#122a1c]">
            <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-60" />
            <div className="relative mx-auto max-w-2xl">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
                <Sprout className="size-7" />
              </span>
              <h2 className="mt-5 font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
                Are you a farmer or farmer group?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                List your upcoming harvest on KrishiHaat, get paid securely
                before harvest day, and reach buyers in every district without
                middlemen taking a cut.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Button
                  render={<Link href="/register?role=operator" />}
                  size="xl"
                  className="h-11 rounded-full px-6 shadow-lg shadow-primary/20"
                >
                  Register as an Operator
                  <ArrowRight className="size-4.5" />
                </Button>
                <Button
                  render={<Link href="/batches" />}
                  variant="outline"
                  size="xl"
                  className="h-11 rounded-full border-primary/20 bg-card/70 px-6"
                >
                  Browse the marketplace
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
