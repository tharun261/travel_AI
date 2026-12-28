"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import { ExternalLink, Map as MapIcon, MapPin, ScanLine } from "lucide-react";

type Coordinates = { latitude: number; longitude: number };
type LatLng = { lat: number; lng: number };
type GeocoderLocation = { lat: () => number; lng: () => number };
type GoogleMapsApi = {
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
    google?: { maps: GoogleMapsApi };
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
  const [googleMapsReady, setGoogleMapsReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [streetError, setStreetError] = useState<string | null>(null);
  const mapElement = useRef<HTMLDivElement>(null);
  const streetElement = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<LeafletMap | null>(null);
  const leafletMarker = useRef<LeafletMarker | null>(null);
  const geoapifyKey = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY;
  const googleMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const coordinatesLink = center
    ? `https://www.openstreetmap.org/?mlat=${center.latitude}&mlon=${center.longitude}#map=16/${center.latitude}/${center.longitude}`
    : `https://www.openstreetmap.org/search?query=${encodeURIComponent(query)}`;

  useEffect(() => {
    if (view !== "map" || !geoapifyKey || !center || !mapElement.current) return;
    let cancelled = false;

    void import("leaflet")
      .then((L) => {
        if (cancelled || !mapElement.current) return;
        const point: [number, number] = [center.latitude, center.longitude];

        if (!leafletMap.current) {
          leafletMap.current = L.map(mapElement.current, {
            scrollWheelZoom: false,
          }).setView(point, 14);
          L.tileLayer(
            `https://maps.geoapify.com/v1/tile/osm-carto/{z}/{x}/{y}.png?apiKey=${encodeURIComponent(geoapifyKey)}`,
            {
              maxZoom: 20,
              attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://www.geoapify.com/">Geoapify</a>',
            },
          ).addTo(leafletMap.current);
          leafletMarker.current = L.marker(point, {
            title: placeName,
            alt: placeName,
          }).addTo(leafletMap.current);
        } else {
          leafletMap.current.setView(point, 14);
          leafletMarker.current?.setLatLng(point);
          window.setTimeout(() => leafletMap.current?.invalidateSize(), 0);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMapError("Could not initialize the map. Check the Geoapify map key.");
        }
      });

    return () => {
      cancelled = true;
      leafletMap.current?.remove();
      leafletMap.current = null;
      leafletMarker.current = null;
    };
  }, [center, geoapifyKey, placeName, view]);

  useEffect(
    () => () => {
      leafletMap.current?.remove();
      leafletMap.current = null;
      leafletMarker.current = null;
    },
    [],
  );

  useEffect(() => {
    if (view !== "street" || !googleMapsReady || !window.google?.maps) return;
    const element = streetElement.current;
    if (!element) return;

    let cancelled = false;
    const showStreetView = (position: LatLng) => {
      if (cancelled) return;
      new window.google!.maps.StreetViewPanorama(element, {
        position,
        pov: { heading: 30, pitch: 0 },
        addressControl: true,
        fullscreenControl: true,
      });
    };

    if (center) {
      showStreetView({ lat: center.latitude, lng: center.longitude });
    } else {
      new window.google.maps.Geocoder().geocode(
        { address: query },
        (results, status) => {
          if (cancelled) return;
          const result = results[0];
          if (status === "OK" && result) {
            showStreetView({
              lat: result.geometry.location.lat(),
              lng: result.geometry.location.lng(),
            });
          } else {
            setStreetError(
              "Could not locate this place for Street View. Open the map to check its location.",
            );
          }
        },
      );
    }

    return () => {
      cancelled = true;
    };
  }, [center, googleMapsReady, query, view]);

  return (
    <section className="overflow-hidden rounded-[22px] border border-[#e9eaf2] bg-white shadow-[0_14px_40px_rgba(40,42,78,0.07)]">
      {view === "street" && googleMapsKey && (
        <Script
          src={`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(googleMapsKey)}&v=weekly`}
          strategy="afterInteractive"
          onReady={() => setGoogleMapsReady(Boolean(window.google?.maps))}
          onError={() =>
            setStreetError(
              "Google Street View could not load. Check the browser key and Maps JavaScript API settings.",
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
              <MapIcon size={13} /> Map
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
            href={coordinatesLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e9e9f1] px-3 text-[11px] font-semibold text-[#62647a] transition hover:border-[#d7d3ff] hover:text-[#5c51db]"
          >
            Open map <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {view === "map" && geoapifyKey && center ? (
        <div className={`relative ${heightClassName} bg-[#f2f3f7]`}>
          <div
            ref={mapElement}
            className="absolute inset-0"
            aria-label={`Geoapify map of ${placeName}`}
          />
          {mapError && (
            <p role="alert" className="absolute inset-x-4 bottom-4 mx-auto w-fit rounded-xl bg-white/95 px-4 py-2.5 text-center text-[10px] text-[#8b5050] shadow-md">
              {mapError}
            </p>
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
          <div className="absolute bottom-4 left-4 rounded-full border border-white/70 bg-white/90 px-3 py-2 text-[10px] font-semibold text-[#65677d] shadow-sm backdrop-blur">
            {!geoapifyKey
              ? "Add a Geoapify map key for the interactive map"
              : "Place coordinates load when Geoapify search is available"}
          </div>
        </div>
      ) : googleMapsKey ? (
        <div className={`relative ${heightClassName} bg-[#f2f3f7]`}>
          <div
            ref={streetElement}
            className="absolute inset-0"
            aria-label={`Google Street View near ${placeName}`}
          />
          {!googleMapsReady && !streetError && (
            <p className="absolute inset-x-4 bottom-4 mx-auto w-fit rounded-xl bg-white/95 px-4 py-2.5 text-center text-[10px] text-[#686a7f] shadow-md">
              Loading Google Street View…
            </p>
          )}
          {streetError && (
            <p role="alert" className="absolute inset-x-4 bottom-4 mx-auto w-fit max-w-[calc(100%-2rem)] rounded-xl bg-white/95 px-4 py-2.5 text-center text-[10px] leading-5 text-[#8b5050] shadow-md">
              {streetError}
            </p>
          )}
        </div>
      ) : (
        <div
          className={`relative flex ${heightClassName} items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_25%,#dce8e8_0%,#cdd8d7_42%,#a9b7b7_100%)] p-6 text-center`}
        >
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#293a42]/50 to-transparent" />
          <div className="relative max-w-[340px] rounded-2xl border border-white/60 bg-white/85 p-5 shadow-xl backdrop-blur-md">
            <ScanLine size={22} className="mx-auto text-[#6b60df]" />
            <p className="mt-3 text-[13px] font-bold text-[#2e3049]">
              Google Street View key needed
            </p>
            <p className="mt-1.5 text-[11px] leading-5 text-[#75788e]">
              Geoapify supplies the map. Add a restricted Google Maps JavaScript
              key to show Street View.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
