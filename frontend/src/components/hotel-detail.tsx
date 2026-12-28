"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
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
import { requestBackend, type PlaceDetails } from "@/lib/backend-api";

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
            ? "Google ratings unavailable"
            : `${placeDetails.user_rating_count.toLocaleString()} Google ratings`,
        price:
          placeDetails.price_level
            ?.replace("PRICE_LEVEL_", "")
            .replaceAll("_", " ") ?? "Price unavailable",
        address: placeDetails.address ?? "Address unavailable",
        description:
          placeDetails.editorial_summary ?? "Geoapify place listing.",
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
      <header className="sticky top-0 z-40 border-b border-white/60 bg-white/80 shadow-[0_8px_30px_rgba(36,39,79,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-[70px] max-w-[1200px] items-center justify-between px-5 sm:px-8">
          <Link href="/#home" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-[#786cf1] to-[#5146d7] text-white shadow-md">
              <MapPin size={18} />
            </span>
            <span className="text-[14px] font-extrabold tracking-[-0.05em] text-[#282942]">
              TRAVELMATE<span className="text-[#6860e9]"> AI</span>
            </span>
          </Link>
          <Link
            href={`/locations/${destinationSlug(destination.name)}${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ""}`}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-semibold text-[#686a7f] transition hover:bg-[#f2f0ff] hover:text-[#5b50d7]"
          >
            <ArrowLeft size={14} /> {destination.name}
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-7 sm:px-8 sm:pt-10">
        <nav aria-label="Breadcrumb" className="mb-5 flex gap-2 text-[10px] text-[#8d90a2]">
          <Link href="/#explore" className="hover:text-[#6258dc]">Destinations</Link>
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
              {placeDetails ? "HYBRID HOTEL DETAILS" : geoapifyPlaceId ? "GEOAPIFY LISTING" : "SAMPLE HOTEL PROFILE"}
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
                    ? "Rating unavailable"
                    : "Not rated"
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
                Call {placeDetails.national_phone_number}
              </a>
            )}
            {placeDetails?.website_uri && (
              <a
                href={placeDetails.website_uri}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex w-fit items-center gap-1.5 text-[11px] font-semibold text-[#6258d8] hover:underline"
              >
                Official website <ArrowUpRight size={13} />
              </a>
            )}
            {placeDetails?.google_maps_uri && (
              <a
                href={placeDetails.google_maps_uri}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex w-fit items-center gap-1.5 text-[11px] font-semibold text-[#6258d8] hover:underline"
              >
                View Google listing <ArrowUpRight size={13} />
              </a>
            )}
            {placeDetails?.map_uri && (
              <a
                href={placeDetails.map_uri}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex w-fit items-center gap-1.5 text-[11px] font-semibold text-[#6258d8] hover:underline"
              >
                View OpenStreetMap <ArrowUpRight size={13} />
              </a>
            )}
            {placeDetails?.opening_hours && (
              <p className="mt-3 text-[11px] leading-5 text-[#777a8f]">
                Hours listed in OpenStreetMap data: {placeDetails.opening_hours}
              </p>
            )}
            {placeDetails?.google_enrichment_error && (
              <p className="mt-4 rounded-xl border border-[#f1e6c8] bg-[#fffbf1] px-3.5 py-3 text-[10px] leading-5 text-[#8d7444]">
                {placeDetails.google_enrichment_error}
              </p>
            )}
            {detailsLoading && (
              <p className="mt-4 animate-pulse text-[10px] font-semibold text-[#6b60df]">
                Loading live hotel details…
              </p>
            )}
            {detailsError && (
              <p role="alert" className="mt-4 rounded-xl border border-[#f1e6c8] bg-[#fffbf1] px-3.5 py-3 text-[10px] leading-5 text-[#8d7444]">
                Could not load live hotel details: {detailsError}
              </p>
            )}
            {!geoapifyPlaceId && (
              <p className="mt-5 rounded-xl border border-[#f1e6c8] bg-[#fffbf1] px-3.5 py-3 text-[10px] leading-5 text-[#8d7444]">
                Preview only: ratings, prices, amenities, and menu items are sample
                data and should be replaced with verified hotel information.
              </p>
            )}
          </div>
        </section>

        <div className="mt-7 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <MapPreview
            placeName={activeHotel.name}
            query={hotelMapQuery}
            center={placeDetails?.location ?? undefined}
          />
          <section className="rounded-[22px] border border-[#e9eaf2] bg-white/90 p-5 shadow-[0_14px_40px_rgba(40,42,78,0.05)] sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#f1efff] text-[#6a5fe0]">
                <Utensils size={18} />
              </span>
              <div>
                <p className="text-[9px] font-bold tracking-[0.14em] text-[#7770dc]">
                  DINING
                </p>
                <h2 className="text-[18px] font-bold tracking-[-0.04em] text-[#2b2d47]">
                  {geoapifyPlaceId ? "Menu information" : "Menu preview"}
                </h2>
              </div>
            </div>
            <p className="mt-2 text-[10px] leading-5 text-[#8a8d9e]">
              {placeDetails
                ? placeDetails.menu_note
                : geoapifyPlaceId
                  ? detailsLoading
                    ? "Checking for an official menu source…"
                    : "Menu information is unavailable until live hotel details can be loaded."
                  : "Sample menu ideas only. Menu availability, ingredients, and prices must be confirmed with the hotel."}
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
                    View the menu from the official source
                  </a>
                ) : placeDetails?.website_uri ? (
                  <>
                    No structured menu is available from the place providers. Check the{" "}
                    <a
                      href={placeDetails.website_uri}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[#6258d8] hover:underline"
                    >
                      official website
                    </a>{" "}
                    for current dining information.
                  </>
                ) : placeDetails ? (
                  "No verified menu link is available. Contact the hotel to confirm current dining information."
                ) : geoapifyPlaceId ? (
                  "No live menu link is available. Check back after hotel details load."
                ) : (
                  "Live menus and hotel reviews can be added when the data source is connected."
                )}
              </span>
            </div>
          </section>
        </div>

        {placeDetails && placeDetails.reviews.length > 0 && (
          <section className="mt-8 rounded-[22px] border border-[#e9eaf2] bg-white/90 p-5 shadow-[0_14px_40px_rgba(40,42,78,0.05)] sm:p-7" aria-labelledby="reviews-heading">
            <p className="text-[9px] font-bold tracking-[0.14em] text-[#7770dc]">
              GUEST FEEDBACK
            </p>
            <h2 id="reviews-heading" className="mt-1 text-[20px] font-bold tracking-[-0.04em] text-[#2b2d47]">
              Google reviews
            </h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {placeDetails.reviews.map((review, index) => (
                <article key={`${review.author_name ?? "guest"}-${index}`} className="rounded-2xl border border-[#ededf4] bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold text-[#383a52]">
                      {review.author_name || "Google reviewer"}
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
            Want to compare more stays in {destination.name}?
          </p>
          <Link
            href={`/locations/${destinationSlug(destination.name)}${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ""}#hotels-heading`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#f1efff] px-4 py-2.5 text-[10px] font-bold text-[#5c51db] transition hover:bg-[#e9e6ff]"
          >
            See all hotels <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </main>
  );
}
