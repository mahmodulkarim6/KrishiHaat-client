import Link from "next/link";
import { ArrowLeft, Home, Search, Wheat } from "lucide-react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="container-shell flex h-16 items-center justify-between lg:h-[4.5rem]">
        <Logo />
        <Button render={<Link href="/" />} variant="ghost" size="lg" className="rounded-full">
          <Home className="size-4" />
          Home
        </Button>
      </header>

      <main className="container-shell flex flex-1 flex-col items-center justify-center py-10 text-center">
        {/* Farm illustration */}
        <div className="relative w-full max-w-xl">
          <svg
            viewBox="0 0 640 380"
            role="img"
            aria-label="Illustration of a peaceful farm with a barn, rolling fields and crops"
            className="h-auto w-full drop-shadow-sm"
          >
            {/* sky */}
            <rect x="0" y="0" width="640" height="380" rx="28" fill="var(--accent)" opacity="0.55" />
            {/* sun */}
            <circle cx="520" cy="92" r="44" fill="#f0a63a" opacity="0.9" />
            <circle cx="520" cy="92" r="64" fill="#f0a63a" opacity="0.18" />
            {/* clouds */}
            <g fill="#ffffff" opacity="0.85">
              <ellipse cx="140" cy="82" rx="46" ry="18" />
              <ellipse cx="178" cy="70" rx="34" ry="20" />
              <ellipse cx="104" cy="72" rx="26" ry="14" />
              <ellipse cx="386" cy="58" rx="36" ry="14" />
              <ellipse cx="416" cy="48" rx="26" ry="15" />
            </g>
            {/* distant hills */}
            <path d="M0 240 C90 170 180 170 270 218 C350 168 450 164 540 210 C580 190 610 188 640 200 L640 380 L0 380 Z" fill="#9cc79a" opacity="0.75" />
            <path d="M0 270 C100 214 200 220 300 262 C400 214 500 210 640 256 L640 380 L0 380 Z" fill="#6ba86f" />
            {/* fields */}
            <path d="M0 310 C140 268 300 282 420 300 C500 312 580 300 640 284 L640 380 L0 380 Z" fill="#3f8a52" />
            <path d="M0 338 C160 306 360 320 640 312 L640 380 L0 380 Z" fill="#2f7446" />
            {/* crop rows */}
            <g stroke="#f0c36a" strokeWidth="3" strokeLinecap="round" opacity="0.8">
              <path d="M40 368 L96 330" />
              <path d="M92 368 L140 334" />
              <path d="M148 370 L190 338" />
              <path d="M500 372 L560 330" />
              <path d="M548 372 L604 336" />
              <path d="M594 372 L636 344" />
            </g>
            {/* wheat stalks */}
            <g stroke="#f4d27c" strokeWidth="4" strokeLinecap="round" fill="none">
              <path d="M60 340 C58 312 62 292 70 272" />
              <path d="M100 352 C98 326 102 306 110 288" />
              <path d="M582 346 C580 318 584 298 592 280" />
            </g>
            <g fill="#f4d27c">
              <ellipse cx="66" cy="282" rx="6" ry="11" transform="rotate(-18 66 282)" />
              <ellipse cx="76" cy="290" rx="6" ry="10" transform="rotate(24 76 290)" />
              <ellipse cx="70" cy="266" rx="5" ry="10" />
              <ellipse cx="107" cy="296" rx="6" ry="11" transform="rotate(-14 107 296)" />
              <ellipse cx="116" cy="305" rx="6" ry="10" transform="rotate(26 116 305)" />
              <ellipse cx="588" cy="290" rx="6" ry="11" transform="rotate(-16 588 290)" />
              <ellipse cx="598" cy="298" rx="6" ry="10" transform="rotate(24 598 298)" />
            </g>

            {/* barn */}
            <g>
              <rect x="250" y="212" width="150" height="104" rx="6" fill="#c9563c" />
              <path d="M238 216 L325 152 L412 216 Z" fill="#a53f2b" />
              <path d="M262 214 L325 168 L388 214 Z" fill="#e3a05a" opacity="0.45" />
              <rect x="300" y="246" width="50" height="70" rx="4" fill="#fbe9cd" />
              <path d="M300 246 L350 316 M350 246 L300 316" stroke="#c9563c" strokeWidth="6" />
              <rect x="312" y="186" width="26" height="26" rx="4" fill="#fbe9cd" />
              <path d="M325 186 V212 M312 199 H338" stroke="#a53f2b" strokeWidth="3" />
              <rect x="240" y="206" width="12" height="110" rx="4" fill="#8a3323" opacity="0.35" />
            </g>

            {/* silo */}
            <g>
              <rect x="424" y="206" width="42" height="112" rx="18" fill="#e9dcc0" />
              <path d="M424 222 C424 200 466 200 466 222 Z" fill="#c9563c" />
              <rect x="424" y="248" width="42" height="7" fill="#d8c8a6" />
              <rect x="424" y="276" width="42" height="7" fill="#d8c8a6" />
            </g>

            {/* fence */}
            <g stroke="#7a5230" strokeWidth="5" strokeLinecap="round" opacity="0.85">
              <path d="M40 316 V344 M74 316 V344 M108 318 V344 M142 320 V344 M176 322 V344" />
              <path d="M30 324 H192 M30 336 H192" strokeWidth="4" />
              <path d="M474 312 V340 M508 312 V340 M542 314 V340 M576 314 V340 M610 316 V340" strokeWidth="5" />
              <path d="M464 320 H622 M464 332 H622" strokeWidth="4" />
            </g>

            {/* tree */}
            <g>
              <rect x="200" y="240" width="12" height="70" rx="5" fill="#7a5230" />
              <circle cx="206" cy="226" r="36" fill="#3f8a52" />
              <circle cx="180" cy="242" r="24" fill="#4f9d5f" />
              <circle cx="232" cy="242" r="26" fill="#357a47" />
            </g>

            {/* scarecrow */}
            <g>
              <path d="M146 250 V320" stroke="#7a5230" strokeWidth="6" strokeLinecap="round" />
              <path d="M120 268 H174" stroke="#7a5230" strokeWidth="5" strokeLinecap="round" />
              <circle cx="147" cy="242" r="13" fill="#f6d7a8" />
              <path d="M128 238 H166 L147 218 Z" fill="#c9563c" />
              <rect x="138" y="258" width="18" height="30" rx="4" fill="#f0a63a" />
              <path d="M124 262 L116 282 M170 262 L180 284" stroke="#f0a63a" strokeWidth="7" strokeLinecap="round" />
            </g>

            {/* birds */}
            <g stroke="#2f4f3f" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.7">
              <path d="M300 92 q7 -8 14 0 q7 -8 14 0" />
              <path d="M360 112 q5 -6 10 0 q5 -6 10 0" />
              <path d="M250 120 q4 -5 8 0 q4 -5 8 0" />
            </g>
          </svg>

          <span className="absolute top-3 left-4 rounded-full bg-card/95 px-3 py-1 font-heading text-sm font-bold text-primary shadow-sm ring-1 ring-border">
            404
          </span>
        </div>

        <h1 className="mt-8 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Oops! This path wandered off the farm.
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
          The page you are looking for doesn&apos;t exist, may have been moved,
          or the harvest has already ended. Let&apos;s get you back to the fresh
          stuff.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Button
            render={<Link href="/" />}
            size="xl"
            className="h-11 rounded-full px-6 shadow-lg shadow-primary/20"
          >
            <ArrowLeft className="size-4.5" />
            Back to Home
          </Button>
          <Button
            render={<Link href="/batches" />}
            variant="outline"
            size="xl"
            className="h-11 rounded-full border-primary/20 px-6"
          >
            <Wheat className="size-4.5" />
            Browse Harvest Batches
          </Button>
        </div>
        <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Search className="size-3.5" />
          Looking for something specific? Use the search on the Harvest Batches page.
        </p>
      </main>
    </div>
  );
}
