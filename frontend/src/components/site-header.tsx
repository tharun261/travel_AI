"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, LogIn, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/components/app-providers";
import { requestAuth } from "@/lib/auth-api";
import { useTranslation } from "@/lib/translations";

const navigation = [
  { label: "Home", href: "/" },
  { label: "My Trips", href: "/my-trips" },
  { label: "AI Assistant", href: "/assistant" },
  { label: "Account", href: "/account" },
  { label: "Help", href: "/help" },
];

export function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const pathname = usePathname();
  const { user, setUser } = useAuth();
  const { t } = useTranslation();

  async function handleSignOut() {
    try {
      await requestAuth<null>("logout", { method: "POST" });
      setUser(null);
      setLogoutError(null);
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Could not sign out.",
      );
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/80 shadow-[0_8px_30px_rgba(36,39,79,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 sm:px-8 lg:px-10">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          aria-label={t("TravelMate AI home")}
        >
          <span className="flex size-10 items-center justify-center rounded-[14px] bg-linear-to-br from-[#54765f] to-[#355e4d] text-white shadow-[0_8px_18px_rgba(53,94,77,0.24)]">
            <Compass size={21} strokeWidth={2.2} />
          </span>
          <span className="text-[16px] font-extrabold tracking-[-0.06em] text-[#26352c]">
            TRAVELMATE<span className="text-[#54765f]"> AI</span>
          </span>
        </Link>

        {user && (
          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label={t("Main navigation")}
          >
            {navigation.map(({ label, href }) => (
              <Link
                key={href}
                className={`nav-link ${pathname === href ? "nav-link-active" : ""}`}
                href={href}
                aria-current={pathname === href ? "page" : undefined}
              >
                {t(label)}
              </Link>
            ))}
          </nav>
        )}

        {user ? (
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="hidden h-10 items-center gap-2 rounded-full border border-[#dfe5dc] px-4 text-[13px] font-semibold text-[#405247] transition hover:bg-[#f3f6f0] md:inline-flex"
          >
            <LogOut size={15} />
            {t("Sign out")}
          </button>
        ) : (
          <Link
            href="/login"
            className="hidden h-10 items-center gap-2 rounded-full bg-[#355e4d] px-4 text-[13px] font-semibold text-white transition hover:bg-[#294b3d] md:inline-flex"
          >
            <LogIn size={15} />
            {t("Sign in")}
          </Link>
        )}

        <button
          type="button"
          className="flex size-10 items-center justify-center rounded-xl text-[#405247] transition hover:bg-[#edf2e9] md:hidden"
          aria-label={t(mobileMenuOpen ? "Close menu" : "Open menu")}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <nav
          className="grid gap-1 border-t border-[#ecebe4] bg-white px-5 py-3 md:hidden"
          aria-label={t("Mobile navigation")}
        >
          {user && navigation.map(({ label, href }) => (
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
              {t(label)}
            </Link>
          ))}
          {user ? (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                void handleSignOut();
              }}
              className="mt-1 inline-flex items-center gap-2 rounded-xl border border-[#dfe5dc] px-3 py-2.5 text-sm font-semibold text-[#405247]"
            >
              <LogOut size={15} />
              {t("Sign out")}
            </button>
          ) : (
            <Link
              href="/login"
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-[#355e4d] px-3 py-2.5 text-sm font-semibold text-white"
              onClick={() => setMobileMenuOpen(false)}
            >
              <LogIn size={15} />
              {t("Sign in")}
            </Link>
          )}
        </nav>
      )}
      {logoutError && (
        <p role="alert" className="border-t border-[#ecd8d2] bg-[#fff9f6] px-5 py-2 text-center text-xs text-[#894d42]">
          {t(logoutError)}
        </p>
      )}
    </header>
  );
}
