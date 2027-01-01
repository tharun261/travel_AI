"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  CircleHelp,
  Compass,
  Globe2,
  MapPinned,
  UserRound,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/components/app-providers";
import { readSavedTrips, type SavedTrip } from "@/lib/trip-storage";
import { useTranslation, type Language } from "@/lib/translations";

const languages: Array<{ value: Language; label: string }> = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिंदी" },
  { value: "ta", label: "தமிழ்" },
];

function AccountRow({
  href,
  icon: Icon,
  label,
  detail,
}: {
  href: string;
  icon: typeof UserRound;
  label: string;
  detail: string;
}) {
  return (
    <Link
      href={href}
      className="group flex min-h-[76px] items-center gap-4 border-b border-[#eceee9] px-5 py-3 transition hover:bg-[#f8faf6] sm:px-7"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f1f5ee] text-[#55745d]">
        <Icon size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[#303b32]">
          {label}
        </span>
        <span className="mt-0.5 block text-xs text-[#7b847a]">{detail}</span>
      </span>
      <ChevronRight
        size={18}
        className="shrink-0 text-[#a2aaa0] transition group-hover:translate-x-0.5 group-hover:text-[#55745d]"
      />
    </Link>
  );
}

export default function AccountPage() {
  const { user } = useAuth();
  const { language, setLanguage, t, storageError: languageStorageError } =
    useTranslation();
  const [trips, setTrips] = useState<SavedTrip[]>([]);
  const [tripStorageError, setTripStorageError] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        setTrips(readSavedTrips());
      } catch {
        setTripStorageError(true);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const stats = useMemo(() => {
    const destinations = new Set(
      trips.map((trip) => trip.request.destination.trim().toLowerCase()),
    );
    const days = trips.reduce(
      (total, trip) => total + trip.request.duration_days,
      0,
    );
    return { destinations: destinations.size, days };
  }, [trips]);

  const birthDate = user
    ? new Intl.DateTimeFormat(
        language === "hi" ? "hi-IN" : language === "ta" ? "ta-IN" : "en-IN",
        { dateStyle: "long" },
      ).format(new Date(`${user.date_of_birth}T00:00:00`))
    : "";
  const genderLabels: Record<string, string> = {
    woman: "Woman",
    man: "Man",
    non_binary: "Non-binary",
    prefer_not_to_say: "Prefer not to say",
  };

  return (
    <main className="ambient-background min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-[960px] px-4 pb-14 pt-6 sm:px-8 sm:pt-10">
        <section className="overflow-hidden rounded-[25px] border border-[#e2e8de] bg-white shadow-[0_16px_45px_rgba(43,55,43,0.08)]">
          <div className="relative overflow-hidden bg-[#2e4838] px-6 pb-7 pt-8 text-white sm:px-9 sm:pb-8">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_12%,rgba(232,193,128,0.32),transparent_30%),radial-gradient(ellipse_at_8%_100%,rgba(133,166,126,0.4),transparent_42%),linear-gradient(120deg,#263a30,#45644a_62%,#344b38)]"
            />
            <div
              aria-hidden="true"
              className="absolute -right-12 -top-20 size-64 rounded-full border border-white/10 bg-white/[0.035]"
            />
            <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <span className="flex size-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                  <Compass size={23} />
                </span>
                <p className="mt-5 text-[11px] font-bold tracking-[0.16em] text-[#d8e6d3]">
                  {t("YOUR TRAVELMATE ACCOUNT")}
                </p>
                <h1 className="mt-1 text-[32px] font-semibold tracking-[-0.05em] sm:text-[38px]">
                  {t("Welcome,")} {user?.name}
                </h1>
                <p className="mt-1 text-sm text-white/70">
                  {user?.place} · {user?.age} {t("years old")} ·{" "}
                  {user?.identifier}
                </p>
              </div>
              <Link
                href="/plan"
                className="inline-flex h-11 w-fit items-center gap-2 rounded-xl bg-white px-4 text-[13px] font-semibold text-[#355e4d] transition hover:bg-[#f1f5ee]"
              >
                {t("Plan a trip")} <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#e7eae4] bg-[#fbfcfa] px-2 py-5 sm:px-8 sm:py-6">
            <div className="px-2 text-center">
              <p className="text-[22px] font-bold tracking-[-0.04em] text-[#303b32]">
                {trips.length}
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-[#7b847a] sm:text-xs">
                {t("Trips planned")}
              </p>
            </div>
            <div className="px-2 text-center">
              <p className="text-[22px] font-bold tracking-[-0.04em] text-[#303b32]">
                {stats.destinations}
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-[#7b847a] sm:text-xs">
                {t("Destinations")}
              </p>
            </div>
            <div className="px-2 text-center">
              <p className="text-[22px] font-bold tracking-[-0.04em] text-[#303b32]">
                {stats.days}
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-[#7b847a] sm:text-xs">
                {t("Itinerary days")}
              </p>
            </div>
          </div>
        </section>

        {(tripStorageError || languageStorageError) && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-[#ecd8d2] bg-[#fff9f6] px-4 py-3 text-sm text-[#894d42]"
          >
            {t("Some preferences could not be saved in this browser.")}
          </p>
        )}

        <section className="mt-6 rounded-[22px] border border-[#e5e8e1] bg-white shadow-[0_12px_34px_rgba(43,55,43,0.05)]">
          <div className="border-b border-[#eceee9] px-5 pb-3 pt-5 sm:px-7">
            <h2 className="text-[19px] font-semibold tracking-[-0.03em] text-[#303b32]">
              {t("Make it yours")}
            </h2>
            <p className="mt-1 text-xs text-[#7b847a]">
              {t("Choose how TravelMate feels on your next visit.")}
            </p>
          </div>
          <div className="flex items-start gap-4 px-5 py-5 sm:px-7">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f1f5ee] text-[#55745d]">
              <Globe2 size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#303b32]">
                {t("Language")}
              </p>
              <p className="mt-0.5 text-xs text-[#7b847a]">
                {t("Current:")}{" "}
                {languages.find((item) => item.value === language)?.label}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {languages.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={language === option.value}
                    onClick={() => setLanguage(option.value)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      language === option.value
                        ? "border-[#355e4d] bg-[#355e4d] text-white"
                        : "border-[#dfe5dc] bg-white text-[#526254] hover:bg-[#f6f8f4]"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6">
          <h2 className="px-1 text-[19px] font-semibold tracking-[-0.03em] text-[#303b32]">
            {t("My details")}
          </h2>
          <div className="mt-3 overflow-hidden rounded-[22px] border border-[#e5e8e1] bg-white shadow-[0_12px_34px_rgba(43,55,43,0.05)]">
            <AccountRow
              href="/my-trips"
              icon={MapPinned}
              label={t("Bookings & itineraries")}
              detail={`${trips.length} ${t(trips.length === 1 ? "saved trip" : "saved trips")} ${t("on this device")}`}
            />
            <details className="group border-b border-[#eceee9] px-5 py-4 sm:px-7">
              <summary className="flex cursor-pointer list-none items-center gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f1f5ee] text-[#55745d]">
                  <UserRound size={19} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[#303b32]">
                    {t("Personal information")}
                  </span>
                  <span className="mt-0.5 block text-xs text-[#7b847a]">
                    {t("Your profile details")}
                  </span>
                </span>
                <ChevronRight
                  size={18}
                  className="shrink-0 text-[#a2aaa0] transition group-open:rotate-90"
                />
              </summary>
              <dl className="mt-4 grid gap-3 border-t border-[#eceee9] pt-4 text-xs sm:grid-cols-2">
                {[
                  [t("Name"), user?.name ?? ""],
                  [t("Place"), user?.place ?? ""],
                  [t("Date of birth"), birthDate],
                  [t("Age"), `${user?.age ?? ""} ${t("years old")}`],
                  [t("Gender"), t(genderLabels[user?.gender ?? ""] ?? "")],
                  [t("Email or mobile number"), user?.identifier ?? ""],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="font-semibold text-[#657267]">{label}</dt>
                    <dd className="mt-1 text-[#303b32]">{value}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </div>
        </section>

        <section className="mt-6">
          <h2 className="px-1 text-[19px] font-semibold tracking-[-0.03em] text-[#303b32]">
            {t("Help & support")}
          </h2>
          <div className="mt-3 overflow-hidden rounded-[22px] border border-[#e5e8e1] bg-white shadow-[0_12px_34px_rgba(43,55,43,0.05)]">
            <AccountRow
              href="/help"
              icon={CircleHelp}
              label={t("Help center")}
              detail={t("Get help with planning and using TravelMate.")}
            />
            <AccountRow
              href="/assistant"
              icon={Compass}
              label={t("Ask the travel assistant")}
              detail={t("Get travel ideas and nearby recommendations.")}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
