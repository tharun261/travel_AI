"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Menu, X } from "lucide-react";

const navigation = [
  { label: "Home", href: "/" },
  { label: "My Trips", href: "/my-trips" },
  { label: "AI Assistant", href: "/assistant" },
];

export function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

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
            <Link
              key={href}
              className={`nav-link ${pathname === href ? "nav-link-active" : ""}`}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>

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
              aria-current={pathname === href ? "page" : undefined}
              className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                pathname === href
                  ? "bg-[#edf2e9] text-[#355e4d]"
                  : "text-[#565f57] hover:bg-[#edf2e9]"
              }`}
              href={href}
              onClick={() => setMobileMenuOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
