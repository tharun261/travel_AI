"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import { ExternalLink, Map as MapIcon, MapPin } from "lucide-react";

type Coordinates = { latitude: number; longitude: number };
type MapPlace = {
  name: string;
  category?: string;
  kind?: "hotel" | "restaurant";
  location: Coordinates | null;
};
const EMPTY_MAP_PLACES: MapPlace[] = [];

type MapPreviewProps = {
  placeName: string;
  query: string;
  center?: Coordinates;
  places?: MapPlace[];
  route?: Coordinates[][];
  routeStartName?: string;
  heightClassName?: string;
};

export function MapPreview({
  placeName,
  query,
  center,
  places = EMPTY_MAP_PLACES,
  route,
  routeStartName,
  heightClassName = "h-[300px]",
}: MapPreviewProps) {
  const [mapError, setMapError] = useState<{
    query: string;
    message: string;
  } | null>(null);
  const [geocodedLocation, setGeocodedLocation] = useState<{
    query: string;
    center: Coordinates;
  } | null>(null);
  const mapElement = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<LeafletMap | null>(null);
  const leafletMarker = useRef<LeafletMarker | null>(null);
  const geoapifyKey = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY;
  const resolvedCenter =
    center ??
    (geocodedLocation?.query === query ? geocodedLocation.center : undefined);
  const hasRoute = Boolean(route?.some((line) => line.length > 1));
  const currentMapError =
    mapError?.query === query ? mapError.message : null;
  const isLocating =
    Boolean(geoapifyKey) &&
    !center &&
    !currentMapError &&
    geocodedLocation?.query !== query;
  const coordinatesLink = resolvedCenter
    ? `https://www.openstreetmap.org/?mlat=${resolvedCenter.latitude}&mlon=${resolvedCenter.longitude}#map=16/${resolvedCenter.latitude}/${resolvedCenter.longitude}`
    : `https://www.openstreetmap.org/search?query=${encodeURIComponent(query)}`;

  useEffect(() => {
    const key = geoapifyKey;
    if (center || !key) return;

    const controller = new AbortController();
    async function locateMap(apiKey: string) {
      try {
        const params = new URLSearchParams({
          text: query,
          format: "json",
          apiKey,
        });
        const response = await fetch(
          `https://api.geoapify.com/v1/geocode/search?${params.toString()}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error(`Geoapify geocoding failed with HTTP ${response.status}.`);
        }
        const payload: unknown = await response.json();
        if (
          typeof payload !== "object" ||
          payload === null ||
          !("results" in payload) ||
          !Array.isArray(payload.results)
        ) {
          throw new Error("Geoapify returned an invalid geocoding response.");
        }
        const firstResult = payload.results[0];
        if (
          typeof firstResult !== "object" ||
          firstResult === null ||
          !("lat" in firstResult) ||
          !("lon" in firstResult) ||
          typeof firstResult.lat !== "number" ||
          typeof firstResult.lon !== "number"
        ) {
          throw new Error(`Could not find map coordinates for ${placeName}.`);
        }
        if (!controller.signal.aborted) {
          setGeocodedLocation({
            query,
            center: {
              latitude: firstResult.lat,
              longitude: firstResult.lon,
            },
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setMapError({
            query,
            message:
              error instanceof Error
                ? error.message
                : "Could not locate this place for the map.",
          });
        }
      }
    }

    void locateMap(key);
    return () => controller.abort();
  }, [center, geoapifyKey, placeName, query]);

  useEffect(() => {
    if (
      !geoapifyKey ||
      !resolvedCenter ||
      !mapElement.current
    ) {
      return;
    }
    const routeLines = route?.filter((line) => line.length > 1) ?? [];
    const hasRoute = routeLines.length > 0;
    let cancelled = false;

    void import("leaflet")
      .then((L) => {
        if (cancelled || !mapElement.current) return;
        const point: [number, number] = [
          resolvedCenter.latitude,
          resolvedCenter.longitude,
        ];

        if (!leafletMap.current) {
          leafletMap.current = L.map(mapElement.current, {
            scrollWheelZoom: false,
          }).setView(point, 14);
          const tiles = L.tileLayer(
            `https://maps.geoapify.com/v1/tile/osm-carto/{z}/{x}/{y}.png?apiKey=${encodeURIComponent(geoapifyKey)}`,
            {
              maxZoom: 20,
              attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://www.geoapify.com/">Geoapify</a>',
            },
          );
          tiles.on("tileerror", () => {
            if (!cancelled) {
              setMapError({
                query,
                message:
                  "Map tiles could not load. Check the Geoapify map API key and network connection.",
              });
            }
          });
          tiles.addTo(leafletMap.current);
          leafletMarker.current = L.marker(point, {
            title: placeName,
            alt: placeName,
            icon: hasRoute
              ? L.divIcon({
                  className: "travelmate-route-marker end",
                  html: "<span>B</span>",
                  iconSize: [28, 28],
                  iconAnchor: [14, 14],
                })
              : L.divIcon({
                  className: "travelmate-map-marker",
                  html: "<span></span>",
                  iconSize: [26, 26],
                  iconAnchor: [13, 13],
                }),
          }).addTo(leafletMap.current);
          if (hasRoute) {
            const destinationPopup = document.createElement("div");
            destinationPopup.textContent = `Destination: ${placeName}`;
            leafletMarker.current.bindPopup(destinationPopup);
          }
        } else {
          leafletMarker.current?.setLatLng(point);
          window.setTimeout(() => leafletMap.current?.invalidateSize(), 0);
        }

        const bounds = L.latLngBounds([
          point,
          ...places
            .filter(
              (place): place is MapPlace & { location: Coordinates } =>
                place.location !== null,
            )
            .map(
              (place): [number, number] => [
                place.location.latitude,
                place.location.longitude,
              ],
            ),
          ...routeLines.flatMap((line) =>
            line.map(
              (routePoint): [number, number] => [
                routePoint.latitude,
                routePoint.longitude,
              ],
            ),
          ),
        ]);
        if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
          leafletMap.current.setView(point, 14);
        } else {
          leafletMap.current.fitBounds(bounds, {
            padding: [30, 30],
            maxZoom: 14,
          });
        }

        if (hasRoute) {
          L.polyline(
            routeLines.map((line) =>
              line.map(
                (routePoint): [number, number] => [
                  routePoint.latitude,
                  routePoint.longitude,
                ],
              ),
            ),
            {
              color: "#2b7190",
              weight: 5,
              opacity: 0.85,
              lineCap: "round",
              lineJoin: "round",
            },
          ).addTo(leafletMap.current);
          const firstRoutePoint = routeLines[0][0];
          const startMarker = L.marker(
            [firstRoutePoint.latitude, firstRoutePoint.longitude],
            {
              title: routeStartName || "Trip origin",
              alt: routeStartName || "Trip origin",
              icon: L.divIcon({
                className: "travelmate-route-marker start",
                html: "<span>A</span>",
                iconSize: [28, 28],
                iconAnchor: [14, 14],
              }),
            },
          ).addTo(leafletMap.current);
          const startPopup = document.createElement("div");
          startPopup.textContent = `Start: ${routeStartName || "Trip origin"}`;
          startMarker.bindPopup(startPopup);
        }

        const markers = L.layerGroup().addTo(leafletMap.current);
        places.forEach((place) => {
          if (!place.location) return;
          const point: [number, number] = [
            place.location.latitude,
            place.location.longitude,
          ];
          const marker = place.kind
            ? L.marker(point, {
                title: place.name,
                alt: place.name,
                icon: L.divIcon({
                  className: `travelmate-place-marker ${place.kind}`,
                  html: `<span>${place.kind === "hotel" ? "H" : "R"}</span>`,
                  iconSize: [28, 28],
                  iconAnchor: [14, 14],
                }),
              }).addTo(markers)
            : L.circleMarker(point, {
                color: "#ffffff",
                fillColor: "#6b60df",
                fillOpacity: 1,
                radius: 7,
                weight: 2,
              }).addTo(markers);
          const popup = document.createElement("div");
          const name = document.createElement("strong");
          name.textContent = place.name;
          popup.appendChild(name);
          if (place.category) {
            const category = document.createElement("div");
            category.textContent = place.category;
            popup.appendChild(category);
          }
          marker.bindPopup(popup);
        });
      })
      .catch(() => {
        if (!cancelled) {
          setMapError({
            query,
            message:
              "Could not initialize the map. Check the Geoapify map key.",
          });
        }
      });

    return () => {
      cancelled = true;
      leafletMap.current?.remove();
      leafletMap.current = null;
      leafletMarker.current = null;
    };
  }, [
    geoapifyKey,
    hasRoute,
    placeName,
    places,
    query,
    resolvedCenter,
    route,
    routeStartName,
  ]);

  useEffect(
    () => () => {
      leafletMap.current?.remove();
      leafletMap.current = null;
      leafletMarker.current = null;
    },
    [],
  );

  return (
    <section className="overflow-hidden rounded-[22px] border border-[#e9eaf2] bg-white shadow-[0_14px_40px_rgba(40,42,78,0.07)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0f0f5] px-4 py-3 sm:px-5">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#292b45]">
            <MapIcon size={14} /> Explore the area
          </p>
          <p className="mt-0.5 text-[11px] text-[#83869b]">{placeName}</p>
        </div>
        <div className="flex items-center gap-2">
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

      {geoapifyKey && resolvedCenter ? (
        <div className={`relative ${heightClassName} bg-[#f2f3f7]`}>
          <div
            ref={mapElement}
            className="absolute inset-0"
            aria-label={`Geoapify map of ${placeName}`}
          />
          {(places.some((place) => place.kind) || hasRoute) && (
            <div className="absolute left-3 top-3 z-[1000] flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-white/95 px-3 py-2 text-[10px] font-semibold text-[#4c554d] shadow">
              {hasRoute && (
                <span className="inline-flex items-center gap-1">
                  <i className="w-4 border-t-2 border-[#2b7190]" />
                  Driving route: A to B
                </span>
              )}
              {places.some((place) => place.kind) && (
                <>
                  <span><b className="mr-1 text-[#d7763b]">H</b> Hotels</span>
                  <span><b className="mr-1 text-[#6b60df]">R</b> Restaurants</span>
                </>
              )}
            </div>
          )}
          {currentMapError && (
            <p role="alert" className="absolute inset-x-4 bottom-4 mx-auto w-fit rounded-xl bg-white/95 px-4 py-2.5 text-center text-[10px] text-[#8b5050] shadow-md">
              {currentMapError}
            </p>
          )}
        </div>
      ) : (
        <div
          className={`flex ${heightClassName} items-center justify-center bg-[#f4f4ef] p-5`}
        >
          <div className="max-w-[360px] rounded-2xl border border-[#e6e5dc] bg-white p-5 text-center shadow-sm">
            <MapPin size={22} className="mx-auto text-[#65806a]" />
            <p className="mt-3 text-[13px] font-bold text-[#303b32]">
              {!geoapifyKey
                ? "Geoapify map key required"
                : isLocating
                  ? "Locating the map"
                  : "Map location unavailable"}
            </p>
            <p className="mt-1.5 text-[11px] leading-5 text-[#777f76]">
              {!geoapifyKey
                ? "Add NEXT_PUBLIC_GEOAPIFY_API_KEY to the frontend environment to load the interactive map."
                : isLocating
                  ? `Finding ${placeName} with Geoapify.`
                  : currentMapError || "The destination could not be located. Open the map search to check it."}
            </p>
            <a
              href={coordinatesLink}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[#355e4d] px-3 text-[10px] font-semibold text-white transition hover:bg-[#294b3d]"
            >
              Open in OpenStreetMap <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
