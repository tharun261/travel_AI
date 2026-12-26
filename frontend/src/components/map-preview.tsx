"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { ExternalLink, Map, MapPin, ScanLine } from "lucide-react";

type Coordinates = { latitude: number; longitude: number };
type LatLng = { lat: number; lng: number };
type GeocoderLocation = { lat: () => number; lng: () => number };

type MapsApi = {
  Map: new (
    element: HTMLElement,
    options: {
      center: LatLng;
      zoom: number;
      mapTypeControl: boolean;
      streetViewControl: boolean;
      fullscreenControl: boolean;
    },
  ) => { setCenter: (position: LatLng) => void };
  Marker: new (options: { map: unknown; position: LatLng; title: string }) => unknown;
  Geocoder: new () => {
    geocode: (
      request: { address: string },
      callback: (
        results: Array<{ geometry: { location: GeocoderLocation } }>,
        status: string,
      ) => void,
    ) => void;
  };
  StreetViewPanorama: new (
    element: HTMLElement,
    options: {
      position: LatLng;
      pov: { heading: number; pitch: number };
      addressControl: boolean;
      fullscreenControl: boolean;
    },
  ) => unknown;
};

declare global {
  interface Window {
    google?: { maps: MapsApi };
  }
}

type MapPreviewProps = {
  placeName: string;
  query: string;
  center?: Coordinates;
  heightClassName?: string;
};

export function MapPreview({
  placeName,
  query,
  center,
  heightClassName = "h-[300px]",
}: MapPreviewProps) {
  const [view, setView] = useState<"map" | "street">("map");
  const [mapsReady, setMapsReady] = useState(false);
  const [mapsLoadError, setMapsLoadError] = useState<string | null>(null);
  const [geocodeError, setGeocodeError] = useState<{
    query: string;
    message: string;
  } | null>(null);
  const [locatedQuery, setLocatedQuery] = useState<string | null>(null);
  const mapElement = useRef<HTMLDivElement>(null);
  const streetElement = useRef<HTMLDivElement>(null);
  const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  useEffect(() => {
    const api = window.google?.maps;
    const element = view === "map" ? mapElement.current : streetElement.current;
    if (!mapsReady || !api || !element) return;

    let cancelled = false;
    const showView = (position: LatLng) => {
      if (cancelled) return;
      if (view === "map") {
        const map = new api.Map(element, {
          center: position,
          zoom: 14,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });
        new api.Marker({ map, position, title: placeName });
      } else {
        new api.StreetViewPanorama(element, {
          position,
          pov: { heading: 30, pitch: 0 },
          addressControl: true,
          fullscreenControl: true,
        });
      }
    };

    if (center) {
      showView({ lat: center.latitude, lng: center.longitude });
    } else {
      new api.Geocoder().geocode({ address: query }, (results, status) => {
        if (cancelled) return;
        const result = results[0];
        if (status === "OK" && result) {
          setLocatedQuery(query);
          showView({
            lat: result.geometry.location.lat(),
            lng: result.geometry.location.lng(),
          });
        } else {
          setGeocodeError({
            query,
            message: "Could not locate this place. Open it in Google Maps instead.",
          });
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [center, mapsReady, placeName, query, view]);
  const displayedMapMessage =
    mapsLoadError ??
    (geocodeError?.query === query
      ? geocodeError.message
      : !mapsReady
        ? "Loading Google Maps…"
        : center || locatedQuery === query
          ? ""
          : "Finding this place on Google Maps…");

  return (
    <section className="overflow-hidden rounded-[22px] border border-[#e9eaf2] bg-white shadow-[0_14px_40px_rgba(40,42,78,0.07)]">
      {mapsKey && (
        <Script
          src={`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(mapsKey)}&v=weekly`}
          strategy="afterInteractive"
          onReady={() => setMapsReady(Boolean(window.google?.maps))}
          onError={() =>
            setMapsLoadError(
              "Google Maps could not load. Check your browser API key and Maps JavaScript API settings.",
            )
          }
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0f0f5] px-4 py-3 sm:px-5">
        <div>
          <p className="text-[13px] font-bold text-[#292b45]">Explore the area</p>
          <p className="mt-0.5 text-[11px] text-[#83869b]">{placeName}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-[#f5f5fa] p-1" aria-label="Map view">
            <button
              type="button"
              onClick={() => setView("map")}
              aria-pressed={view === "map"}
              className={`flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold transition ${
                view === "map"
                  ? "bg-white text-[#5c51db] shadow-sm"
                  : "text-[#777a90] hover:text-[#46485f]"
              }`}
            >
              <Map size={13} /> Map
            </button>
            <button
              type="button"
              onClick={() => setView("street")}
              aria-pressed={view === "street"}
              className={`flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold transition ${
                view === "street"
                  ? "bg-white text-[#5c51db] shadow-sm"
                  : "text-[#777a90] hover:text-[#46485f]"
              }`}
            >
              <ScanLine size={13} /> Street View
            </button>
          </div>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e9e9f1] px-3 text-[11px] font-semibold text-[#62647a] transition hover:border-[#d7d3ff] hover:text-[#5c51db]"
          >
            Open Maps <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {mapsKey ? (
        <div className={`relative ${heightClassName} bg-[#f2f3f7]`}>
          <div
            ref={mapElement}
            className={`absolute inset-0 ${view === "map" ? "" : "hidden"}`}
            aria-label={`Google map of ${placeName}`}
          />
          <div
            ref={streetElement}
            className={`absolute inset-0 ${view === "street" ? "" : "hidden"}`}
            aria-label={`Google Street View near ${placeName}`}
          />
          {displayedMapMessage && (
            <div className="absolute inset-x-4 bottom-4 mx-auto w-fit max-w-[calc(100%-2rem)] rounded-xl border border-white/70 bg-white/90 px-4 py-2.5 text-center text-[10px] leading-5 text-[#686a7f] shadow-md backdrop-blur">
              {displayedMapMessage}
            </div>
          )}
        </div>
      ) : view === "map" ? (
        <div className={`map-preview relative overflow-hidden ${heightClassName}`}>
          <div className="map-preview-road map-preview-road-one" />
          <div className="map-preview-road map-preview-road-two" />
          <div className="map-preview-road map-preview-road-three" />
          <div className="absolute left-[18%] top-[24%] flex items-center gap-2 rounded-xl border border-white/90 bg-white/95 px-3 py-2 shadow-lg">
            <span className="flex size-7 items-center justify-center rounded-lg bg-[#eeebff] text-[#6a5ee1]">
              <MapPin size={14} />
            </span>
            <span className="text-[11px] font-bold text-[#35364d]">{placeName}</span>
          </div>
          <div className="absolute left-[58%] top-[58%] flex size-9 items-center justify-center rounded-full border-4 border-white bg-[#7167e8] text-white shadow-lg">
            <MapPin size={14} fill="currentColor" />
          </div>
          <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/70 bg-white/90 px-3 py-2 text-[10px] font-semibold text-[#65677d] shadow-sm backdrop-blur">
            <ScanLine size={13} className="text-[#7065e8]" />
            Add a Maps JavaScript API key for the interactive map
          </div>
        </div>
      ) : (
        <div
          className={`relative flex ${heightClassName} items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_25%,#dce8e8_0%,#cdd8d7_42%,#a9b7b7_100%)] p-6 text-center`}
        >
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#293a42]/50 to-transparent" />
          <div className="relative max-w-[310px] rounded-2xl border border-white/60 bg-white/85 p-5 shadow-xl backdrop-blur-md">
            <ScanLine size={22} className="mx-auto text-[#6b60df]" />
            <p className="mt-3 text-[13px] font-bold text-[#2e3049]">
              Street View preview
            </p>
            <p className="mt-1.5 text-[11px] leading-5 text-[#75788e]">
              Add your Maps JavaScript API browser key to load live Street View.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
