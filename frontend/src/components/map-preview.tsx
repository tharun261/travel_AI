"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import { ExternalLink, Map as MapIcon, MapPin } from "lucide-react";
import { useTranslation } from "@/lib/translations";

type Coordinates = { latitude: number; longitude: number };
type MapPlace = {
  name: string;
  category?: string;
  kind?: "hotel" | "restaurant" | "attraction" | "park" | "transport" | "other";
  location: Coordinates | null;
  address?: string | null;
  rating?: number | null;
  userRatingCount?: number | null;
  priceLevel?: string | null;
  openingHours?: string | null;
  description?: string | null;
  diningFeatures?: string[];
  phone?: string | null;
  website?: string | null;
  googleMapsUri?: string | null;
  mapUri?: string | null;
  distanceMeters?: number | null;
};
const EMPTY_MAP_PLACES: MapPlace[] = [];

type MapPreviewProps = {
  placeName: string;
  query: string;
  center?: Coordinates;
  places?: MapPlace[];
  centerDetails?: Omit<MapPlace, "location">;
  route?: Coordinates[][];
  routeStartName?: string;
  heightClassName?: string;
};

export function MapPreview({
  placeName,
  query,
  center,
  places = EMPTY_MAP_PLACES,
  centerDetails,
  route,
  routeStartName,
  heightClassName = "h-[300px]",
}: MapPreviewProps) {
  const { t } = useTranslation();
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
  const placeKinds = Array.from(
    new Set(
      places
        .map((place) => place.kind)
        .filter((kind): kind is NonNullable<MapPlace["kind"]> => Boolean(kind)),
    ),
  );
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

  const bindPlacePopup = useCallback((marker: LeafletMarker, place: Omit<MapPlace, "location">) => {
    const popup = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = place.name;
    popup.appendChild(title);

    const addLine = (text: string) => {
      const line = document.createElement("div");
      line.textContent = text;
      popup.appendChild(line);
    };
    if (place.category) addLine(t(place.category));
    if (place.address) addLine(place.address);
    if (place.description) addLine(place.description);
    if (place.rating != null) {
      addLine(
        `${t("Rating")}: ${place.rating.toFixed(1)}${
          place.userRatingCount == null
            ? ""
            : ` (${place.userRatingCount.toLocaleString()} ratings)`
        }`,
      );
    } else {
      addLine(t("Rating unavailable"));
    }
    if (place.priceLevel) {
      addLine(
        `${t("Price")}: ${place.priceLevel
          .replace(/^PRICE_LEVEL_/, "")
          .replaceAll("_", " ")
          .toLowerCase()}`,
      );
    }
    if (place.distanceMeters != null) {
      addLine(
        `${t("Distance")}: ${
          place.distanceMeters < 1000
            ? `${place.distanceMeters} m`
            : `${(place.distanceMeters / 1000).toFixed(1)} km`
        }`,
      );
    }
    if (place.diningFeatures?.length) {
      addLine(`${t("Services")}: ${place.diningFeatures.map(t).join(" · ")}`);
    }
    if (place.openingHours) {
      const hours = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = t("Listed opening hours");
      const description = document.createElement("div");
      description.textContent = place.openingHours;
      description.style.whiteSpace = "pre-line";
      hours.append(summary, description);
      popup.appendChild(hours);
    }
    const links = document.createElement("div");
    const addLink = (label: string, href: string | null | undefined) => {
      if (!href) return;
      const link = document.createElement("a");
      link.href = href;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = label;
      link.style.marginRight = "10px";
      links.appendChild(link);
    };
    if (place.phone) {
      const phone = document.createElement("a");
      phone.href = `tel:${place.phone}`;
      phone.textContent = t("Call");
      phone.style.marginRight = "10px";
      links.appendChild(phone);
    }
    addLink(t("Website"), place.website);
    addLink(t("Google Maps"), place.googleMapsUri);
    addLink("OpenStreetMap", place.mapUri);
    if (links.childElementCount > 0) popup.appendChild(links);
    marker.bindPopup(popup);
  }, [t]);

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
                : t("Could not locate this place for the map."),
          });
        }
      }
    }

    void locateMap(key);
    return () => controller.abort();
  }, [center, geoapifyKey, placeName, query, t]);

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
            attributionControl: false,
          }).setView(point, 14);
          L.control.attribution({ prefix: false }).addTo(leafletMap.current);
          const tiles = L.tileLayer(
            `https://maps.geoapify.com/v1/tile/osm-carto/{z}/{x}/{y}.png?apiKey=${encodeURIComponent(geoapifyKey)}`,
            {
              maxZoom: 20,
              attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · <a href="https://www.geoapify.com/">Geoapify</a>',
            },
          );
          tiles.on("tileerror", () => {
            if (!cancelled) {
              setMapError({
                query,
                message:
                  t("Map tiles could not load. Check the Geoapify map API key and network connection."),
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
          bindPlacePopup(leafletMarker.current, centerDetails ?? {
            name: `${t("Destination")}: ${placeName}`,
            category: t("Destination"),
          });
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
              title: routeStartName || t("Trip origin"),
              alt: routeStartName || t("Trip origin"),
              icon: L.divIcon({
                className: "travelmate-route-marker start",
                html: "<span>A</span>",
                iconSize: [28, 28],
                iconAnchor: [14, 14],
              }),
            },
          ).addTo(leafletMap.current);
          const startPopup = document.createElement("div");
          startPopup.textContent = `${t("Start")}: ${routeStartName || t("Trip origin")}`;
          startMarker.bindPopup(startPopup);
        }

        const markers = L.layerGroup().addTo(leafletMap.current);
        places.forEach((place) => {
          if (!place.location) return;
          const point: [number, number] = [
            place.location.latitude,
            place.location.longitude,
          ];
          const kind = place.kind ?? "other";
          const markerLabels: Record<NonNullable<MapPlace["kind"]>, string> = {
            hotel: "H",
            restaurant: "R",
            attraction: "A",
            park: "P",
            transport: "T",
            other: "•",
          };
          const marker = L.marker(point, {
            title: place.name,
            alt: place.name,
            icon: L.divIcon({
              className: `travelmate-place-marker ${kind}`,
              html: `<span>${markerLabels[kind]}</span>`,
              iconSize: [28, 28],
              iconAnchor: [14, 14],
            }),
          }).addTo(markers);
          bindPlacePopup(marker, place);
        });
      })
      .catch(() => {
        if (!cancelled) {
          setMapError({
            query,
            message:
              t("Could not initialize the map. Check the Geoapify map key."),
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
    centerDetails,
    query,
    resolvedCenter,
    route,
    routeStartName,
    t,
    bindPlacePopup,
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
            <MapIcon size={14} /> {t("Explore the area")}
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
            {t("Open map")} <ExternalLink size={12} />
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
          {(placeKinds.length > 0 || hasRoute) && (
            <div className="absolute left-3 top-3 z-[1000] flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-white/95 px-3 py-2 text-[10px] font-semibold text-[#4c554d] shadow">
              {hasRoute && (
                <span className="inline-flex items-center gap-1">
                  <i className="w-4 border-t-2 border-[#2b7190]" />
                  Driving route: A to B
                </span>
              )}
              {placeKinds.map((kind) => (
                <span key={kind}>
                  <b className={`mr-1 travelmate-map-legend-${kind}`}>
                    {kind === "hotel"
                      ? "H"
                      : kind === "restaurant"
                        ? "R"
                        : kind === "attraction"
                          ? "A"
                          : kind === "park"
                            ? "P"
                            : kind === "transport"
                              ? "T"
                              : "•"}
                  </b>
                  {kind === "hotel"
                    ?                     t("Hotels")
                    : kind === "restaurant"
                      ? t("Restaurants")
                      : kind === "attraction"
                        ? t("Attractions")
                        : kind === "park"
                          ? t("Parks")
                          : kind === "transport"
                            ? t("Transport")
                            : t("Other places")}
                </span>
              ))}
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
                ? t("Geoapify map key required")
                : isLocating
                  ? t("Locating the map")
                  : t("Map location unavailable")}
            </p>
            <p className="mt-1.5 text-[11px] leading-5 text-[#777f76]">
              {!geoapifyKey
                ? t("Add NEXT_PUBLIC_GEOAPIFY_API_KEY to the frontend environment to load the interactive map.")
                : isLocating
                  ? `${t("Finding")} ${placeName} ${t("with Geoapify.")}`
                  : t(currentMapError || "The destination could not be located. Open the map search to check it.")}
            </p>
            <a
              href={coordinatesLink}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[#355e4d] px-3 text-[10px] font-semibold text-white transition hover:bg-[#294b3d]"
            >
              {t("Open in OpenStreetMap")} <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
