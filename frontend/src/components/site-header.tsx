"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Menu, X } from "lucide-react";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "My Trips", href: "/my-trips" },
  { label: "AI Assistant", href: "/assistant" },
];

export function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/80 shadow-[0_8px_30px_rgba(36,39,79,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 sm:px-8 lg:px-10">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          aria-label="TravelMate AI home"
        >
          <span className="flex size-10 items-center justify-center rounded-[14px] bg-linear-to-br from-[#54765f] to-[#355e4d] text-white shadow-[0_8px_18px_rgba(53,94,77,0.24)]">
            <Compass size={21} strokeWidth={2.2} />
          </span>
          <span className="text-[16px] font-extrabold tracking-[-0.06em] text-[#26352c]">
            TRAVELMATE<span className="text-[#54765f]"> AI</span>
          </span>
        </Link>

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Main navigation"
        >
          {navigation.map(({ label, href }) => (
            <Link key={href} className="nav-link" href={href}>
              {label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-4 sm:flex">
          <span className="hidden text-[12px] font-medium text-[#777f76] lg:block">
            A little room for your next escape
          </span>
          <Link
            href="/plan"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#355e4d] px-4 py-2.5 text-[11px] font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#294b3d]"
          >
            Start planning <ArrowRight size={13} />
          </Link>
        </div>

        <button
          type="button"
          className="flex size-10 items-center justify-center rounded-xl text-[#405247] transition hover:bg-[#edf2e9] md:hidden"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <nav
          className="grid gap-1 border-t border-[#ecebe4] bg-white px-5 py-3 md:hidden"
          aria-label="Mobile navigation"
        >
          {navigation.map(({ label, href }) => (
            <Link
              key={href}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-[#565f57] transition hover:bg-[#edf2e9]"
              href={href}
              onClick={() => setMobileMenuOpen(false)}
            >
              {label}
            </Link>
          ))}
          <Link
            className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#355e4d] px-3 py-3 text-sm font-semibold text-white transition hover:bg-[#294b3d]"
            href="/plan"
            onClick={() => setMobileMenuOpen(false)}
          >
            Start planning <ArrowRight size={15} />
          </Link>
        </nav>
      )}
    </header>
  );
}
