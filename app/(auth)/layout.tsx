import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Logo, LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

const HIGHLIGHTS = [
  {
    icon: BadgeCheck,
    title: "Verified farmer groups",
    text: "Every operator is reviewed by our admin team before listing a harvest.",
  },
  {
    icon: CalendarClock,
    title: "Pre-order before harvest",
    text: "Reserve the season's best produce ahead of time and track it from farm to door.",
  },
  {
    icon: ShieldCheck,
    title: "Secure SSLCommerz payments",
    text: "Pay with bKash, Nagad, cards and more through a protected checkout.",
  },
  {
    icon: Sparkles,
    title: "AI harvest assistant",
    text: "Get live-batch recommendations plus storage and recipe tips powered by Gemini.",
  },
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-[1.02fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0f2a1b] p-10 text-emerald-50 lg:flex xl:p-12">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1400&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0f2a1b]/85 via-[#0f2a1b]/80 to-[#0b2015]/95" />
        <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-20" />
        <div className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-[#e79a2d]/20 blur-3xl" />

        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-2.5" aria-label="KrishiHaat home">
            <LogoMark />
            <span className="flex flex-col leading-none">
              <span className="font-heading text-[1.35rem] font-semibold tracking-tight text-white">
                Krishi<span className="text-[#f0a63a]">Haat</span>
              </span>
              <span className="mt-0.5 text-[0.62rem] font-semibold tracking-[0.18em] text-emerald-100/60 uppercase">
                Farm to Home
              </span>
            </span>
          </Link>
        </div>

        <div className="relative max-w-lg">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-[#f6c16a] uppercase ring-1 ring-white/15">
            Harvest pre-order marketplace
          </span>
          <h2 className="mt-4 font-heading text-4xl leading-[1.1] font-semibold tracking-tight text-white xl:text-[2.75rem]">
            Fresh harvests, one pre-order away.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-emerald-50/75 xl:text-base">
            Join families across Bangladesh who reserve seasonal produce
            directly from verified farmer groups — before it&apos;s even picked.
          </p>

          <ul className="mt-8 space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#f0a63a] ring-1 ring-white/10">
                    <Icon className="size-4.5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-emerald-50/65">
                      {item.text}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative flex items-center gap-4 text-xs text-emerald-50/60">
          <span>100% verified farmer groups</span>
          <span className="size-1 rounded-full bg-emerald-50/30" />
          <span>64 districts covered</span>
          <span className="size-1 rounded-full bg-emerald-50/30" />
          <span>0 middlemen</span>
        </div>
      </aside>

      {/* Form panel */}
      <div className="flex min-h-svh flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <Button
              render={<Link href="/" />}
              variant="ghost"
              size="lg"
              className="rounded-full"
            >
              <ArrowLeft className="size-4" />
              Back to home
            </Button>
          </div>
        </header>

        <main className="flex flex-1 items-start justify-center px-4 py-6 sm:items-center sm:px-8 sm:py-10">
          <div className="w-full max-w-md">{children}</div>
        </main>

        <footer className="px-4 py-4 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} KrishiHaat. Fresh harvests, fair prices.
        </footer>
      </div>
    </div>
  );
}
