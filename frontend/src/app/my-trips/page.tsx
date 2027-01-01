"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ExternalLink,
  Hotel,
  MapPin,
  Phone,
  Star,
  Trash2,
  Utensils,
  Users,
} from "lucide-react";
import { useTranslation } from "@/lib/translations";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MapPreview } from "@/components/map-preview";
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
} from "@/components/scroll-motion";
import {
  requestBackend,
  type PlaceSearchResponse,
  type PlaceSummary,
  type TripRouteResponse,
} from "@/lib/backend-api";
import { readSavedTrips, removeSavedTrip, type SavedTrip } from "@/lib/trip-storage";

function TripPlaceCard({
  place,
  icon: Icon,
}: {
  place: PlaceSummary;
  icon: typeof Hotel;
}) {
  const { t } = useTranslation();
  return (
    <article className="rounded-xl border border-[#ecebe4] bg-white p-3.5">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 text-[#65806a]">
          <Icon size={15} />
        </span>
        <div className="min-w-0">
          <h4 className="text-[14px] font-semibold text-[#303b32]">
            {place.name}
          </h4>
          <p className="mt-1 text-[12px] leading-5 text-[#657267]">
            {place.address || t("Address unavailable")}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#596b5d]">
            {place.rating == null ? (
              <span>{t("Rating unavailable")}</span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <Star size={11} className="text-[#e5a938]" fill="currentColor" />
                {place.rating.toFixed(1)}
                {place.user_rating_count == null
                  ? ""
                  : ` · ${place.user_rating_count.toLocaleString()} ratings`}
              </span>
            )}
            {place.price_level && (
              <span>
                {t("Price")}: {place.price_level.replace(/^PRICE_LEVEL_/, "").replaceAll("_", " ").toLowerCase()}
              </span>
            )}
            {place.distance_meters != null && (
              <span>
                {place.distance_meters < 1000
                  ? `${place.distance_meters} ${t("m away")}`
                  : `${(place.distance_meters / 1000).toFixed(1)} ${t("km away")}`}
              </span>
            )}
          </div>
          {place.editorial_summary && (
            <p className="mt-2 text-[12px] leading-5 text-[#657267]">
              {place.editorial_summary}
            </p>
          )}
          {(place.dining_features?.length ?? 0) > 0 && (
            <p className="mt-1.5 text-[12px] leading-5 text-[#596b5d]">
              {place.dining_features?.join(" · ")}
            </p>
          )}
          {place.opening_hours && (
            <details className="mt-2 text-[12px] text-[#596b5d]">
              <summary className="cursor-pointer font-semibold">
              {t("Listed opening hours")}
              </summary>
              <p className="mt-1 whitespace-pre-line leading-4">
                {place.opening_hours}
              </p>
            </details>
          )}
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
            {place.national_phone_number && (
              <a
                href={`tel:${place.national_phone_number}`}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#355e4d] hover:underline"
              >
                <Phone size={10} /> {t("Call")}
              </a>
            )}
            {(place.google_maps_uri || place.map_uri) && (
              <a
                href={place.google_maps_uri || place.map_uri || undefined}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#355e4d] hover:underline"
              >
                {t("Map")} <ExternalLink size={10} />
              </a>
            )}
            {place.website_uri && (
              <a
                href={place.website_uri}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#355e4d] hover:underline"
              >
                {t("Website")} <ExternalLink size={10} />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function SavedTripNearby({
  origin,
  destination,
}: {
  origin: string;
  destination: string;
}) {
  const { t } = useTranslation();
  const [results, setResults] = useState<PlaceSearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [route, setRoute] = useState<TripRouteResponse | null>(null);
  const [routeLoading, setRouteLoading] = useState(true);
  const [routeError, setRouteError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      destination,
      radius_km: "10",
      include_india_discovery: "false",
    });
    const routeParams = new URLSearchParams({ origin, destination });

    async function loadNearbyPlaces() {
      setLoading(true);
      setError(null);
      try {
        const nearby = await requestBackend<PlaceSearchResponse>(
          `/api/places/search?${params.toString()}`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) setResults(nearby);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load nearby places.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    async function loadDrivingRoute() {
      setRouteLoading(true);
      setRouteError(null);
      setRoute(null);
      try {
        const drivingRoute = await requestBackend<TripRouteResponse>(
          `/api/trips/route?${routeParams.toString()}`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) setRoute(drivingRoute);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setRouteError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load the driving route.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setRouteLoading(false);
      }
    }

    void loadNearbyPlaces();
    void loadDrivingRoute();
    return () => controller.abort();
  }, [destination, origin]);

  const restaurants = useMemo(() =>
    results?.nearby.rest_stops.filter((place) =>
      place.types.some(
        (type) =>
          type.startsWith("catering.") ||
          ["restaurant", "cafe", "meal_takeaway", "meal_delivery"].includes(type),
      ),
    ) ?? [], [results]);
  const hotels = useMemo(() => results?.nearby.hotels ?? [], [results]);
  const mapPlaces = useMemo(() => [
    ...restaurants.map((place) => ({
      name: place.name,
      category:
        place.types.find((type) => type.startsWith("catering.")) ??
        "Restaurant or cafe",
      kind: "restaurant" as const,
      location: place.location,
      address: place.address,
      description: place.editorial_summary,
      rating: place.rating,
      userRatingCount: place.user_rating_count,
      priceLevel: place.price_level,
      openingHours: place.opening_hours,
      diningFeatures: place.dining_features ?? [],
      phone: place.national_phone_number,
      website: place.website_uri,
      googleMapsUri: place.google_maps_uri,
      mapUri: place.map_uri,
      distanceMeters: place.distance_meters,
    })),
    ...hotels.map((place) => ({
      name: place.name,
      category: "Hotel",
      kind: "hotel" as const,
      location: place.location,
      address: place.address,
      description: place.editorial_summary,
      rating: place.rating,
      userRatingCount: place.user_rating_count,
      priceLevel: place.price_level,
      openingHours: place.opening_hours,
      diningFeatures: place.dining_features ?? [],
      phone: place.national_phone_number,
      website: place.website_uri,
      googleMapsUri: place.google_maps_uri,
      mapUri: place.map_uri,
      distanceMeters: place.distance_meters,
    })),
  ], [hotels, restaurants]);

  return (
    <section className="mt-5 border-t border-[#ecebe4] pt-5">
      <div className="mb-3">
        <p className="section-eyebrow">{t("EXPLORE THIS DESTINATION")}</p>
        <h3 className="mt-1 text-[14px] font-semibold text-[#303b32]">
          {t("Driving route, restaurants & nearby hotels")}
        </h3>
      </div>
      {loading ? (
        <p className="rounded-xl bg-[#fafaf7] px-4 py-3 text-[12px] text-[#657267]">
          {t("Finding nearby places…")}
        </p>
      ) : error ? (
        <p
          role="alert"
          className="rounded-xl border border-[#ecd8d2] bg-[#fff9f6] px-4 py-3 text-[12px] text-[#9a5147]"
        >
          {error}
        </p>
      ) : results ? (
        <>
          <MapPreview
            placeName={destination}
            query={destination}
            center={results.destination.location}
            places={mapPlaces}
            route={route?.geometry}
            routeStartName={route?.origin.name}
            heightClassName="h-[300px]"
          />
          {routeLoading ? (
            <p className="mt-2 text-[12px] text-[#657267]">
              {t("Loading the driving route from")} {origin}…
            </p>
          ) : routeError ? (
            <p
              role="alert"
              className="mt-2 text-[12px] text-[#9a5147]"
            >
              {t("Driving route unavailable:")} {t(routeError)}
            </p>
          ) : null}
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section aria-label={`${t("Restaurants")} ${t("near")} ${destination}`}>
              <h4 className="mb-2 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#303b32]">
                <Utensils size={13} /> {t("Restaurants & cafes")}
              </h4>
              {restaurants.length ? (
                <div className="space-y-2">
                  {restaurants.slice(0, 6).map((place) => (
                    <TripPlaceCard
                      key={place.place_id}
                      place={place}
                      icon={Utensils}
                    />
                  ))}
                </div>
              ) : (
                <p className="rounded-xl bg-[#fafaf7] px-3 py-3 text-[12px] text-[#657267]">
                  {t("No restaurant listings were found nearby.")}
                </p>
              )}
            </section>
            <section aria-label={`${t("Hotels")} ${t("near")} ${destination}`}>
              <h4 className="mb-2 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#303b32]">
                <Hotel size={13} /> {t("Nearby hotels")}
              </h4>
              {hotels.length ? (
                <div className="space-y-2">
                  {hotels.slice(0, 6).map((place) => (
                    <TripPlaceCard
                      key={place.place_id}
                      place={place}
                      icon={Hotel}
                    />
                  ))}
                </div>
              ) : (
                <p className="rounded-xl bg-[#fafaf7] px-3 py-3 text-[12px] text-[#657267]">
                  {t("No hotel listings were found nearby.")}
                </p>
              )}
            </section>
          </div>
          <p className="mt-3 text-[12px] leading-5 text-[#657267]">
            {t("Room availability and prices are not checked. Listed hours and service options can change; confirm with the restaurant before visiting.")}
          </p>
        </>
      ) : null}
    </section>
  );
}

export default function MyTripsPage() {
  const { t } = useTranslation();
  const [trips, setTrips] = useState<SavedTrip[]>([]);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setTrips(readSavedTrips());
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function deleteTrip(id: string) {
    try {
      removeSavedTrip(id);
      setTrips((current) => current.filter((trip) => trip.id !== id));
      setStorageError(null);
    } catch {
      setStorageError(t("This trip could not be removed from this browser."));
    }
  }

  return (
    <main className="ambient-background min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-[1080px] px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
        <FadeIn>
          <p className="section-eyebrow">{t("YOUR TRAVEL NOTES")}</p>
          <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-[36px] font-semibold tracking-[-0.05em] text-[#28352d] sm:text-[48px]">
                {t("My Trips")}
              </h1>
              <p className="mt-2 max-w-[620px] text-[15px] leading-7 text-[#657267]">
                {t("Your saved itineraries are ready whenever you want to revisit the details or pick up planning.")}
              </p>
            </div>
            <Link
              href="/plan"
              className="inline-flex h-11 w-fit items-center gap-2 rounded-xl bg-[#355e4d] px-5 text-[13px] font-semibold text-white shadow-[0_8px_18px_rgba(53,94,77,0.16)] transition hover:-translate-y-0.5 hover:bg-[#294b3d]"
            >
              {t("Plan another trip")} <ArrowRight size={15} />
            </Link>
          </div>
        </FadeIn>

        {storageError && (
          <p
            className="mt-5 rounded-xl border border-[#ecd8d2] bg-[#fff9f6] px-4 py-3 text-[13px] text-[#894d42]"
            role="alert"
          >
            {storageError}
          </p>
        )}

        {trips.length === 0 ? (
          <FadeIn>
          <section className="mt-8 rounded-[24px] border border-[#e2e8de] bg-white/90 px-6 py-14 text-center shadow-[0_16px_40px_rgba(43,55,43,0.07)]">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#edf2e9] text-[#56745d]">
              <MapPin size={22} />
            </span>
            <h2 className="mt-4 text-[21px] font-semibold text-[#303b32]">
              {t("Your next trip starts here")}
            </h2>
            <p className="mx-auto mt-2 max-w-[440px] text-[14px] leading-6 text-[#657267]">
              {t("Generate a personalized plan and it will be saved here on this device.")}
            </p>
            <Link
              href="/plan"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#355e4d] px-5 text-[13px] font-semibold text-white transition hover:bg-[#294b3d]"
            >
              {t("Start planning")} <ArrowRight size={14} />
            </Link>
          </section>
          </FadeIn>
        ) : (
          <StaggerContainer className="mt-8 space-y-5">
            {trips.map((trip) => (
              <StaggerItem key={trip.id} className="h-full">
              <Card
                className="overflow-hidden rounded-[24px] border-[#e2e8de] bg-white/92 shadow-[0_14px_38px_rgba(43,55,43,0.07)]"
              >
                <CardContent className="p-5 sm:p-7">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <p className="section-eyebrow">
                        {trip.request.destination} · {trip.request.duration_days}{" "}
                        {t(trip.request.duration_days === 1 ? "DAY" : "DAYS")}
                      </p>
                      <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.03em] text-[#303b32]">
                        {trip.response.itinerary.title}
                      </h2>
                      <p className="mt-2 max-w-[700px] text-[14px] leading-6 text-[#657267]">
                        {trip.response.itinerary.overview}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12px] font-medium text-[#596b5d]">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={12} />                           {trip.request.origin} {t("to")}{" "}
                          {trip.request.destination}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users size={12} /> {trip.request.travelers}{" "}
                          {t(trip.request.travelers === 1 ? "traveler" : "travelers")}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={12} /> {t("Budget cap")} ₹
                          {trip.request.budget_inr.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => deleteTrip(trip.id)}
                      aria-label={`${t("Remove")} ${trip.request.destination} ${t("trip")}`}
                      className="h-10 w-fit shrink-0 rounded-lg border-[#e8dfd9] text-[13px] text-[#894d42] hover:bg-[#fff7f4]"
                    >
                      <Trash2 size={14} /> {t("Remove")}
                    </Button>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {trip.response.itinerary.days.map((day) => (
                      <article
                        key={`${trip.id}-${day.day}`}
                        className="rounded-xl border border-[#e5e9e1] bg-[#f7f9f5] p-4"
                      >
                        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#56745d]">
                          {t("Day")} {day.day}
                        </p>
                        <h3 className="mt-1 text-[14px] font-semibold text-[#303b32]">
                          {day.title}
                        </h3>
                        <p className="mt-1 text-[12px] leading-5 text-[#657267]">
                          {day.activities.map((activity) => activity.name).join(" · ")}
                        </p>
                      </article>
                    ))}
                  </div>
                  <SavedTripNearby
                    origin={trip.request.origin}
                    destination={trip.request.destination}
                  />
                </CardContent>
              </Card>
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}
      </div>
    </main>
  );
}
