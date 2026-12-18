import Link from "next/link";
import {
  Clock,
  Mail,
  MapPin,
  Phone,
  Sprout,
} from "lucide-react";

import { LogoMark } from "@/components/logo";
import { CROP_CATEGORIES } from "@/lib/constants";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/batches", label: "Harvest Batches" },
  { href: "/ai-assistant", label: "AI Harvest Assistant" },
  { href: "/about", label: "About Us" },
  { href: "/register", label: "Become a Seller" },
];

function XLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  );
}

function FacebookLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.412c0-3.026 1.792-4.697 4.533-4.697 1.313 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.265h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" />
    </svg>
  );
}

function InstagramLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069ZM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0Zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z" />
    </svg>
  );
}

function YoutubeLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
    </svg>
  );
}

const socials = [
  { label: "X (formerly Twitter)", href: "https://x.com/krishihaat", Icon: XLogo },
  { label: "Facebook", href: "https://facebook.com/krishihaat", Icon: FacebookLogo },
  { label: "Instagram", href: "https://instagram.com/krishihaat", Icon: InstagramLogo },
  { label: "YouTube", href: "https://youtube.com/@krishihaat", Icon: YoutubeLogo },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-[#0f2a1b] text-emerald-50/85">
      <div className="container-shell grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
        {/* Brand */}
        <div className="lg:col-span-4">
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
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-emerald-50/70">
            KrishiHaat connects verified Bangladeshi farmer groups directly with
            city families. Pre-order this season&apos;s harvest before it is
            picked and get it delivered fresh — fair prices for farmers,
            honest food for your home.
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            {socials.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                title={label}
                className="flex size-9 items-center justify-center rounded-full bg-white/8 text-emerald-50/80 ring-1 ring-white/10 transition-all hover:bg-[#f0a63a] hover:text-[#132a1c] hover:ring-[#f0a63a]"
              >
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>

        {/* Quick links */}
        <div className="lg:col-span-2">
          <h3 className="font-heading text-sm font-semibold tracking-wide text-white">
            Quick Links
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-emerald-50/70 transition-colors hover:text-[#f6c16a]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Crop categories */}
        <div className="lg:col-span-3">
          <h3 className="font-heading text-sm font-semibold tracking-wide text-white">
            Crop Categories
          </h3>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
            {CROP_CATEGORIES.map((category) => (
              <li key={category}>
                <Link
                  href={`/batches?category=${encodeURIComponent(category)}`}
                  className="inline-flex items-center gap-1.5 text-emerald-50/70 transition-colors hover:text-[#f6c16a]"
                >
                  <Sprout className="size-3.5 text-[#f0a63a]/80" />
                  {category}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div className="lg:col-span-3">
          <h3 className="font-heading text-sm font-semibold tracking-wide text-white">
            Contact Us
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-emerald-50/70">
            <li className="flex gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-[#f0a63a]" />
              <span>House 12, Road 7, Gulshan-1, Dhaka 1212, Bangladesh</span>
            </li>
            <li className="flex gap-2.5">
              <Phone className="mt-0.5 size-4 shrink-0 text-[#f0a63a]" />
              <a href="tel:+8801700000000" className="hover:text-[#f6c16a]">
                +880 1700-000000
              </a>
            </li>
            <li className="flex gap-2.5">
              <Mail className="mt-0.5 size-4 shrink-0 text-[#f0a63a]" />
              <a href="mailto:hello@krishihaat.com" className="hover:text-[#f6c16a]">
                hello@krishihaat.com
              </a>
            </li>
            <li className="flex gap-2.5">
              <Clock className="mt-0.5 size-4 shrink-0 text-[#f0a63a]" />
              <span>Sat – Thu, 9:00 AM – 8:00 PM</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-shell flex flex-col items-center justify-between gap-3 py-5 text-xs text-emerald-50/55 sm:flex-row">
          <p>© {new Date().getFullYear()} KrishiHaat. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            Made with care for Bangladeshi farmers &amp; families
            <span aria-hidden="true">🌾</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
