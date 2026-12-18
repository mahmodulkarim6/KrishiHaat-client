import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm ring-1 ring-primary/20",
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        className="size-6"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* sprouts / wheat leaves */}
        <path
          d="M16 27V13"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M16 16c0-4.2 2.6-7.4 7.2-8.6-.2 4.8-2.8 7.8-7.2 8.6Z"
          fill="var(--harvest)"
        />
        <path
          d="M16 20.5c0-4.2-2.6-7.4-7.2-8.6.2 4.8 2.8 7.8 7.2 8.6Z"
          fill="currentColor"
          opacity="0.9"
        />
        <path
          d="M16 12.5c0-3.2 1.9-5.8 5.4-6.8-.1 3.8-2.1 6.1-5.4 6.8Z"
          fill="currentColor"
        />
        <path
          d="M9 27h14"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function Logo({
  className,
  compact = false,
  href = "/",
}: {
  className?: string;
  compact?: boolean;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="KrishiHaat home"
    >
      <LogoMark className="transition-transform duration-300 group-hover:-rotate-6" />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-heading text-[1.35rem] font-semibold tracking-tight text-foreground">
            Krishi<span className="text-primary">Haat</span>
          </span>
          <span className="mt-0.5 text-[0.62rem] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
            Farm to Home
          </span>
        </span>
      )}
    </Link>
  );
}
