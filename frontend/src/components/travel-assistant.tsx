"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  Bot,
  Compass,
  ExternalLink,
  LoaderCircle,
  MapPin,
  Send,
  Star,
  UserRound,
} from "lucide-react";
import { MapPreview } from "@/components/map-preview";
import { FadeIn } from "@/components/scroll-motion";
import { SiteHeader } from "@/components/site-header";
import { useTranslation } from "@/lib/translations";
import {
  requestBackend,
  type ChatApiResponse,
  type ChatRecommendation,
  type PlaceSearchResponse,
} from "@/lib/backend-api";

type Message = {
  role: "assistant" | "traveler";
  text: string;
  places?: ChatRecommendation[];
  destination?: string;
  center?: { latitude: number; longitude: number };
};

type WikimediaImage = {
  thumbnail: string;
  sourcePage: string;
  license: string;
  artist: string | null;
};

type PlaceCardData = {
  place_id: string | null;
  name: string;
  category?: string | null;
  address?: string | null;
  rating?: number | null;
  user_rating_count?: number | null;
  price_level?: string | null;
  map_uri?: string | null;
  google_maps_uri?: string | null;
  website_uri?: string | null;
  national_phone_number?: string | null;
  location?: { latitude: number; longitude: number } | null;
  types: string[];
  distance_meters?: number | null;
  editorial_summary?: string | null;
  opening_hours?: string | null;
  dining_features?: string[] | null;
};

function plainText(markup: string | undefined): string | null {
  if (!markup) return null;
  const parsed = new DOMParser().parseFromString(markup, "text/html");
  return parsed.body.textContent?.trim() || null;
}

async function findLicensedPlaceImage(
  place: PlaceCardData,
  destination: string,
  signal: AbortSignal,
): Promise<WikimediaImage | null> {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `"${place.name}" ${destination}`,
    gsrnamespace: "6",
    gsrlimit: "8",
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "900",
    format: "json",
    origin: "*",
  });
  const response = await fetch(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
    { signal },
  );
  if (!response.ok) return null;
  const payload: unknown = await response.json();
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("query" in payload) ||
    typeof payload.query !== "object" ||
    payload.query === null ||
    !("pages" in payload.query) ||
    typeof payload.query.pages !== "object" ||
    payload.query.pages === null
  ) {
    return null;
  }

  const placeWords = place.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1);
  const pages = Object.values(payload.query.pages as Record<string, unknown>);
  for (const page of pages) {
    if (typeof page !== "object" || page === null || !("title" in page)) continue;
    const title = String(page.title).toLowerCase().replace(/[^a-z0-9]+/g, " ");
    if (!placeWords.length || !placeWords.every((word) => title.includes(word))) {
      continue;
    }
    if (!("imageinfo" in page) || !Array.isArray(page.imageinfo)) continue;
    const imageInfo = page.imageinfo[0];
    if (typeof imageInfo !== "object" || imageInfo === null) continue;
    const metadata = "extmetadata" in imageInfo ? imageInfo.extmetadata : null;
    if (typeof metadata !== "object" || metadata === null) continue;
    const thumbnail =
      "thumburl" in imageInfo && typeof imageInfo.thumburl === "string"
        ? imageInfo.thumburl
        : null;
    const sourcePage =
      "descriptionurl" in imageInfo &&
      typeof imageInfo.descriptionurl === "string"
        ? imageInfo.descriptionurl
        : null;
    const licenseValue =
      "LicenseShortName" in metadata &&
      typeof metadata.LicenseShortName === "object" &&
      metadata.LicenseShortName !== null &&
      "value" in metadata.LicenseShortName
        ? String(metadata.LicenseShortName.value).trim()
        : "";
    const artistValue =
      "Artist" in metadata &&
      typeof metadata.Artist === "object" &&
      metadata.Artist !== null &&
      "value" in metadata.Artist
        ? plainText(String(metadata.Artist.value))
        : null;
    if (!thumbnail || !sourcePage || !licenseValue) continue;
    return {
      thumbnail,
      sourcePage,
      license: licenseValue,
      artist: artistValue,
    };
  }
  return null;
}

function PlaceImage({ place, destination }: {
  place: PlaceCardData;
  destination: string;
}) {
  const { t } = useTranslation();
  const [image, setImage] = useState<WikimediaImage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const result = await findLicensedPlaceImage(
          place,
          destination,
          controller.signal,
        );
        if (!controller.signal.aborted) setImage(result);
      } catch {
        if (!controller.signal.aborted) setImage(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [destination, place]);

  if (loading) {
    return (
      <div className="flex h-36 items-center justify-center bg-[#f5f6f2] text-[12px] text-[#657267]">
        {t("Looking for a matching licensed photo…")}
      </div>
    );
  }
  if (!image) {
    return (
      <div className="flex h-20 items-center justify-center bg-[#f5f6f2] px-4 text-center text-[12px] text-[#657267]">
        {t("No verified place photo was found.")}
      </div>
    );
  }

  return (
    <figure>
      <a href={image.sourcePage} target="_blank" rel="noreferrer">
        <Image
          src={image.thumbnail}
          alt={place.name}
          width={900}
          height={360}
          unoptimized
          loading="lazy"
          className="h-36 w-full object-cover"
        />
      </a>
      <figcaption className="px-3 py-2 text-[11px] leading-4 text-[#657267]">
        {image.artist ? `Photo: ${image.artist} · ` : ""}
        {image.license} ·{" "}
        <a
          href={image.sourcePage}
          target="_blank"
          rel="noreferrer"
          className="font-semibold underline"
        >
          {t("Wikimedia Commons source")}
        </a>
      </figcaption>
    </figure>
  );
}

function RecommendationCard({
  place,
  destination,
}: {
  place: ChatRecommendation;
  destination: string;
}) {
  const { t } = useTranslation();
  return (
    <article className="overflow-hidden rounded-2xl border border-[#e2e8de] bg-white">
      <PlaceImage place={place} destination={destination} />
      <div className="p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#56745d]">
          {t(place.category ?? place.types[0]?.replaceAll("_", " ") ?? "Local listing")}
        </p>
        <h3 className="mt-1 text-[15px] font-bold text-[#303b32]">{place.name}</h3>
        {place.editorial_summary && (
          <p className="mt-2 text-[12px] leading-5 text-[#596b5d]">
            {place.editorial_summary}
          </p>
        )}
        {place.address && (
          <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-5 text-[#657267]">
            <MapPin size={12} className="mt-0.5 shrink-0" />
            {place.address}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-[#596b5d]">
          {place.rating != null ? (
            <span className="inline-flex items-center gap-1">
              <Star size={11} fill="currentColor" className="text-[#e5a938]" />
              {place.rating.toFixed(1)}
              {place.user_rating_count != null &&
                ` · ${place.user_rating_count.toLocaleString()} ratings`}
            </span>
          ) : (
            <span>{t("Rating unavailable")}</span>
          )}
          {place.distance_meters != null && (
            <span>
              {place.distance_meters < 1000
                ? `${place.distance_meters} m away`
                : `${(place.distance_meters / 1000).toFixed(1)} km away`}
            </span>
          )}
          {place.price_level && (
            <span>
              {place.price_level.replace(/^PRICE_LEVEL_/, "").replaceAll("_", " ").toLowerCase()}
            </span>
          )}
        </div>
        {place.opening_hours && (
          <details className="mt-2 text-[12px] text-[#596b5d]">
            <summary className="cursor-pointer font-semibold">{t("Listed hours")}</summary>
            <p className="mt-1 whitespace-pre-line leading-4">{place.opening_hours}</p>
          </details>
        )}
        {place.dining_features.length > 0 && (
          <p className="mt-2 text-[12px] leading-5 text-[#596b5d]">
            {place.dining_features.join(" · ")}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
          {place.national_phone_number && (
            <a
              href={`tel:${place.national_phone_number}`}
              className="text-[12px] font-semibold text-[#355e4d] hover:underline"
            >
              {t("Call")}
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
          {(place.google_maps_uri || place.map_uri) && (
            <a
              href={place.google_maps_uri ?? place.map_uri ?? undefined}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#355e4d] hover:underline"
            >
              {t("Place map")} <ExternalLink size={10} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function placeContextCategory(place: PlaceSearchResponse["nearby"]["rest_stops"][number]) {
  const types = place.types;
  if (types.some((type) => type.startsWith("catering.restaurant") || type === "restaurant")) {
    return "restaurant";
  }
  if (types.some((type) => type.startsWith("catering.cafe") || type === "cafe")) {
    return "cafe";
  }
  if (types.some((type) => type.startsWith("leisure.park"))) return "park";
  return "local attraction";
}

function attractionContextCategory(place: PlaceSearchResponse["nearby"]["attractions"][number]) {
  if (place.types.some((type) => type.startsWith("leisure.park"))) return "park";
  if (place.types.some((type) => type.startsWith("natural."))) return "nature area";
  if (place.types.some((type) => type.startsWith("entertainment.museum"))) return "museum";
  return "tourist attraction";
}

export function TravelAssistant({
  initialDestination = "",
}: {
  initialDestination?: string;
}) {
  const { t } = useTranslation();
  const [destination, setDestination] = useState(initialDestination);
  const [activeDestination, setActiveDestination] = useState("");
  const [radiusKm, setRadiusKm] = useState(50);
  const [placeResults, setPlaceResults] = useState<PlaceSearchResponse | null>(null);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [discoveryCategory, setDiscoveryCategory] = useState<
    "all" | "attractions" | "rest_stops" | "hotels" | "transport" | "road_stops"
  >("all");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const messagesEnd = useRef<HTMLDivElement>(null);
  const initialSearchStarted = useRef(false);

  const searchPlaces = useCallback(async (query: string) => {
    setPlacesLoading(true);
    setPlacesError(null);
    setPlaceResults(null);
    setActiveDestination("");
    const params = new URLSearchParams({
      destination: query,
      radius_km: String(radiusKm),
      include_india_discovery: "false",
    });
    try {
      const results = await requestBackend<PlaceSearchResponse>(
        `/api/places/search?${params.toString()}`,
      );
      setPlaceResults(results);
      setActiveDestination(query);
      return results;
    } catch (error) {
      setPlacesError(
        error instanceof Error ? error.message : "Could not load nearby places.",
      );
      return null;
    } finally {
      setPlacesLoading(false);
    }
  }, [radiusKm]);

  useEffect(() => {
    const initial = initialDestination.trim();
    if (!initial || initialSearchStarted.current) return;
    initialSearchStarted.current = true;
    void searchPlaces(initial);
  }, [initialDestination, searchPlaces]);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  function handleDestinationSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = destination.trim();
    if (query) {
      setMessages([]);
      setChatError(null);
      setDiscoveryCategory("all");
      void searchPlaces(query);
    }
  }

  async function handleMessageSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    const query = destination.trim();
    if (!text || sending || placesLoading || !query) return;

    setMessages((current) => [...current, { role: "traveler", text }]);
    setQuestion("");
    setChatError(null);
    setSending(true);

    try {
      const currentResults =
        placeResults && activeDestination === query
          ? placeResults
          : await searchPlaces(query);
      if (!currentResults) {
        throw new Error("Nearby listings could not be loaded. Check the destination and try again.");
      }

      const nearby = currentResults.nearby;
      const isHotelQuestion = /\b(hotel|stay|accommodation|resort|hostel)\b/i.test(text);
      const isFoodQuestion = /\b(food|eat|restaurant|cafe|coffee|meal|dining)\b/i.test(text);
      const grouped = [
        ...nearby.attractions.map((place) => ({
          category: attractionContextCategory(place),
          place,
        })),
        ...nearby.rest_stops.map((place) => ({
          category: placeContextCategory(place),
          place,
        })),
        ...nearby.hotels.map((place) => ({ category: "hotel", place })),
        ...nearby.transport.map((place) => ({
          category: "transport",
          place,
        })),
      ];
      const ordered = isHotelQuestion
        ? [...grouped.filter((item) => item.category === "hotel"), ...grouped.filter((item) => item.category !== "hotel")]
        : isFoodQuestion
          ? [...grouped.filter((item) => ["restaurant", "cafe"].includes(item.category)), ...grouped]
          : grouped;
      const seenIds = new Set<string>();
      const context = ordered
        .filter(({ place }) => {
          if (seenIds.has(place.place_id)) return false;
          seenIds.add(place.place_id);
          return true;
        })
        .slice(0, 50)
        .map(({ category, place }) => ({
          place_id: place.place_id,
          name: place.name,
          category,
          address: place.address ?? undefined,
          rating: place.rating ?? undefined,
          user_rating_count: place.user_rating_count ?? undefined,
          website_uri: place.website_uri ?? undefined,
          google_maps_uri: place.google_maps_uri ?? undefined,
          map_uri: place.map_uri ?? undefined,
          national_phone_number: place.national_phone_number ?? undefined,
          location: place.location ?? undefined,
          price_level: place.price_level ?? undefined,
          editorial_summary: place.editorial_summary ?? undefined,
          dining_features: place.dining_features ?? [],
          types: place.types.slice(0, 12),
          distance_meters: place.distance_meters ?? undefined,
          opening_hours: place.opening_hours ?? undefined,
        }));
      const result = await requestBackend<ChatApiResponse>("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          destination: query,
          context,
        }),
      });
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: result.reply,
          places: result.recommended_places,
          destination: query,
          center: currentResults.destination.location,
        },
      ]);
    } catch (error) {
      setChatError(
        error instanceof Error ? error.message : "Could not reach the travel assistant.",
      );
    } finally {
      setSending(false);
    }
  }

  const discoveryCategories = [
    {
      id: "all" as const,
      label: t("All nearby"),
      places: placeResults
        ? [
            ...placeResults.nearby.attractions,
            ...placeResults.nearby.rest_stops,
            ...placeResults.nearby.hotels,
            ...placeResults.nearby.transport,
          ]
        : [],
    },
    {
      id: "attractions" as const,
      label: t("Tourist spots"),
      places: placeResults?.nearby.attractions ?? [],
    },
    {
      id: "rest_stops" as const,
      label: t("Restaurants"),
      places: placeResults?.nearby.rest_stops ?? [],
    },
    {
      id: "hotels" as const,
      label: t("Hotels"),
      places: placeResults?.nearby.hotels ?? [],
    },
    {
      id: "transport" as const,
      label: t("Transport"),
      places: placeResults?.nearby.transport ?? [],
    },
    {
      id: "road_stops" as const,
      label: t("Rest stops"),
      places: placeResults
        ? [...placeResults.nearby.rest_stops, ...placeResults.nearby.transport]
        : [],
    },
  ];
  const selectedDiscoveryPlaces =
    discoveryCategories.find((category) => category.id === discoveryCategory)?.places
      ?? [];

  return (
    <main className="ambient-background assistant-page min-h-screen">
      <SiteHeader />
      <div className="mx-auto flex min-h-[calc(100vh-76px)] max-w-[1180px] flex-col px-4 pb-6 pt-5 sm:px-7">
        <FadeIn direction="up">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-[#eaf1e9] text-[#42694f]">
              <Compass size={21} />
            </span>
            <div>
              <p className="text-[11px] font-extrabold tracking-[0.15em] text-[#56745d]">
                {t("YOUR TRAVEL MANAGER")}
              </p>
              <h1 className="text-[28px] font-bold tracking-[-0.04em] text-[#29382e] sm:text-[32px]">
                {t("Travel assistant")}
              </h1>
            </div>
          </div>
          <p className="text-[13px] text-[#657267]">
            {t("Recommendations use current nearby listings.")}
          </p>
        </header>
        </FadeIn>

        <FadeIn className="mb-5" direction="up">
        <form
          onSubmit={handleDestinationSubmit}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#e2e8de] bg-white/92 p-4 shadow-[0_12px_30px_rgba(43,55,43,0.06)] sm:p-5"
        >
          <label className="min-w-[220px] flex-1 text-[12px] font-bold tracking-[0.08em] text-[#596b5d]">
            {t("DESTINATION")}
            <input
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              placeholder={t("Enter a destination")}
              aria-label={t("Destination")}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#dfe5dc] bg-white px-3.5 text-[14px] font-medium tracking-normal text-[#303b32] outline-none transition focus:border-[#77947b] focus:ring-4 focus:ring-[#56745d]/10"
            />
          </label>
          <label className="text-[12px] font-bold tracking-[0.08em] text-[#596b5d]">
            {t("SEARCH RADIUS")}
            <select
              value={radiusKm}
              onChange={(event) => setRadiusKm(Number(event.target.value))}
              aria-label={t("Search radius")}
              className="mt-1.5 h-11 rounded-xl border border-[#dfe5dc] bg-white px-3.5 text-[13px] font-medium tracking-normal text-[#303b32] outline-none focus:border-[#77947b] focus:ring-4 focus:ring-[#56745d]/10"
            >
              {[
                { radius: 10, label: t("City · 10 km") },
                { radius: 25, label: t("Nearby · 25 km") },
                { radius: 50, label: t("District · 50 km") },
                { radius: 100, label: t("Wide region · 100 km") },
              ].map(({ radius, label }) => (
                <option key={radius} value={radius}>{label}</option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={placesLoading || !destination.trim()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#355e4d] px-5 text-[13px] font-bold text-white shadow-[0_8px_18px_rgba(53,94,77,0.16)] transition hover:-translate-y-0.5 hover:bg-[#294b3d] disabled:opacity-50"
          >
            {placesLoading ? <LoaderCircle size={14} className="animate-spin" /> : <MapPin size={14} />}
            {t("Find nearby places")}
          </button>
        </form>
        </FadeIn>

        {placeResults && (
          <FadeIn className="mb-5" direction="up">
          <section className="rounded-[24px] border border-[#e2e8de] bg-white/92 p-4 shadow-[0_14px_38px_rgba(43,55,43,0.07)] sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#56745d]">
                  {t("LIVE NEARBY DISCOVERY")}
                </p>
                <h2 className="mt-1 text-[21px] font-bold text-[#303b32]">
                  {t("Explore")} {placeResults.destination.name}
                </h2>
              </div>
              <div className="flex max-w-full gap-1.5 overflow-x-auto rounded-xl bg-[#f4f6f1] p-1">
                {discoveryCategories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setDiscoveryCategory(category.id)}
                    className={`whitespace-nowrap rounded-lg px-3 py-2 text-[12px] font-bold transition ${
                      discoveryCategory === category.id
                        ? "bg-white text-[#355e4d] shadow-sm"
                          : "text-[#596b5d] hover:text-[#294b3d]"
                    }`}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
              <div>
                {selectedDiscoveryPlaces.length > 0 ? (
                  <div className="grid max-h-[360px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                    {selectedDiscoveryPlaces.slice(0, 12).map((place) => (
                      <article
                        key={place.place_id}
                        className="overflow-hidden rounded-2xl border border-[#e2e8de] bg-white"
                      >
                        <PlaceImage place={place} destination={placeResults.destination.name} />
                        <div className="p-3">
                          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#56745d]">
                            {discoveryCategory === "attractions"
                              ? t("Tourist spot")
                              : discoveryCategory === "rest_stops"
                                ? t("Restaurant")
                                : discoveryCategory === "hotels"
                                  ? t("Hotel")
                                  : discoveryCategory === "transport"
                                    ? t("Rest stop or transport")
                                    : discoveryCategory === "road_stops"
                                      ? t("Rest stop or service")
                                      : t(place.types[0]?.replaceAll("_", " ") ?? "Nearby place")}
                          </p>
                          <h3 className="mt-1 text-[14px] font-bold text-[#303b32]">
                            {place.name}
                          </h3>
                          {place.address && (
                            <p className="mt-1 flex items-start gap-1 text-[12px] leading-5 text-[#657267]">
                              <MapPin size={10} className="mt-0.5 shrink-0" />
                              {place.address}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap gap-2 text-[12px] text-[#596b5d]">
                            {place.rating != null && (
                              <span className="inline-flex items-center gap-1">
                                <Star size={10} fill="currentColor" className="text-[#e5a938]" />
                                {place.rating.toFixed(1)}
                              </span>
                            )}
                            {place.distance_meters != null && (
                              <span>
                                {place.distance_meters < 1000
                                  ? `${place.distance_meters} m away`
                                  : `${(place.distance_meters / 1000).toFixed(1)} km away`}
                              </span>
                            )}
                          </div>
                          {(place.google_maps_uri || place.map_uri) && (
                            <a
                              href={place.google_maps_uri ?? place.map_uri ?? undefined}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-2 inline-flex items-center gap-1 text-[12px] font-bold text-[#355e4d]"
                            >
                              {t("Open map")} <ExternalLink size={9} />
                            </a>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="flex h-[280px] items-center justify-center rounded-2xl border border-dashed border-[#dfe5dc] bg-[#f7f9f5] px-6 text-center text-[13px] text-[#657267]">
                    No {discoveryCategory === "all" ? "nearby listings" : discoveryCategory.replace("_", " ")}
                    {" "}were found within {placeResults.radius_km} km.
                  </div>
                )}
              </div>
              <MapPreview
                placeName={placeResults.destination.name}
                query={placeResults.destination.name}
                center={placeResults.destination.location}
                places={selectedDiscoveryPlaces
                  .filter((place) => place.location)
                  .slice(0, 20)
                  .map((place) => ({
                    name: place.name,
                    category:
                      discoveryCategory === "hotels"
                        ? "Hotel"
                        : discoveryCategory === "rest_stops"
                          ? "Restaurant"
                          : discoveryCategory === "transport"
                            ? "Transport or rest stop"
                            : discoveryCategory === "road_stops"
                              ? "Rest stop or service"
                              : place.types[0]?.replaceAll("_", " ") ?? "Nearby place",
                    kind:
                      place.types.some((type) => type.startsWith("accommodation"))
                        ? "hotel"
                        : place.types.some((type) => type.startsWith("catering"))
                          ? "restaurant"
                          : place.types.some((type) => type.startsWith("leisure.park"))
                            ? "park"
                            : place.types.some((type) =>
                                type.startsWith("public_transport") || type.startsWith("railway")
                              )
                              ? "transport"
                              : "attraction",
                    location: place.location,
                    address: place.address,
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
                  }))}
                heightClassName="h-[360px]"
              />
            </div>
          </section>
          </FadeIn>
        )}

        <FadeIn className="flex min-h-[480px] flex-1 flex-col" direction="up">
        <section className="flex min-h-[480px] flex-1 flex-col overflow-hidden rounded-[24px] border border-[#e2e8de] bg-white/92 shadow-[0_16px_40px_rgba(43,55,43,0.08)]">
          <div className="flex items-center justify-between border-b border-[#e9eee7] px-4 py-4 sm:px-6">
            <div className="flex items-center gap-2">
              <Bot size={16} className="text-[#56745d]" />
              <span className="text-[14px] font-bold text-[#303b32]">{t("Travel agency manager")}</span>
            </div>
            <span className="text-[12px] font-semibold text-[#657267]">{t("Local Qwen assistant")}</span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5" aria-live="polite">
            {messages.length === 0 && (
              <div className="mx-auto mt-12 max-w-[440px] text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#eef4ed] text-[#56745d]">
                  <Bot size={22} />
                </span>
                <h2 className="mt-4 text-[20px] font-bold text-[#303b32]">
                  {t("Plan around real places")}
                </h2>
                <p className="mt-2 text-[14px] leading-6 text-[#657267]">
                  {t("Set a destination to load nearby listings, then ask for tourist spots or local finds. I will not make up places; maps and matching licensed photos appear with recommendations when available.")}
                </p>
              </div>
            )}
            {messages.map((message, index) => (
              <FadeIn key={`${message.role}-${index}`} direction="up">
              <article
                className={`flex gap-2.5 ${message.role === "traveler" ? "justify-end" : ""}`}
              >
                {message.role === "assistant" && (
                  <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#edf3ec] text-[#56745d]">
                    <Bot size={15} />
                  </span>
                )}
                <div className={`max-w-[94%] sm:max-w-[85%] ${message.role === "traveler" ? "rounded-2xl rounded-br-md bg-[#355e4d] px-4 py-3 text-white" : "min-w-0 flex-1"}`}>
                  {message.role === "assistant" ? (
                    <>
                      <p className="whitespace-pre-line rounded-2xl rounded-bl-md bg-[#f4f6f1] px-4 py-3 text-[14px] leading-6 text-[#3d493f]">
                        {message.text}
                      </p>
                      {(message.places?.length ?? 0) > 0 && message.destination && (
                        <div className="mt-3 space-y-3">
                          <div className="grid gap-3 md:grid-cols-2">
                            {message.places?.map((place, placeIndex) => (
                              <RecommendationCard
                                key={place.place_id ?? `${place.name}-${placeIndex}`}
                                place={place}
                                destination={message.destination ?? ""}
                              />
                            ))}
                          </div>
                          {message.center && (
                            <MapPreview
                              placeName={message.destination}
                              query={message.destination}
                              center={message.center}
                              places={message.places?.map((place) => ({
                                name: place.name,
                                category: place.category ?? "Local place",
                                kind: place.types.some((type) => type.startsWith("accommodation."))
                                  ? "hotel" as const
                                  : place.types.some((type) => type.startsWith("catering."))
                                    ? "restaurant" as const
                                    : place.types.some((type) => type.startsWith("leisure.park"))
                                      ? "park" as const
                                      : "attraction" as const,
                                location: place.location,
                                address: place.address,
                                description: place.editorial_summary,
                                rating: place.rating,
                                userRatingCount: place.user_rating_count,
                                priceLevel: place.price_level,
                                openingHours: place.opening_hours,
                                diningFeatures: place.dining_features,
                                phone: place.national_phone_number,
                                website: place.website_uri,
                                googleMapsUri: place.google_maps_uri,
                                mapUri: place.map_uri,
                                distanceMeters: place.distance_meters,
                              }))}
                              heightClassName="h-[240px]"
                            />
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-[13px] leading-6">{message.text}</p>
                  )}
                </div>
                {message.role === "traveler" && (
                  <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#e9ece8] text-[#69756a]">
                    <UserRound size={14} />
                  </span>
                )}
              </article>
              </FadeIn>
            ))}
            {sending && (
              <p className="flex items-center gap-2 pl-9 text-[12px] text-[#657267]">
                <LoaderCircle size={13} className="animate-spin" />
                {t("Checking nearby listings…")}
              </p>
            )}
            <div ref={messagesEnd} />
          </div>

          {(placesError || chatError) && (
            <p role="alert" className="border-t border-[#f1dfd7] bg-[#fff9f6] px-4 py-2.5 text-[12px] leading-5 text-[#96564b]">
              {t(placesError || chatError || "")}
            </p>
          )}
          <form onSubmit={handleMessageSubmit} className="flex gap-2 border-t border-[#e9eee7] p-3 sm:p-4">
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={
                placesLoading
                  ? t("Loading nearby places…")
                  : destination.trim()
                    ? t("Ask about places nearby…")
                    : t("Enter a destination to start chatting")
              }
              aria-label={t("Ask the travel assistant")}
              disabled={!destination.trim() || placesLoading || sending}
              className="h-12 min-w-0 flex-1 rounded-xl border border-[#dfe5dc] px-3.5 text-[14px] outline-none transition focus:border-[#77947b] focus:ring-4 focus:ring-[#56745d]/10 disabled:bg-[#f6f7f4]"
            />
            <button
              type="submit"
              disabled={!destination.trim() || placesLoading || sending || !question.trim()}
              aria-label={t("Send message")}
              className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#355e4d] text-white shadow-[0_8px_18px_rgba(53,94,77,0.16)] transition hover:-translate-y-0.5 hover:bg-[#294b3d] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send size={15} />
            </button>
          </form>
        </section>
        </FadeIn>
      </div>
    </main>
  );
}
