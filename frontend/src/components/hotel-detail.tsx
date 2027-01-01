"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Coffee,
  MapPin,
  Sparkles,
  Star,
  Utensils,
} from "lucide-react";
import type { Hotel, LocationContent } from "@/lib/location-content";
import { destinationSlug } from "@/lib/travel-data";
import { MapPreview } from "@/components/map-preview";
import { SiteHeader } from "@/components/site-header";
import { requestBackend, type PlaceDetails } from "@/lib/backend-api";
import { useTranslation } from "@/lib/translations";

export function HotelDetail({
  location,
  hotel,
  geoapifyPlaceId,
  searchQuery,
}: {
  location: LocationContent;
  hotel: Hotel;
  geoapifyPlaceId?: string;
  searchQuery?: string;
}) {
  const { t } = useTranslation();
  const [placeDetails, setPlaceDetails] = useState<PlaceDetails | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(Boolean(geoapifyPlaceId));
  const destination = location.destination;
  const activeHotel = placeDetails
    ? {
        ...hotel,
        name: placeDetails.name,
        rating: placeDetails.rating?.toFixed(1) ?? "—",
        reviewCount:
          placeDetails.user_rating_count == null
            ? t("Google ratings unavailable")
            : `${placeDetails.user_rating_count.toLocaleString()} ${t("Google ratings")}`,
        price:
          placeDetails.price_level
            ?.replace("PRICE_LEVEL_", "")
            .replaceAll("_", " ") ?? t("Price unavailable"),
        address: placeDetails.address ?? t("Address unavailable"),
        description:
          placeDetails.editorial_summary ?? t("Geoapify place listing."),
      }
    : hotel;
  const hotelMapQuery = placeDetails
    ? `${activeHotel.name}, ${activeHotel.address}`
    : geoapifyPlaceId
      ? searchQuery || `${destination.name}, ${destination.country}`
      : `${activeHotel.name}, ${activeHotel.address}`;

  useEffect(() => {
    const placeId = geoapifyPlaceId;
    if (!placeId) return;
    const controller = new AbortController();

    async function loadDetails(placeId: string) {
      setDetailsLoading(true);
      setDetailsError(null);
      try {
        const result = await requestBackend<PlaceDetails>(
          `/api/places/${encodeURIComponent(placeId)}`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) setPlaceDetails(result);
      } catch (error) {
        if (!controller.signal.aborted) {
          setDetailsError(
            error instanceof Error
              ? error.message
              : "Could not load hotel details.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setDetailsLoading(false);
      }
    }

    void loadDetails(placeId);
    return () => controller.abort();
  }, [geoapifyPlaceId]);

  return (
    <main className="ambient-background min-h-screen">
      <SiteHeader />

      <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-7 sm:px-8 sm:pt-10">
        <nav aria-label={t("Breadcrumb")} className="mb-5 flex gap-2 text-[10px] text-[#8d90a2]">
          <Link href="/" className="hover:text-[#56745d]">{t("Home")}</Link>
          <span>/</span>
          <Link
            href={`/locations/${destinationSlug(destination.name)}${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ""}`}
            className="hover:text-[#6258dc]"
          >
            {destination.name}
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#57596e]">{hotel.name}</span>
        </nav>

        <section className="grid overflow-hidden rounded-[28px] border border-[#e9eaf2] bg-white/90 shadow-[0_18px_48px_rgba(40,42,78,0.08)] lg:grid-cols-[0.9fr_1.1fr]">
          <div
            className="relative min-h-[250px] bg-cover bg-center lg:min-h-[370px]"
            style={{
              backgroundImage: `linear-gradient(0deg, rgb(22 21 65 / 78%), transparent 65%), url("${destination.image}")`,
            }}
          >
            <span className="absolute left-5 top-5 rounded-full border border-white/30 bg-white/85 px-3 py-1.5 text-[9px] font-bold tracking-[0.12em] text-[#665cdc] backdrop-blur">
              {placeDetails ? t("HYBRID HOTEL DETAILS") : geoapifyPlaceId ? t("GEOAPIFY LISTING") : t("SAMPLE HOTEL PROFILE")}
            </span>
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <p className="text-[11px] font-medium text-white/75">
                {destination.name} · {destination.country}
              </p>
              <h1 className="mt-1 text-[30px] font-semibold leading-tight tracking-[-0.05em] sm:text-[38px]">
                {activeHotel.name}
              </h1>
            </div>
          </div>
          <div className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff8e8] px-3 py-1.5 text-[12px] font-bold text-[#856523]">
                <Star size={14} fill="currentColor" className="text-[#f2b94b]" />
                {activeHotel.rating === "—"
                  ? placeDetails
                    ? t("Rating unavailable")
                    : t("Not rated")
                  : activeHotel.rating}
              </span>
              <span className="text-[11px] text-[#9396a8]">{activeHotel.reviewCount}</span>
              <span className="rounded-full bg-[#f2f0ff] px-3 py-1.5 text-[10px] font-semibold text-[#6258d8]">
                {activeHotel.price}
              </span>
            </div>
            <p className="mt-4 text-[13px] leading-6 text-[#6e7186]">
              {activeHotel.description}
            </p>
            <p className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-[#818497]">
              <MapPin size={14} className="mt-0.5 shrink-0 text-[#7167e8]" />
              {activeHotel.address}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {hotel.amenities.map((amenity) => (
                <span
                  key={amenity}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#ececf3] bg-white px-3 py-1.5 text-[10px] font-medium text-[#696c81]"
                >
                  <Check size={11} className="text-[#5da58a]" /> {amenity}
                </span>
              ))}
            </div>
            {placeDetails?.national_phone_number && (
              <a
                href={`tel:${placeDetails.national_phone_number}`}
                className="mt-4 w-fit text-[11px] font-semibold text-[#6258d8] hover:underline"
              >
                {t("Call")} {placeDetails.national_phone_number}
              </a>
            )}
            {placeDetails?.website_uri && (
              <a
                href={placeDetails.website_uri}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex w-fit items-center gap-1.5 text-[11px] font-semibold text-[#6258d8] hover:underline"
              >
                {t("Official website")} <ArrowUpRight size={13} />
              </a>
            )}
            {placeDetails?.google_maps_uri && (
              <a
                href={placeDetails.google_maps_uri}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex w-fit items-center gap-1.5 text-[11px] font-semibold text-[#6258d8] hover:underline"
              >
                {t("View Google listing")} <ArrowUpRight size={13} />
              </a>
            )}
            {placeDetails?.map_uri && (
              <a
                href={placeDetails.map_uri}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex w-fit items-center gap-1.5 text-[11px] font-semibold text-[#6258d8] hover:underline"
              >
                {t("View OpenStreetMap")} <ArrowUpRight size={13} />
              </a>
            )}
            {placeDetails?.opening_hours && (
              <p className="mt-3 text-[11px] leading-5 text-[#777a8f]">
                {t("Hours listed in OpenStreetMap data:")} {placeDetails.opening_hours}
              </p>
            )}
            {placeDetails?.google_enrichment_error && (
              <p className="mt-4 rounded-xl border border-[#f1e6c8] bg-[#fffbf1] px-3.5 py-3 text-[10px] leading-5 text-[#8d7444]">
                {placeDetails.google_enrichment_error}
              </p>
            )}
            {detailsLoading && (
              <p className="mt-4 animate-pulse text-[10px] font-semibold text-[#6b60df]">
                {t("Loading live hotel details…")}
              </p>
            )}
            {detailsError && (
              <p role="alert" className="mt-4 rounded-xl border border-[#f1e6c8] bg-[#fffbf1] px-3.5 py-3 text-[10px] leading-5 text-[#8d7444]">
                {t("Could not load live hotel details:")} {t(detailsError)}
              </p>
            )}
            {!geoapifyPlaceId && (
              <p className="mt-5 rounded-xl border border-[#f1e6c8] bg-[#fffbf1] px-3.5 py-3 text-[10px] leading-5 text-[#8d7444]">
                {t("Preview only: ratings, prices, amenities, and menu items are sample data and should be replaced with verified hotel information.")}
              </p>
            )}
          </div>
        </section>

        <div className="mt-7 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <MapPreview
            placeName={activeHotel.name}
            query={hotelMapQuery}
            center={placeDetails?.location ?? undefined}
            centerDetails={
              placeDetails
                ? {
                    name: placeDetails.name,
                    category: "Hotel",
                    kind: "hotel",
                    address: placeDetails.address,
                    description: placeDetails.editorial_summary,
                    rating: placeDetails.rating,
                    userRatingCount: placeDetails.user_rating_count,
                    priceLevel: placeDetails.price_level,
                    openingHours: placeDetails.opening_hours,
                    phone: placeDetails.national_phone_number,
                    website: placeDetails.website_uri,
                    googleMapsUri: placeDetails.google_maps_uri,
                    mapUri: placeDetails.map_uri,
                  }
                : undefined
            }
          />
          <section className="rounded-[22px] border border-[#e9eaf2] bg-white/90 p-5 shadow-[0_14px_40px_rgba(40,42,78,0.05)] sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#f1efff] text-[#6a5fe0]">
                <Utensils size={18} />
              </span>
              <div>
                <p className="text-[9px] font-bold tracking-[0.14em] text-[#7770dc]">
                  {t("DINING")}
                </p>
                <h2 className="text-[18px] font-bold tracking-[-0.04em] text-[#2b2d47]">
                  {geoapifyPlaceId ? t("Menu information") : t("Menu preview")}
                </h2>
              </div>
            </div>
            <p className="mt-2 text-[10px] leading-5 text-[#8a8d9e]">
              {placeDetails
                ? placeDetails.menu_note
                : geoapifyPlaceId
                  ? detailsLoading
                    ? t("Checking for an official menu source…")
                    : t("Menu information is unavailable until live hotel details can be loaded.")
                  : t("Sample menu ideas only. Menu availability, ingredients, and prices must be confirmed with the hotel.")}
            </p>
            <div className="mt-4 divide-y divide-[#f0f0f5]">
              {(placeDetails ? [] : hotel.menu).map((item) => (
                <article key={item.name} className="flex items-start justify-between gap-3 py-3">
                  <div className="flex gap-2.5">
                    <Coffee size={14} className="mt-0.5 shrink-0 text-[#766be3]" />
                    <div>
                      <h3 className="text-[11px] font-bold text-[#383a52]">{item.name}</h3>
                      <p className="mt-1 text-[10px] leading-4 text-[#85889b]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#f6f5fb] px-2 py-1 text-[8px] font-semibold text-[#85889b]">
                    {item.price}
                  </span>
                </article>
              ))}
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#f6f8ff] p-3 text-[10px] leading-5 text-[#777a90]">
              <Sparkles size={13} className="mt-0.5 shrink-0 text-[#7268e4]" />
              <span>
                {placeDetails?.menu_url ? (
                  <a
                    href={placeDetails.menu_url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[#6258d8] hover:underline"
                  >
                    {t("View the menu from the official source")}
                  </a>
                ) : placeDetails?.website_uri ? (
                  <>
                    {t("No structured menu is available from the place providers. Check the")}{" "}
                    <a
                      href={placeDetails.website_uri}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[#6258d8] hover:underline"
                    >
                      {t("official website")}
                    </a>{" "}
                    {t("for current dining information.")}
                  </>
                ) : placeDetails ? (
                  t("No verified menu link is available. Contact the hotel to confirm current dining information.")
                ) : geoapifyPlaceId ? (
                  t("No live menu link is available. Check back after hotel details load.")
                ) : (
                  t("Live menus and hotel reviews can be added when the data source is connected.")
                )}
              </span>
            </div>
          </section>
        </div>

        {placeDetails && placeDetails.reviews.length > 0 && (
          <section className="mt-8 rounded-[22px] border border-[#e9eaf2] bg-white/90 p-5 shadow-[0_14px_40px_rgba(40,42,78,0.05)] sm:p-7" aria-labelledby="reviews-heading">
            <p className="text-[9px] font-bold tracking-[0.14em] text-[#7770dc]">
              {t("GUEST FEEDBACK")}
            </p>
            <h2 id="reviews-heading" className="mt-1 text-[20px] font-bold tracking-[-0.04em] text-[#2b2d47]">
              {t("Google reviews")}
            </h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {placeDetails.reviews.map((review, index) => (
                <article key={`${review.author_name ?? "guest"}-${index}`} className="rounded-2xl border border-[#ededf4] bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold text-[#383a52]">
                      {review.author_name || t("Google reviewer")}
                    </p>
                    {review.rating != null && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6f7186]">
                        <Star size={11} fill="currentColor" className="text-[#e5a938]" />
                        {review.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                  {review.relative_time && (
                    <p className="mt-1 text-[9px] text-[#999bad]">{review.relative_time}</p>
                  )}
                  {review.text && (
                    <p className="mt-2 text-[10px] leading-5 text-[#777a8f]">{review.text}</p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e9eaf2] bg-white/80 p-4">
          <p className="text-[11px] text-[#85889b]">
            {t("Want to compare more stays in")} {destination.name}?
          </p>
          <Link
            href={`/locations/${destinationSlug(destination.name)}${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ""}#hotels-heading`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#f1efff] px-4 py-2.5 text-[10px] font-bold text-[#5c51db] transition hover:bg-[#e9e6ff]"
          >
            {t("See all hotels")} <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </main>
  );
}
