"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { MapPreview } from "@/components/map-preview";
import { useTranslation } from "@/lib/translations";
import {
  requestBackend,
  type MoodPlaceSearchResponse,
  type PlaceSummary,
} from "@/lib/backend-api";

type MoodPlacesProps = {
  destination: string;
  moods: string[];
};

type RecommendationState = {
  key: string;
  results?: MoodPlaceSearchResponse;
  error?: string;
  loading: boolean;
};

const EMPTY_PLACES: PlaceSummary[] = [];

function formatCategories(categories: string[]) {
  return categories
    .slice(0, 2)
    .map((category) =>
      category
        .split(".")
        .pop()
        ?.replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    )
    .filter(Boolean)
    .join(" · ");
}

function formatDistance(distance: number | null, t: (text: string) => string) {
  if (distance == null) return t("Distance unavailable");
  if (distance < 1000) return `${distance} ${t("m away")}`;
  return `${(distance / 1000).toFixed(1)} ${t("km away")}`;
}

export function MoodPlaces({ destination, moods }: MoodPlacesProps) {
  const { t } = useTranslation();
  const [radiusKm, setRadiusKm] = useState(25);
  const [requestState, setRequestState] =
    useState<RecommendationState | null>(null);
  const destinationQuery = destination.trim();
  const requestKey = JSON.stringify([destinationQuery, radiusKm, moods]);
  const currentRequest =
    requestState?.key === requestKey ? requestState : null;
  const results = currentRequest?.results ?? null;
  const error = currentRequest?.error ?? null;
  const loading =
    destinationQuery.length >= 2 &&
    (currentRequest === null || currentRequest.loading);
  const places = results?.mood_places ?? EMPTY_PLACES;
  const mapPlaces = useMemo(
    () =>
      places.map((place) => ({
        name: place.name,
        category: formatCategories(place.types),
        location: place.location,
      })),
    [places],
  );

  useEffect(() => {
    if (destinationQuery.length < 2) return;

    const controller = new AbortController();
    const debounce = window.setTimeout(() => {
      const params = new URLSearchParams({
        destination: destinationQuery,
        radius_km: String(radiusKm),
      });
      moods.forEach((mood) => params.append("mood", mood));
      setRequestState({ key: requestKey, loading: true });
      void requestBackend<MoodPlaceSearchResponse>(
        `/api/places/recommendations?${params.toString()}`,
        { signal: controller.signal },
      )
        .then((response) => {
          if (!controller.signal.aborted) {
            setRequestState({ key: requestKey, results: response, loading: false });
          }
        })
        .catch((requestError) => {
          if (!controller.signal.aborted) {
            setRequestState({
              key: requestKey,
              error:
                requestError instanceof Error
                  ? requestError.message
                  : "Could not load places for this destination.",
              loading: false,
            });
          }
        });
    }, 350);

    return () => {
      window.clearTimeout(debounce);
      controller.abort();
    };
  }, [destinationQuery, moods, radiusKm, requestKey]);

  return (
    <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
      <section className="rounded-[22px] border border-[#e9eaf2] bg-white/90 p-4 shadow-[0_12px_35px_rgba(40,42,78,0.05)] sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-[#303149]">
              {destinationQuery || t("Choose a destination")}
            </p>
            <p className="mt-1 text-[10px] text-[#85889b]">
              {moods.length ? moods.map(t).join(" · ") : t("Choose a mood above")}
            </p>
          </div>
          <label className="flex items-center gap-2 text-[10px] font-medium text-[#777a90]">
            {t("Radius")}
            <select
              aria-label={t("Recommendation search radius")}
              value={radiusKm}
              onChange={(event) => setRadiusKm(Number(event.target.value))}
              className="h-8 rounded-lg border border-[#e7e7ef] bg-white px-2 text-[10px] font-semibold text-[#5f6178] outline-none focus:border-[#bdb7ff]"
            >
              {[10, 25, 50, 100].map((radius) => (
                <option key={radius} value={radius}>
                  {radius} km
                </option>
              ))}
            </select>
          </label>
        </div>

        {loading && (
          <p className="mb-3 animate-pulse text-[10px] font-semibold text-[#6b60df]" role="status">
            {t("Finding live places for your moods…")}
          </p>
        )}
        {error && (
          <p className="mb-3 rounded-xl border border-[#f1e6c8] bg-[#fffbf1] px-3 py-2.5 text-[10px] leading-5 text-[#8d7444]" role="alert">
            {t(error)}
          </p>
        )}
        {!destinationQuery && (
          <p className="rounded-xl bg-[#f7f7fb] p-4 text-[11px] leading-5 text-[#777a90]">
            {t("Enter your destination above to see places that fit your mood.")}
          </p>
        )}
        {destinationQuery && !moods.length && !loading && (
          <p className="rounded-xl bg-[#f7f7fb] p-4 text-[11px] leading-5 text-[#777a90]">
            {t("Select at least one mood to find matching places.")}
          </p>
        )}
        {destinationQuery &&
          moods.length > 0 &&
          !loading &&
          !error &&
          places.length === 0 && (
            <p className="rounded-xl bg-[#f7f7fb] p-4 text-[11px] leading-5 text-[#777a90]">
              {t("No matching listings were found within")} {radiusKm} km. {t("Try a wider search radius or another mood. Place coverage varies by area.")}
            </p>
          )}
        <div className="max-h-[390px] space-y-2.5 overflow-y-auto pr-1">
          {places.map((place) => (
            <article
              key={place.place_id}
              className="rounded-xl border border-[#ededf4] bg-white p-3.5 transition hover:border-[#d8d4ff] hover:shadow-[0_8px_20px_rgba(66,61,145,0.06)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#7770dc]">
                    {t(formatCategories(place.types) || "Nearby place")}
                  </p>
                  <h3 className="mt-1 text-[12px] font-bold text-[#303149]">
                    {place.name}
                  </h3>
                </div>
                <span className="shrink-0 text-[9px] font-medium text-[#85889b]">
                  {formatDistance(place.distance_meters, t)}
                </span>
              </div>
              <p className="mt-1.5 text-[10px] leading-5 text-[#85889b]">
                {place.address || t("Address unavailable")}
              </p>
              {place.map_uri && (
                <a
                  href={place.map_uri}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-[#655bdb] hover:underline"
                >
                  {t("Open place map")} <ArrowUpRight size={12} />
                </a>
              )}
            </article>
          ))}
        </div>
        {destinationQuery && (
          <p className="mt-3 text-[9px] leading-4 text-[#999bad]">
            {t("Live Geoapify/OpenStreetMap listings; coverage and place details vary. Ratings and opening times are shown only when the source provides them.")}
          </p>
        )}
      </section>

      <div className="min-h-[320px]">
        {destinationQuery && (results || error) ? (
          <MapPreview
            placeName={destinationQuery}
            query={destinationQuery}
            center={results?.destination.location}
            places={mapPlaces}
            heightClassName="h-full min-h-[320px]"
          />
        ) : (
          <div className="flex h-full min-h-[320px] items-center justify-center rounded-[22px] border border-dashed border-[#dfe2e9] bg-[#f7f7f4] p-6 text-center">
            <div className="max-w-[280px]">
              <MapPin size={22} className="mx-auto text-[#718a68]" />
              <p className="mt-3 text-[12px] font-semibold text-[#303b32]">
                {t("Your destination map")}
              </p>
              <p className="mt-1.5 text-[10px] leading-5 text-[#85889b]">
                {t("Choose where you’re going to see a live map and matching places.")}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
