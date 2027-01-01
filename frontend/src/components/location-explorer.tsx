"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bot,
  Bus,
  Coffee,
  Landmark,
  MapPin,
  Send,
  Sparkles,
  Star,
  TrainFront,
  type LucideIcon,
} from "lucide-react";
import type { LocationContent, NearbyPlace } from "@/lib/location-content";
import { destinationSlug } from "@/lib/travel-data";
import { SiteHeader } from "@/components/site-header";
import { MapPreview } from "@/components/map-preview";
import {
  requestBackend,
  type PlaceSearchResponse,
  type PlaceSummary,
} from "@/lib/backend-api";
import { useTranslation } from "@/lib/translations";

type ChatMessage = {
  role: "assistant" | "traveler";
  text: string;
};

function NearbyCard({
  place,
  icon: Icon,
}: {
  place: NearbyPlace;
  icon: LucideIcon;
}) {
  const { t } = useTranslation();
  return (
    <article className="flex gap-3 rounded-2xl border border-[#ededf4] bg-white/90 p-4 transition hover:-translate-y-0.5 hover:border-[#dbd7ff] hover:shadow-[0_10px_24px_rgba(66,61,145,0.07)]">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f1efff] text-[#6a5fe0]">
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#7770dc]">
          {t(place.category)}
        </p>
        <h3 className="mt-1 text-[13px] font-bold text-[#303149]">{place.name}</h3>
        <p className="mt-1 text-[10px] font-medium text-[#9698a9]">{place.distance}</p>
        <p className="mt-2 text-[11px] leading-[1.7] text-[#73768b]">
          {place.note}
        </p>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-semibold text-[#6f7186]">
          <span className="inline-flex items-center gap-1">
            {place.rating != null ? (
              <>
                <Star size={11} className="text-[#e5a938]" fill="currentColor" />
                {place.rating.toFixed(1)}
                {place.userRatingCount != null &&
                  ` · ${place.userRatingCount.toLocaleString()} ratings`}
              </>
            ) : (
              t("Rating unavailable")
            )}
          </span>
          {place.priceLevel && (
            <span>
              {t("Price")}: {place.priceLevel.replace(/^PRICE_LEVEL_/, "").replaceAll("_", " ").toLowerCase()}
            </span>
          )}
          {place.diningFeatures?.map((feature) => (
            <span key={feature}>{feature}</span>
          ))}
        </div>
        {place.openingHours && (
          <details className="mt-2 text-[10px] text-[#687087]">
            <summary className="cursor-pointer font-semibold">
              {t("Listed opening hours")}
            </summary>
            <p className="mt-1 whitespace-pre-line leading-4">
              {place.openingHours}
            </p>
          </details>
        )}
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {place.phone && (
            <a href={`tel:${place.phone}`} className="text-[10px] font-semibold text-[#655bdb] hover:underline">
              {t("Call")}
            </a>
          )}
          {place.website && (
            <a href={place.website} target="_blank" rel="noreferrer" className="text-[10px] font-semibold text-[#655bdb] hover:underline">
              {t("Official website")}
            </a>
          )}
          {place.mapUri && (
            <a href={place.mapUri} target="_blank" rel="noreferrer" className="text-[10px] font-semibold text-[#655bdb] hover:underline">
              {t("Open map")}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function placeCategory(
  types: string[],
  fallback: string,
  t: (text: string) => string,
): string {
  const knownTypes: [string, string][] = [
    ["catering.restaurant", "Restaurant"],
    ["restaurant", "Restaurant"],
    ["catering.cafe", "Cafe"],
    ["cafe", "Cafe"],
    ["accommodation.hotel", "Hotel"],
    ["hotel", "Hotel"],
    ["leisure.park", "Park"],
    ["tourism.attraction", "Tourist attraction"],
    ["tourism.sights", "Tourist sight"],
    ["entertainment.museum", "Museum"],
    ["natural", "Nature area"],
    ["public_transport", "Public transport"],
    ["railway", "Railway"],
    ["airport", "Airport"],
  ];
  const match = knownTypes.find(([type]) =>
    types.some((placeType) => placeType === type || placeType.startsWith(`${type}.`)),
  );
  return t(match?.[1] ?? fallback);
}

function placeKind(
  types: string[],
): "hotel" | "restaurant" | "attraction" | "park" | "transport" | "other" {
  if (types.some((type) => type.startsWith("accommodation.") || type === "lodging")) {
    return "hotel";
  }
  if (
    types.some(
      (type) =>
        type.startsWith("catering.") ||
        type === "restaurant" ||
        type === "cafe",
    )
  ) {
    return "restaurant";
  }
  if (
    types.some(
      (type) =>
        type.startsWith("tourism.") ||
        type === "tourism" ||
        type === "tourist_attraction" ||
        type === "museum" ||
        type.startsWith("natural."),
    )
  ) {
    return "attraction";
  }
  if (types.some((type) => type.startsWith("leisure.park"))) return "park";
  if (
    types.some(
      (type) =>
        type.startsWith("public_transport") ||
        type.startsWith("railway") ||
        type === "airport" ||
        type === "bus_station" ||
        type === "train_station",
    )
  ) {
    return "transport";
  }
  return "other";
}

function toNearbyPlace(
  place: PlaceSummary,
  category: string,
  t: (text: string) => string,
): NearbyPlace {
  const distance = place.distance_meters;
  return {
    id: place.place_id,
    name: place.name,
    category: placeCategory(place.types, category, t),
    distance:
      distance == null
        ? t("Distance unavailable")
        : distance < 1000
          ? `${distance} ${t("m away")}`
          : `${(distance / 1000).toFixed(1)} ${t("km away")}`,
    note: t(place.editorial_summary || place.address || "Geoapify place listing."),
    mapUri: place.map_uri ?? place.google_maps_uri ?? undefined,
    rating: place.rating,
    userRatingCount: place.user_rating_count,
    priceLevel: place.price_level,
    phone: place.national_phone_number,
    website: place.website_uri,
    openingHours: place.opening_hours,
    diningFeatures: place.dining_features ?? [],
  };
}

function toHotelPreview(place: PlaceSummary, t: (text: string) => string) {
  return {
    slug: place.place_id,
    name: place.name,
    rating: place.rating?.toFixed(1) ?? "—",
    reviewCount:
      place.user_rating_count == null
        ? t("Reviews unavailable")
        : `${place.user_rating_count.toLocaleString()} ${t("Google ratings")}`,
    price:     place.price_level?.replace("PRICE_LEVEL_", "").replaceAll("_", " ") ?? t("Price unavailable"),
    address: place.address ?? t("Address unavailable"),
    description: t(place.editorial_summary ?? "Geoapify place listing."),
    amenities: [],
    menu: [],
    phone: place.national_phone_number ?? undefined,
    website: place.website_uri ?? undefined,
    openingHours: place.opening_hours ?? undefined,
    mapUri: place.google_maps_uri ?? place.map_uri ?? undefined,
    distance:
      place.distance_meters == null
        ? undefined
        : place.distance_meters < 1000
          ? `${place.distance_meters} ${t("m away")}`
          : `${(place.distance_meters / 1000).toFixed(1)} ${t("km away")}`,
    diningFeatures: place.dining_features ?? [],
  };
}

export function LocationExplorer({
  location,
  searchQuery,
}: {
  location: LocationContent;
  searchQuery?: string;
}) {
  const { t } = useTranslation();
  const [placeResults, setPlaceResults] = useState<PlaceSearchResponse | null>(null);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [placesLoading, setPlacesLoading] = useState(true);
  const [radiusKm, setRadiusKm] = useState(10);
  const [indiaQuery, setIndiaQuery] = useState(
    searchQuery?.trim() || location.destination.name,
  );
  const [submittedIndiaQuery, setSubmittedIndiaQuery] = useState(
    searchQuery?.trim() || location.destination.name,
  );
  const [showLesserKnown, setShowLesserKnown] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [chatError, setChatError] = useState<string | null>(null);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: `Hi! Ask me for ideas for your ${location.destination.name} trip. I can use the live place results shown here when the backend and Ollama are running.`,
    },
  ]);

  const { destination } = location;
  const mapQuery = searchQuery?.trim() || `${destination.name}, ${destination.country}`;

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      destination: mapQuery,
      radius_km: String(radiusKm),
      india_query: submittedIndiaQuery,
      include_india_discovery: "true",
    });

    async function loadPlaces() {
      setPlacesLoading(true);
      setPlacesError(null);
      setPlaceResults(null);
      try {
        const results = await requestBackend<PlaceSearchResponse>(
          `/api/places/search?${params.toString()}`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) setPlaceResults(results);
      } catch (error) {
        if (!controller.signal.aborted) {
          setPlacesError(
            error instanceof Error
              ? error.message
              : "Could not load Geoapify place results.",
          );
          setPlaceResults(null);
        }
      } finally {
        if (!controller.signal.aborted) setPlacesLoading(false);
      }
    }

    void loadPlaces();
    return () => controller.abort();
  }, [mapQuery, radiusKm, submittedIndiaQuery]);

  useEffect(() => {
    if (window.location.hash !== "#ai-assistant") return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("ai-assistant")?.scrollIntoView({
        behavior: "smooth",
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [placesLoading]);

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = chatMessage.trim();
    if (!question || sendingMessage) return;

    setMessages((current) => [...current, { role: "traveler", text: question }]);
    setChatMessage("");
    setChatError(null);
    setSendingMessage(true);

    const nearby = placeResults?.nearby;
    const prefersAttractions =
      /\b(attraction|sight|things to do|places? to (?:see|visit)|tourist|temple|palace|fort|museum|explore)\b/i.test(
        question,
      );
    const prefersHotels = /\b(hotel|stay|room|accommodation|lodging)\b/i.test(
      question,
    );
    const prefersTransport = /\b(bus|train|station|transport|airport|taxi)\b/i.test(
      question,
    );
    const groups = nearby
      ? prefersAttractions
        ? [
            ["attraction", nearby.attractions],
            ["rest stop", nearby.rest_stops],
            ["hotel", nearby.hotels],
          ] as const
        : prefersHotels
        ? [
            ["hotel", nearby.hotels],
            ["attraction", nearby.attractions],
            ["rest stop", nearby.rest_stops],
            ["transport", nearby.transport],
          ] as const
        : prefersTransport
          ? [
              ["transport", nearby.transport],
              ["attraction", nearby.attractions],
              ["rest stop", nearby.rest_stops],
              ["hotel", nearby.hotels],
            ] as const
          : [
              ["attraction", nearby.attractions],
              ["rest stop", nearby.rest_stops],
              ["hotel", nearby.hotels],
              ["transport", nearby.transport],
            ] as const
      : [];
    const context = groups
      .flatMap(([category, places], index) =>
        places.slice(0, index === 0 ? 10 : 5).map((place) => ({
          name: place.name,
          category,
          address: place.address ?? undefined,
          rating: place.rating ?? undefined,
          user_rating_count: place.user_rating_count ?? undefined,
          website_uri: place.website_uri ?? undefined,
          types: place.types.slice(0, 12),
          distance_meters: place.distance_meters ?? undefined,
          opening_hours: place.opening_hours ?? undefined,
        })),
      )
      .slice(0, 20);

    try {
      const result = await requestBackend<{ reply: string; model: string }>(
        "/api/chat",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: question,
            destination: mapQuery,
            context,
          }),
        },
      );
      setMessages((current) => [
        ...current,
        { role: "assistant", text: result.reply },
      ]);
    } catch (error) {
      setChatError(
        error instanceof Error ? error.message : "Could not reach Ollama.",
      );
    } finally {
      setSendingMessage(false);
    }
  }

  function handleIndiaSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = indiaQuery.trim();
    if (query) setSubmittedIndiaQuery(query);
  }

  const transportPlaces =
    placeResults?.nearby.transport.map((place) =>
      toNearbyPlace(place, "Geoapify transport", t),
    ) ?? location.transport;
  const attractionPlaces =
    placeResults?.nearby.attractions.map((place) =>
      toNearbyPlace(place, "Geoapify attraction", t),
    ) ?? [];
  const restStopPlaces =
    placeResults?.nearby.rest_stops.map((place) =>
      toNearbyPlace(place, "Geoapify result", t),
    ) ?? location.restStops;
  const hotels =
    placeResults?.nearby.hotels.map((place) => toHotelPreview(place, t)) ??
    location.hotels;
  const indiaPlaces = placeResults
    ? showLesserKnown
      ? placeResults.lesser_known_places
      : placeResults.india_discovery
    : [];
  const mapPlaces = useMemo(
    () =>
      placeResults
        ? [
            ...placeResults.nearby.attractions,
            ...placeResults.nearby.transport,
            ...placeResults.nearby.rest_stops,
            ...placeResults.nearby.hotels,
          ].map((place) => ({
            name: place.name,
            category: placeCategory(place.types, "Nearby place", t),
            kind: placeKind(place.types),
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
          }))
        : [],
    [placeResults, t],
  );

  return (
    <main className="ambient-background min-h-screen">
      <SiteHeader />

      <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-7 sm:px-8 sm:pt-10">
        <section
          className="relative flex min-h-[300px] items-end overflow-hidden rounded-[28px] bg-cover bg-center p-6 text-white shadow-[0_22px_55px_rgba(48,43,117,0.16)] sm:min-h-[360px] sm:p-10"
          style={{
            backgroundImage: `linear-gradient(90deg, rgb(27 43 34 / 92%), rgb(35 55 42 / 54%) 58%, rgb(37 57 43 / 15%)), url("${destination.image}")`,
          }}
        >
          <div className="absolute -right-16 -top-28 size-72 rounded-full border border-white/15" />
          <div className="relative max-w-[650px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[9px] font-bold tracking-[0.15em] backdrop-blur">
              <Sparkles size={11} /> {t("DESTINATION GUIDE")} · {placeResults ? t("LIVE PLACES") : t("PREVIEW")}
            </span>
            <p className="mt-5 text-[12px] font-medium text-white/75">
              {destination.country}
            </p>
            <h1 className="mt-1 text-[42px] font-semibold tracking-[-0.06em] sm:text-[58px]">
              {destination.name}
            </h1>
            <p className="mt-3 max-w-[540px] text-[13px] leading-6 text-white/80 sm:text-[15px]">
              {location.overview}
            </p>
          </div>
        </section>

        <div className="mt-7 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <MapPreview
            placeName={destination.name}
            query={mapQuery}
            center={placeResults?.destination.location}
            places={mapPlaces}
          />
          <section className="rounded-[22px] border border-[#e9eaf2] bg-white/90 p-5 shadow-[0_14px_40px_rgba(40,42,78,0.05)] sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold tracking-[0.14em] text-[#7770dc]">
                  {t("PLAN YOUR ARRIVAL")}
                </p>
                <h2 className="mt-1 text-[19px] font-bold tracking-[-0.04em] text-[#2b2d47]">
                  {t("Getting around")}
                </h2>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#f1efff] text-[#6b60df]">
                <Bus size={18} />
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-[1.75] text-[#7d8094]">
              {t("Nearby results within")}
              <select
                value={radiusKm}
                onChange={(event) => setRadiusKm(Number(event.target.value))}
                aria-label={t("Nearby search radius in kilometers")}
                className="mx-1.5 rounded-lg border border-[#e7e7ef] bg-white px-2 py-1 text-[10px] font-semibold text-[#5f6178] outline-none focus:border-[#bdb7ff]"
              >
                {[1, 5, 10, 25, 50, 100].map((radius) => (
                  <option key={radius} value={radius}>
                    {radius} km
                  </option>
                ))}
              </select>
              {t("of")} {destination.name}. {t("Geoapify results update when the radius changes.")}
            </p>
            {placesLoading && (
              <p className="mt-3 animate-pulse text-[10px] font-semibold text-[#6b60df]">
                {t("Searching Geoapify…")}
              </p>
            )}
            {placesError && (
              <p
                role="status"
                className="mt-3 rounded-xl border border-[#f1e6c8] bg-[#fffbf1] px-3 py-2.5 text-[10px] leading-5 text-[#8d7444]"
              >
                {t("Live place search unavailable:")} {t(placesError)}
                {!placeResults && location.transport.length > 0
                  ? ` ${t("Showing clearly labeled preview suggestions.")}`
                  : ""}
              </p>
            )}
            <div className="mt-4 grid gap-3">
              {transportPlaces.map((place, index) => (
                <NearbyCard
                  key={`${place.id ?? place.name}-${index}`}
                  place={place}
                  icon={index === 0 ? Bus : TrainFront}
                />
              ))}
              {transportPlaces.length === 0 && (
                <p className="rounded-xl bg-[#f7f7fb] p-4 text-[10px] leading-5 text-[#777a90]">
                  {t("No transport results were found in this radius.")}
                </p>
              )}
            </div>
          </section>
        </div>

        <section className="mt-12" aria-labelledby="attractions-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[9px] font-extrabold tracking-[0.16em] text-[#7770dc]">
                {t("PLACES TO EXPLORE")}
              </p>
              <h2
                id="attractions-heading"
                className="mt-1 text-[24px] font-bold tracking-[-0.05em] text-[#292b45]"
              >
                {t("Nearby tourist attractions")}
              </h2>
              <p className="mt-1.5 text-[11px] leading-5 text-[#85889b]">
                {t("Map listings within")} {radiusKm} km {t("of")} {destination.name}; {t("check current access and hours before visiting.")}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-2 text-[10px] font-semibold text-[#85889b]">
              <Landmark size={13} className="text-[#7167e8]" />
              {placeResults ? t("Geoapify results") : t("Live results require backend")}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {attractionPlaces.map((place, index) => (
              <NearbyCard
                key={`${place.id ?? place.name}-${index}`}
                place={place}
                icon={Landmark}
              />
            ))}
            {placeResults && attractionPlaces.length === 0 && (
              <p className="rounded-xl bg-white/80 p-4 text-[10px] leading-5 text-[#777a90]">
                {t("No nearby tourist attractions were found in this radius.")}
              </p>
            )}
          </div>
        </section>

        <section className="mt-12" aria-labelledby="stops-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[9px] font-extrabold tracking-[0.16em] text-[#7770dc]">
                {t("TAKE A BREATHER")}
              </p>
              <h2
                id="stops-heading"
                className="mt-1 text-[24px] font-bold tracking-[-0.05em] text-[#292b45]"
              >
                {t("Nearby rest stops")}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-2 text-[10px] font-semibold text-[#85889b]">
              <Coffee size={13} className="text-[#7167e8]" />
              {placeResults
                ? t("Geoapify results")
                : location.restStops.length > 0
                  ? t("Preview suggestions")
                  : t("Live results require backend")}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {restStopPlaces.map((place, index) => (
              <NearbyCard
                key={`${place.id ?? place.name}-${index}`}
                place={place}
                icon={Coffee}
              />
            ))}
            {restStopPlaces.length === 0 && (
              <p className="rounded-xl bg-white/80 p-4 text-[10px] leading-5 text-[#777a90]">
                {t("No nearby rest-stop results were found.")}
              </p>
            )}
          </div>
        </section>

        <section className="mt-12 rounded-[24px] border border-[#e9eaf2] bg-white/85 p-5 shadow-[0_12px_35px_rgba(40,42,78,0.05)] sm:p-7" aria-labelledby="india-discovery-heading">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="text-[9px] font-extrabold tracking-[0.16em] text-[#7770dc]">
                {t("BEYOND THE USUAL ROUTE")}
              </p>
              <h2
                id="india-discovery-heading"
                className="mt-1 text-[24px] font-bold tracking-[-0.05em] text-[#292b45]"
              >
                {t("Discover places across India")}
              </h2>
              <p className="mt-1.5 max-w-[580px] text-[11px] leading-5 text-[#85889b]">
                {t("Search place names across India with Geoapify. Coverage depends on map data and results are not exhaustive.")}
              </p>
            </div>
            <form onSubmit={handleIndiaSearch} className="flex w-full gap-2 lg:max-w-[470px]">
              <input
                value={indiaQuery}
                onChange={(event) => setIndiaQuery(event.target.value)}
                aria-label={t("Search places across India")}
                placeholder={t("Try a place name: Amber Fort, Hampi, Konark Temple")}
                className="h-11 min-w-0 flex-1 rounded-xl border border-[#e8e5dc] bg-white px-3.5 text-[11px] outline-none transition focus:border-[#c4d2be] focus:ring-2 focus:ring-[#56745d]/10"
              />
              <button
                type="submit"
                disabled={placesLoading || !indiaQuery.trim()}
                className="h-11 rounded-xl bg-[#355e4d] px-4 text-[11px] font-bold text-white transition hover:bg-[#294b3d] disabled:cursor-wait disabled:opacity-60"
              >
                {t("Search")}
              </button>
            </form>
          </div>
          {placeResults && (
            <>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex rounded-xl bg-[#f4f3f9] p-1" aria-label={t("India results filter")}>
                  <button
                    type="button"
                    onClick={() => setShowLesserKnown(false)}
                    aria-pressed={!showLesserKnown}
                    className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${
                      !showLesserKnown
                        ? "bg-white text-[#5e54d5] shadow-sm"
                        : "text-[#777a90]"
                    }`}
                  >
                    {t("All matches")} ({placeResults.india_discovery.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLesserKnown(true)}
                    aria-pressed={showLesserKnown}
                    disabled={placeResults.lesser_known_places.length === 0}
                    title={placeResults.lesser_known_rule}
                    className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      showLesserKnown
                        ? "bg-white text-[#5e54d5] shadow-sm"
                        : "text-[#777a90]"
                    }`}
                  >
                    {t("Lesser-known unavailable")}
                  </button>
                </div>
                {placeResults.lesser_known_places.length === 0 && (
                  <p className="max-w-[480px] text-[9px] leading-4 text-[#85889b]">
                    {placeResults.lesser_known_rule}
                  </p>
                )}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {indiaPlaces.map((place, index) => (
                  <article
                    key={`${place.place_id}-${index}`}
                    className="rounded-2xl border border-[#ededf4] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#dbd7ff] hover:shadow-[0_10px_24px_rgba(66,61,145,0.07)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[12px] font-bold text-[#303149]">
                        {place.name}
                      </h3>
                      {place.rating != null && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-[#6f7186]">
                          <Star size={11} fill="currentColor" className="text-[#e5a938]" />
                          {place.rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-[10px] leading-5 text-[#85889b]">
                      {place.address || place.editorial_summary || t("Geoapify place result")}
                    </p>
                    {(place.map_uri || place.google_maps_uri) && (
                      <a
                        href={place.map_uri ?? place.google_maps_uri ?? undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#655bdb] hover:underline"
                      >
                        {t("Open map")} <ArrowUpRight size={12} />
                      </a>
                    )}
                  </article>
                ))}
              </div>
              {indiaPlaces.length === 0 && (
                <p className="mt-4 rounded-xl bg-[#f7f7fb] p-4 text-[11px] text-[#777a90]">
                  {t("No results found for this place name. Try a different name.")}
                </p>
              )}
            </>
          )}
        </section>

        <section className="mt-12" aria-labelledby="hotels-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[9px] font-extrabold tracking-[0.16em] text-[#7770dc]">
                {t("PLACES TO STAY")}
              </p>
              <h2
                id="hotels-heading"
                className="mt-1 text-[24px] font-bold tracking-[-0.05em] text-[#292b45]"
              >
                {t("Hotels in")} {destination.name}
              </h2>
            </div>
            <p className="max-w-[360px] text-[10px] leading-5 text-[#8a8d9f]">
              {placeResults
                ? t("Live Geoapify listings; Google ratings and reviews appear on hotel details when configured.")
                : location.hotels.length > 0
                  ? t("Hotel ratings, prices, and menus shown here are sample content, not live listings.")
                  : t("Live hotel listings appear when the backend and Geoapify are configured.")}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {hotels.map((hotel) => (
              <article
                key={hotel.slug}
                className="overflow-hidden rounded-[22px] border border-[#e9eaf2] bg-white/90 shadow-[0_12px_35px_rgba(40,42,78,0.05)] transition duration-300 hover:-translate-y-1 hover:border-[#d8d4ff] hover:shadow-[0_18px_40px_rgba(66,61,145,0.1)]"
              >
                <div
                  className="relative h-40 bg-cover bg-center"
                  style={{ backgroundImage: `url("${destination.image}")` }}
                >
                  <span className="absolute left-4 top-4 rounded-full border border-white/30 bg-white/85 px-3 py-1.5 text-[9px] font-bold tracking-[0.1em] text-[#6860d8] backdrop-blur">
                    {placeResults ? t("GEOAPIFY LISTING") : t("SAMPLE LISTING")}
                  </span>
                  <span className="absolute bottom-4 right-4 inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-1.5 text-[11px] font-bold text-white backdrop-blur">
                    <Star size={12} fill="currentColor" className="text-[#ffd46a]" />
                    {hotel.rating === "—" ? t("Rating unavailable") : hotel.rating}
                  </span>
                </div>
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[17px] font-bold tracking-[-0.035em] text-[#2d2f49]">
                        {hotel.name}
                      </h3>
                      <p className="mt-1 text-[10px] text-[#9295a7]">
                        {hotel.reviewCount} · {hotel.price}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] leading-5 text-[#777a8f]">
                    {hotel.description}
                  </p>
                  <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-5 text-[#8a8d9e]">
                    <MapPin size={12} className="mt-0.5 shrink-0 text-[#7770dc]" />
                    {hotel.address}
                  </p>
                  {hotel.distance && (
                    <p className="mt-1 text-[10px] text-[#8a8d9e]">
                      {hotel.distance} {t("from destination")}
                    </p>
                  )}
                  {hotel.openingHours && (
                    <details className="mt-2 text-[10px] text-[#687087]">
                      <summary className="cursor-pointer font-semibold">
                        {t("Listed opening hours")}
                      </summary>
                      <p className="mt-1 whitespace-pre-line leading-4">
                        {hotel.openingHours}
                      </p>
                    </details>
                  )}
                  {hotel.diningFeatures && hotel.diningFeatures.length > 0 && (
                    <p className="mt-2 text-[10px] leading-4 text-[#68736a]">
                      {t("On-site dining:")} {hotel.diningFeatures.map(t).join(" · ")}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {hotel.amenities.slice(0, 3).map((amenity) => (
                      <span
                        key={amenity}
                        className="rounded-full bg-[#f5f4fa] px-2.5 py-1 text-[9px] font-medium text-[#73758a]"
                      >
                        {amenity}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
                    {hotel.phone && (
                    <a href={`tel:${hotel.phone}`} className="text-[10px] font-semibold text-[#655bdb] hover:underline">
                      {t("Call hotel")}
                    </a>
                    )}
                    {hotel.website && (
                    <a href={hotel.website} target="_blank" rel="noreferrer" className="text-[10px] font-semibold text-[#655bdb] hover:underline">
                      {t("Official website")}
                    </a>
                    )}
                    {hotel.mapUri && (
                    <a href={hotel.mapUri} target="_blank" rel="noreferrer" className="text-[10px] font-semibold text-[#655bdb] hover:underline">
                      {t("Map")}
                    </a>
                    )}
                  </div>
                  <Link
                    href={`/locations/${destinationSlug(destination.name)}/hotels/${encodeURIComponent(hotel.slug)}?q=${encodeURIComponent(mapQuery)}`}
                    className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#355e4d] text-[11px] font-bold text-white shadow-[0_8px_18px_rgba(53,94,77,0.18)] transition hover:-translate-y-0.5 hover:bg-[#294b3d] hover:shadow-[0_12px_24px_rgba(53,94,77,0.24)]"
                  >
                    {t("View hotel details")} <ArrowUpRight size={14} />
                  </Link>
                </div>
              </article>
            ))}
            {hotels.length === 0 && (
              <p className="rounded-2xl border border-[#e9eaf2] bg-white/80 p-5 text-[11px] leading-5 text-[#777a90]">
                {t("No hotel listings were found in this radius. Try increasing the nearby search radius.")}
              </p>
            )}
          </div>
        </section>

        <section
          id="ai-assistant"
          className="mt-12 grid gap-5 overflow-hidden rounded-[24px] bg-[#2f493c] p-5 text-white shadow-[0_18px_45px_rgba(38,60,46,0.17)] sm:p-7 lg:grid-cols-[0.8fr_1.2fr] lg:p-8"
          aria-labelledby="chat-heading"
        >
          <div className="flex flex-col justify-between gap-5">
            <div>
              <span className="flex size-11 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#e1ddff]">
                <Bot size={22} />
              </span>
              <p className="mt-5 text-[9px] font-bold tracking-[0.16em] text-white/60">
                {t("TRAVELMATE ASSISTANT")}
              </p>
              <h2
                id="chat-heading"
                className="mt-1 text-[22px] font-semibold tracking-[-0.045em]"
              >
                {t("A little help planning")} {destination.name}
              </h2>
              <p className="mt-2 max-w-[380px] text-[11px] leading-5 text-white/70">
                {t("Ask about nearby stays, transport, or ideas around")} {destination.name}. {t("Replies use your local Qwen model through the FastAPI backend.")}
              </p>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[10px] font-medium text-white/80">
              <span
                className={`size-2 rounded-full ${
                  sendingMessage ? "animate-pulse bg-[#f4c874]" : "bg-[#7dd5ad]"
                }`}
              />
              {sendingMessage ? t("Qwen is replying…") : t("Local Ollama chat")}
            </div>
          </div>
          <div className="flex min-h-[320px] flex-col overflow-hidden rounded-[18px] border border-white/15 bg-white text-[#303149]">
            <div className="flex items-center justify-between border-b border-[#f0f0f5] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-xl bg-[#edf2e9] text-[#56745d]">
                  <Sparkles size={15} />
                </span>
                <div>
                  <p className="text-[11px] font-bold">{t("Trip chat")}</p>
                  <p className="text-[9px] text-[#999bad]">Ollama · qwen2.5:3b</p>
                </div>
              </div>
              <span className="rounded-full bg-[#eef8f2] px-2.5 py-1 text-[9px] font-bold text-[#438768]">
                LOCAL AI
              </span>
            </div>
            <div
              className="flex-1 space-y-3 overflow-y-auto p-4"
              aria-live="polite"
              aria-label={t("Chat messages")}
              aria-busy={sendingMessage}
            >
              {messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[10px] leading-5 ${
                    message.role === "traveler"
                      ? "ml-auto rounded-br-md bg-[#4d7358] text-white"
                      : "rounded-bl-md bg-[#f4f3fa] text-[#5f6177]"
                  }`}
                >
                    {message.text.startsWith("Hi! Ask me for ideas for your ")
                    ? t("Hi! Ask me for ideas for your {destination} trip. I can use the live place results shown here when the backend and Ollama are running.").replace("{destination}", destination.name)
                    : message.text}
                </div>
              ))}
              {sendingMessage && (
                <p className="text-[10px] text-[#85889b]">{t("Waiting for Ollama…")}</p>
              )}
            </div>
            <form onSubmit={handleSend} className="flex gap-2 border-t border-[#f0f0f5] p-3">
              <input
                value={chatMessage}
                onChange={(event) => setChatMessage(event.target.value)}
                placeholder={`${t("Ask about")} ${destination.name}...`}
                aria-label={t("Ask the travel assistant")}
                className="h-10 min-w-0 flex-1 rounded-xl border border-[#e9e7df] px-3 text-[11px] outline-none transition focus:border-[#c4d2be] focus:ring-2 focus:ring-[#56745d]/10"
              />
              <button
                type="submit"
                aria-label={t("Send message")}
                disabled={sendingMessage || !chatMessage.trim()}
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#355e4d] text-white transition hover:-translate-y-0.5 hover:bg-[#294b3d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={15} />
              </button>
            </form>
            {chatError && (
              <p role="alert" className="border-t border-[#f0d9d9] bg-[#fff8f8] px-4 py-2.5 text-[10px] leading-5 text-[#a44e55]">
                {chatError}
              </p>
            )}
          </div>
        </section>

        <Link
          href="/"
          className="mx-auto mt-8 flex w-fit items-center gap-2 text-[11px] font-semibold text-[#56745d] transition hover:gap-3"
        >
          <ArrowUpRight size={14} className="-rotate-135" /> Back to home
        </Link>
      </div>
    </main>
  );
}
