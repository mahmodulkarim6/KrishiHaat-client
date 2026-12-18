import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarClock,
  HandHeart,
  Handshake,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Sprout,
  Target,
  Users,
  Wheat,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { CROP_CATEGORIES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "KrishiHaat is a farm-to-home harvest pre-order platform connecting verified Bangladeshi farmer groups directly with families across the country.",
};

const VALUES = [
  {
    icon: Handshake,
    title: "Fairness first",
    text: "Farmers earn more by selling directly to buyers, and families pay a fair price for produce they can trace back to a real farm.",
  },
  {
    icon: ShieldCheck,
    title: "Trust through verification",
    text: "Every farmer group is reviewed by our admin team. Every batch shows real availability, harvest dates and genuine buyer reviews.",
  },
  {
    icon: Leaf,
    title: "Less waste, more freshness",
    text: "Pre-orders tell farmers exactly how much to harvest. Produce is picked against real demand instead of rotting unsold in transit.",
  },
  {
    icon: HandHeart,
    title: "Community over middlemen",
    text: "We shorten the supply chain so more of every taka reaches the farming families who grow our food.",
  },
];

const BUYER_STEPS = [
  "Create a free buyer account and tell us your district and delivery address.",
  "Browse open harvest batches from verified farmer groups across Bangladesh.",
  "Pre-order the quantity you need and pay securely through SSLCommerz.",
  "Track your order as the farmer harvests, packs and dispatches it to your door.",
];

const FARMER_STEPS = [
  "Register as an operator with your farm or farmer group details.",
  "Get verified by the KrishiHaat admin team — usually within a day.",
  "List your upcoming harvest with crop, quantity, price and harvest date.",
  "Receive confirmed pre-orders, harvest on schedule and deliver fresh.",
];

export default function AboutPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-br from-[#f3ead6] via-background to-[#e7f0e2] dark:from-[#1c2c1f] dark:via-background dark:to-[#16261c]">
        <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-60" />
        <div className="container-shell relative grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbe9cd] px-3 py-1 text-xs font-bold tracking-wide text-[#8a4b08] uppercase dark:bg-amber-500/15 dark:text-amber-300">
              <Sprout className="size-3.5" />
              About KrishiHaat
            </span>
            <h1 className="mt-4 max-w-2xl font-heading text-4xl leading-[1.1] font-semibold tracking-tight text-balance text-foreground sm:text-5xl">
              Rebuilding how Bangladesh eats from its farms
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              KrishiHaat means &ldquo;agriculture market&rdquo;. We are a
              farm-to-home harvest pre-order platform that connects verified
              Bangladeshi farmer groups directly with families who want fresh,
              honest food — before the harvest is even picked.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                render={<Link href="/batches" />}
                size="xl"
                className="h-11 rounded-full px-6 shadow-lg shadow-primary/20"
              >
                Explore Harvest Batches
                <ArrowRight className="size-4.5" />
              </Button>
              <Button
                render={<Link href="/register?role=operator" />}
                variant="outline"
                size="xl"
                className="h-11 rounded-full border-primary/20 bg-card/70 px-6"
              >
                Sell your harvest
              </Button>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-[2rem] border-4 border-card shadow-2xl shadow-primary/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&q=80"
                alt="Green rice fields in rural Bangladesh"
                className="h-72 w-full object-cover sm:h-88"
              />
            </div>
            <div className="absolute -bottom-5 left-4 grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card/95 p-3 pr-4 shadow-xl backdrop-blur sm:left-8">
              {[
                { value: "64", label: "Districts" },
                { value: "100%", label: "Verified farms" },
                { value: "0", label: "Middlemen" },
              ].map((stat) => (
                <div key={stat.label} className="px-1 text-center">
                  <p className="font-heading text-xl font-bold text-primary">{stat.value}</p>
                  <p className="text-[0.65rem] font-medium text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Story + mission */}
      <section className="py-16 sm:py-20">
        <div className="container-shell grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <div>
            <span className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
              Our story
            </span>
            <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Great harvests deserve a shorter journey to your plate
            </h2>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <p>
                Every season, farmers across Bangladesh grow some of the most
                flavourful produce in the world — fragrant Chinigura rice,
                fibreless Rajshahi mangoes, wild Sundarbans honey, silver
                Padma hilsa. Yet too often, a long chain of middlemen takes the
                lion&apos;s share of the price, while buyers in the city never
                know which farm their food actually came from.
              </p>
              <p>
                KrishiHaat flips that model. Instead of harvesting first and
                hoping to sell later, verified farmer groups list their upcoming
                harvest as a <strong className="font-semibold text-foreground">batch</strong>{" "}
                and buyers pre-order their share before harvest day. Farmers
                know exactly what is sold, get paid securely before they harvest,
                and families receive produce that was picked for them — fresh,
                traceable and at a fair price.
              </p>
              <p>
                We combine that simple idea with practical technology: secure
                SSLCommerz payments, real-time batch availability, an admin
                verification process for every operator, and an AI Harvest
                Assistant that helps buyers choose the right batch and helps
                farmers price and describe their produce.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-leaf-soft text-primary">
                <Target className="size-5" />
              </span>
              <h3 className="mt-4 font-heading text-xl font-semibold text-foreground">
                Our mission
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                To connect every Bangladeshi family with fresh, traceable
                harvests directly from verified farmer groups — while making
                farming more profitable and predictable for the people who grow
                our food.
              </p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-[#fbe9cd] text-[#b0670f] dark:bg-amber-500/15 dark:text-amber-300">
                <Sparkles className="size-5" />
              </span>
              <h3 className="mt-4 font-heading text-xl font-semibold text-foreground">
                Our vision
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                A Bangladesh where pre-order farming is the norm: zero
                post-harvest waste, transparent prices, thriving rural
                communities, and city tables filled with food that has a name, a
                farm and a story behind it.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats band */}
      <section className="border-y border-border/70 bg-card/60">
        <div className="container-shell grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Users, value: "500+", label: "Families pre-ordering harvests" },
            { icon: Wheat, value: "1,200+", label: "Harvest batches listed each season" },
            { icon: MapPin, value: "64", label: "Districts in our delivery network" },
            { icon: Banknote, value: "Up to 40%", label: "More income for farmer groups" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="flex items-center gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-leaf-soft text-primary">
                  <Icon className="size-5.5" />
                </span>
                <div>
                  <p className="font-heading text-2xl font-bold text-foreground">{stat.value}</p>
                  <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Values */}
      <section className="py-16 sm:py-20">
        <div className="container-shell">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase">
              <BadgeCheck className="size-3.5" />
              What we stand for
            </span>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Values baked into every harvest
            </h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((value) => {
              const Icon = value.icon;
              return (
                <div
                  key={value.title}
                  className="rounded-3xl border border-border bg-card p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
                >
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Icon className="size-5.5" />
                  </span>
                  <h3 className="mt-4 font-heading text-lg font-semibold text-foreground">
                    {value.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {value.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works for buyers & farmers */}
      <section className="border-y border-border/70 bg-card/60 py-16 sm:py-20">
        <div className="container-shell grid gap-8 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-border bg-background p-6 shadow-sm sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase">
              <Users className="size-3.5" />
              For buyers
            </span>
            <h3 className="mt-3 font-heading text-2xl font-semibold text-foreground">
              Reserve fresh harvests in four easy steps
            </h3>
            <ol className="mt-6 space-y-4">
              {BUYER_STEPS.map((step, index) => (
                <li key={step} className="flex gap-3.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {index + 1}
                  </span>
                  <p className="pt-1 text-sm leading-relaxed text-muted-foreground">{step}</p>
                </li>
              ))}
            </ol>
            <Button
              render={<Link href="/register" />}
              className="mt-7 h-10 rounded-full px-5"
              size="lg"
            >
              Create a buyer account
              <ArrowRight className="size-4" />
            </Button>
          </div>

          <div className="rounded-[2rem] border border-border bg-background p-6 shadow-sm sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbe9cd] px-3 py-1 text-xs font-bold tracking-wide text-[#8a4b08] uppercase dark:bg-amber-500/15 dark:text-amber-300">
              <Sprout className="size-3.5" />
              For farmers &amp; farmer groups
            </span>
            <h3 className="mt-3 font-heading text-2xl font-semibold text-foreground">
              Sell your harvest before you pick it
            </h3>
            <ol className="mt-6 space-y-4">
              {FARMER_STEPS.map((step, index) => (
                <li key={step} className="flex gap-3.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#e79a2d] text-xs font-bold text-[#3c2504]">
                    {index + 1}
                  </span>
                  <p className="pt-1 text-sm leading-relaxed text-muted-foreground">{step}</p>
                </li>
              ))}
            </ol>
            <Button
              render={<Link href="/register?role=operator" />}
              variant="outline"
              className="mt-7 h-10 rounded-full border-primary/20 px-5"
              size="lg"
            >
              Register as an operator
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 sm:py-20">
        <div className="container-shell">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbe9cd] px-3 py-1 text-xs font-bold tracking-wide text-[#8a4b08] uppercase dark:bg-amber-500/15 dark:text-amber-300">
              <CalendarClock className="size-3.5" />
              What you can pre-order
            </span>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Seasonal produce from every corner of Bangladesh
            </h2>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {CROP_CATEGORIES.map((category) => (
              <Link
                key={category}
                href={`/batches?category=${encodeURIComponent(category)}`}
                className="rounded-full border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-leaf-soft hover:text-primary"
              >
                {category}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-16 sm:pb-20">
        <div className="container-shell">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#12301f] px-6 py-12 text-center text-emerald-50 sm:px-12">
            <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-20" />
            <div className="pointer-events-none absolute -top-20 -right-16 size-72 rounded-full bg-[#e79a2d]/25 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <h2 className="font-heading text-3xl font-semibold tracking-tight text-balance text-white sm:text-4xl">
                Ready to taste the difference of farm-direct food?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-emerald-50/75 sm:text-base">
                Join KrishiHaat today and pre-order this season&apos;s harvest
                straight from verified farmer groups.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Button
                  render={<Link href="/batches" />}
                  size="xl"
                  className="h-11 rounded-full bg-[#f0a63a] px-6 text-[#2a1a03] hover:bg-[#f6b65c]"
                >
                  Browse Harvest Batches
                  <ArrowRight className="size-4.5" />
                </Button>
                <Button
                  render={<Link href="/ai-assistant" />}
                  variant="outline"
                  size="xl"
                  className="h-11 rounded-full border-white/25 bg-white/10 px-6 text-white hover:bg-white/20 hover:text-white"
                >
                  <Sparkles className="size-4.5" />
                  Ask the Harvest Assistant
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
