import asyncio
import math
import re
from typing import Any

import httpx

from app.config import Settings
from app.google_places import GooglePlacesError, GooglePlacesService
from app.schemas import (
    Coordinates,
    DestinationCenter,
    MoodPlaceSearchResponse,
    NearbyPlaces,
    Place,
    PlaceDetails,
    TripRouteResponse,
)


GEOAPIFY_ROOT = "https://api.geoapify.com"
MAX_ROUTE_POINTS_PER_LINE = 2_000
NEARBY_CATEGORIES = {
    "attractions": [
        "tourism.attraction",
        "tourism.sights",
        "entertainment.museum",
        "natural",
        "leisure.park",
    ],
    "transport": ["public_transport", "railway", "airport"],
    "rest_stops": [
        "catering.cafe",
        "catering.restaurant",
    ],
    "hotels": [
        "accommodation.hotel",
        "accommodation.guest_house",
        "accommodation.hostel",
        "accommodation.motel",
    ],
}
MOOD_PLACE_CATEGORIES = {
    "Nature": ["natural", "leisure.park"],
    "Foodie": ["catering.restaurant", "catering.cafe"],
    "Culture": ["tourism", "entertainment.museum"],
    "Adventure": ["sport", "natural"],
    "Relaxation": ["leisure.park", "leisure.spa"],
    "Nightlife": ["catering.bar", "catering.pub"],
}


class GeoapifyError(Exception):
    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.status_code = status_code


class GeoapifyPlacesService:
    def __init__(self, client: httpx.AsyncClient, settings: Settings) -> None:
        self.client = client
        self.settings = settings

    async def search(
        self,
        destination: str,
        radius_km: float,
        india_query: str,
        include_india_discovery: bool,
    ) -> dict[str, Any]:
        center = await self._find_destination_center(destination)
        nearby_coroutines = {
            category: self._search_nearby(
                categories=categories,
                center=center.location,
                radius_meters=radius_km * 1000,
            )
            for category, categories in NEARBY_CATEGORIES.items()
            if category != "attractions" or radius_km <= 25
        }
        if radius_km > 25:
            nearby_coroutines["attractions"] = self._search_regional_attractions(
                center.location,
                radius_km * 1000,
            )
        if self.settings.google_maps_api_key.strip():
            nearby_coroutines["google_restaurants"] = (
                self._search_google_restaurants(
                    center.location,
                    radius_km * 1000,
                )
            )
        nearby_coroutines["wikipedia_landmarks"] = self._search_wikipedia_landmarks(
            center.location,
            radius_km * 1000,
        )
        if include_india_discovery:
            nearby_coroutines["india_discovery"] = self._search_india(india_query)

        results = await asyncio.gather(*nearby_coroutines.values())
        grouped = dict(zip(nearby_coroutines, results, strict=True))
        if self.settings.google_maps_api_key.strip():
            google_restaurants, restaurant_data_note = grouped.pop(
                "google_restaurants"
            )
            grouped["rest_stops"] = _merge_restaurant_results(
                google_restaurants,
                grouped["rest_stops"],
            )
        else:
            restaurant_data_note = (
                "Restaurant ratings, price levels, opening hours, and service "
                "features require GOOGLE_MAPS_API_KEY. Current listings use "
                "Geoapify data."
            )
        wiki_places = grouped.pop("wikipedia_landmarks", [])
        grouped["attractions"] = _merge_wikipedia_attractions(
            grouped["attractions"],
            wiki_places,
        )
        if radius_km > 25:
            grouped["attractions"] = _spread_places_by_distance(
                grouped["attractions"]
            )
        nearby = NearbyPlaces(
            attractions=grouped["attractions"],
            transport=grouped["transport"],
            rest_stops=grouped["rest_stops"],
            hotels=grouped["hotels"],
        )
        india_places = grouped.get("india_discovery", [])

        return {
            "destination": center,
            "radius_km": radius_km,
            "nearby": nearby,
            "restaurant_data_note": restaurant_data_note,
            "india_discovery": india_places,
            "lesser_known_places": [],
            "lesser_known_rule": (
                "Geoapify does not provide review counts to identify lesser-known "
                "places using the previous rating/review heuristic."
            ),
        }

    async def _search_google_restaurants(
        self,
        center: Coordinates,
        radius_meters: float,
    ) -> tuple[list[Place], str | None]:
        try:
            restaurants = await GooglePlacesService(
                self.client,
                self.settings,
            ).search_restaurants(center, radius_meters)
        except GooglePlacesError as error:
            return [], (
                f"Google Places restaurant enrichment failed: {error} "
                "Geoapify listings are shown without Google ratings or details."
            )
        return restaurants, (
            "Restaurant ratings, prices, hours, and features are from Google "
            "Places when available. Confirm details with the venue."
        )

    async def recommend_for_moods(
        self,
        destination: str,
        radius_km: float,
        moods: list[str],
    ) -> dict[str, Any]:
        center = await self._find_destination_center(destination)
        categories = list(
            dict.fromkeys(
                category
                for mood in moods
                for category in MOOD_PLACE_CATEGORIES.get(mood, [])
            )
        )
        mood_places = (
            await self._search_nearby(
                categories=categories,
                center=center.location,
                radius_meters=radius_km * 1000,
            )
            if categories
            else []
        )
        return {
            "destination": center,
            "radius_km": radius_km,
            "mood_places": mood_places,
        }

    async def driving_route(
        self,
        origin: str,
        destination: str,
    ) -> TripRouteResponse:
        origin_center, destination_center = await asyncio.gather(
            self._find_destination_center(origin),
            self._find_destination_center(destination),
        )
        destination_country = (
            destination_center.address.rsplit(",", 1)[-1].strip()
            if destination_center.address
            else ""
        )
        if (
            destination_center.country_code
            and destination_country
            and destination_country.casefold() in origin.casefold()
            and origin_center.country_code != destination_center.country_code
        ):
            origin_center = await self._find_destination_center(
                origin,
                country_code_filter=destination_center.country_code,
            )
        response = await self._get(
            f"{GEOAPIFY_ROOT}/v1/routing",
            params={
                "waypoints": (
                    f"{origin_center.location.latitude},"
                    f"{origin_center.location.longitude}|"
                    f"{destination_center.location.latitude},"
                    f"{destination_center.location.longitude}"
                ),
                "mode": "drive",
                "apiKey": self.settings.geoapify_api_key,
            },
        )
        payload = self._parse_response(response, "Geoapify driving route")
        features = payload.get("features")
        if not isinstance(features, list) or not features:
            raise GeoapifyError(
                f"Geoapify did not find a driving route from '{origin}' "
                f"to '{destination}'.",
                404,
            )

        feature = features[0]
        geometry = feature.get("geometry") if isinstance(feature, dict) else None
        if not isinstance(geometry, dict):
            raise GeoapifyError(
                "Geoapify returned an invalid driving route.", 502
            )
        coordinates = geometry.get("coordinates")
        if geometry.get("type") == "LineString":
            raw_lines = [coordinates]
        elif geometry.get("type") == "MultiLineString":
            raw_lines = coordinates
        else:
            raw_lines = None
        if not isinstance(raw_lines, list):
            raise GeoapifyError(
                "Geoapify returned an invalid driving route.", 502
            )

        route_lines: list[list[Coordinates]] = []
        for raw_line in raw_lines:
            if not isinstance(raw_line, list) or len(raw_line) < 2:
                continue
            if len(raw_line) > MAX_ROUTE_POINTS_PER_LINE:
                last_index = len(raw_line) - 1
                raw_line = [
                    raw_line[
                        round(
                            index
                            * last_index
                            / (MAX_ROUTE_POINTS_PER_LINE - 1)
                        )
                    ]
                    for index in range(MAX_ROUTE_POINTS_PER_LINE)
                ]
            line: list[Coordinates] = []
            for point in raw_line:
                if (
                    not isinstance(point, list)
                    or len(point) < 2
                    or not isinstance(point[0], (int, float))
                    or not isinstance(point[1], (int, float))
                    or not math.isfinite(point[0])
                    or not math.isfinite(point[1])
                ):
                    raise GeoapifyError(
                        "Geoapify returned an invalid driving route.", 502
                    )
                longitude, latitude = point[:2]
                line.append(
                    Coordinates(latitude=latitude, longitude=longitude)
                )
            route_lines.append(line)
        if not route_lines:
            raise GeoapifyError(
                "Geoapify returned an empty driving route.", 502
            )

        return TripRouteResponse(
            origin=origin_center,
            destination=destination_center,
            geometry=route_lines,
        )

    async def get_details(self, place_id: str) -> PlaceDetails:
        self._require_api_key()
        response = await self._get(
            f"{GEOAPIFY_ROOT}/v2/place-details",
            params={"id": place_id, "apiKey": self.settings.geoapify_api_key},
        )
        payload = self._parse_response(response, "Geoapify place details")
        features = payload.get("features", [])
        if not features:
            raise GeoapifyError("Geoapify did not find details for this place.", 404)

        details = self._place_from_feature(features[0], details=True)
        if not self.settings.google_maps_api_key.strip():
            details.google_enrichment_error = (
                "Google Places enrichment is not configured. Add "
                "GOOGLE_MAPS_API_KEY in backend/.env to show ratings and reviews."
            )
            return details

        try:
            google_details = await GooglePlacesService(
                self.client,
                self.settings,
            ).get_details_by_text(details.name, details.address)
        except GooglePlacesError as error:
            details.google_enrichment_error = str(error)
            return details

        if google_details is None:
            details.google_enrichment_error = (
                "Google Places did not find a matching listing for this place."
            )
            return details

        details.rating = google_details.rating
        details.user_rating_count = google_details.user_rating_count
        details.price_level = google_details.price_level
        details.google_maps_uri = google_details.google_maps_uri
        details.website_uri = details.website_uri or google_details.website_uri
        details.national_phone_number = (
            details.national_phone_number or google_details.national_phone_number
        )
        details.reviews = google_details.reviews
        return details

    async def _find_destination_center(
        self,
        destination: str,
        country_code_filter: str | None = None,
    ) -> DestinationCenter:
        self._require_api_key()
        params: dict[str, str | int] = {
            "text": destination,
            "format": "json",
            "limit": 1,
            "apiKey": self.settings.geoapify_api_key,
        }
        if country_code_filter:
            params["filter"] = f"countrycode:{country_code_filter}"
        response = await self._get(
            f"{GEOAPIFY_ROOT}/v1/geocode/search",
            params=params,
        )
        payload = self._parse_response(response, "Geoapify destination lookup")
        results = payload.get("results", [])
        if not results:
            raise GeoapifyError(
                f"Geoapify did not find a location for '{destination}'.", 404
            )

        result = results[0]
        latitude = result.get("lat")
        longitude = result.get("lon")
        if not isinstance(latitude, (int, float)) or not isinstance(
            longitude, (int, float)
        ):
            raise GeoapifyError(
                "Geoapify found the destination but returned no coordinates.", 502
            )
        return DestinationCenter(
            name=result.get("name") or destination,
            address=result.get("formatted"),
            location=Coordinates(latitude=latitude, longitude=longitude),
            country_code=(
                result.get("country_code")
                if isinstance(result.get("country_code"), str)
                else None
            ),
        )

    async def _search_nearby(
        self,
        categories: list[str],
        center: Coordinates,
        radius_meters: float,
    ) -> list[Place]:
        response = await self._get(
            f"{GEOAPIFY_ROOT}/v2/places",
            params={
                "categories": ",".join(categories),
                "filter": (
                    f"circle:{center.longitude},{center.latitude},{radius_meters}"
                ),
                "bias": f"proximity:{center.longitude},{center.latitude}",
                "limit": 50,
                "apiKey": self.settings.geoapify_api_key,
            },
        )
        payload = self._parse_response(response, "Geoapify nearby places search")
        return [
            self._place_from_feature(feature, center=center)
            for feature in payload.get("features", [])
            if _has_display_name(feature)
            and not _is_low_quality_place_name(
                next(
                    (
                        value.strip()
                        for value in (
                            feature.get("properties", {}).get("name"),
                            feature.get("properties", {}).get("address_line1"),
                            feature.get("properties", {}).get("address_line2"),
                        )
                        if isinstance(value, str) and value.strip()
                    ),
                    "",
                )
            )
        ]

    async def _search_regional_attractions(
        self,
        center: Coordinates,
        radius_meters: float,
    ) -> list[Place]:
        tile_radius = radius_meters * 0.65
        tile_centers = [center]
        for bearing_degrees in range(0, 360, 45):
            bearing = math.radians(bearing_degrees)
            latitude_offset = (
                radius_meters * 0.5 * math.cos(bearing) / 111_320
            )
            longitude_scale = max(
                math.cos(math.radians(center.latitude)),
                0.01,
            )
            longitude_offset = (
                radius_meters * 0.5 * math.sin(bearing)
                / (111_320 * longitude_scale)
            )
            tile_centers.append(
                Coordinates(
                    latitude=center.latitude + latitude_offset,
                    longitude=center.longitude + longitude_offset,
                )
            )

        tile_results = await asyncio.gather(
            *(
                self._search_nearby(
                    categories=NEARBY_CATEGORIES["attractions"],
                    center=tile_center,
                    radius_meters=tile_radius,
                )
                for tile_center in tile_centers
            )
        )
        merged: list[Place] = []
        seen_ids: set[str] = set()
        seen_names: set[str] = set()
        for places in tile_results:
            for place in places:
                if place.location is None:
                    continue
                distance = round(_distance_meters(center, place.location))
                if distance > radius_meters:
                    continue
                normalized_name = _normalized_place_name(place.name)
                if place.place_id in seen_ids or normalized_name in seen_names:
                    continue
                seen_ids.add(place.place_id)
                seen_names.add(normalized_name)
                merged.append(
                    place.model_copy(update={"distance_meters": distance})
                )
        return _spread_places_by_distance(merged)

    async def _search_wikipedia_landmarks(
        self,
        center: Coordinates,
        radius_meters: float,
    ) -> list[Place]:
        radius = min(max(int(radius_meters), 1), 10_000)
        try:
            response = await self.client.get(
                "https://en.wikipedia.org/w/api.php",
                params={
                    "action": "query",
                    "list": "geosearch",
                    "gscoord": f"{center.latitude}|{center.longitude}",
                    "gsradius": radius,
                    "gslimit": 50,
                    "gsnamespace": 0,
                    "gsprop": "type|name|dim",
                    "format": "json",
                    "origin": "*",
                },
                timeout=15.0,
            )
        except (httpx.TimeoutException, httpx.RequestError):
            return []
        if not response.is_success:
            return []
        payload = response.json()
        pages = (
            payload.get("query", {}).get("geosearch", [])
            if isinstance(payload, dict)
            else []
        )
        places: list[Place] = []
        seen_names: set[str] = set()
        for page in pages:
            if not isinstance(page, dict):
                continue
            title = page.get("title")
            latitude = page.get("lat")
            longitude = page.get("lon")
            distance = page.get("dist")
            if not isinstance(title, str) or not title.strip():
                continue
            if _is_low_quality_place_name(title):
                continue
            name_key = title.strip().casefold()
            if name_key in seen_names:
                continue
            seen_names.add(name_key)
            if not isinstance(latitude, (int, float)) or not isinstance(longitude, (int, float)):
                continue
            places.append(
                Place(
                    place_id=f"wikipedia-{int(page.get('pageid', 0)) or name_key}",
                    name=title.strip(),
                    editorial_summary="Wikipedia-listed place near the destination",
                    location=Coordinates(
                        latitude=float(latitude),
                        longitude=float(longitude),
                    ),
                    types=["tourism.attraction"],
                    distance_meters=(
                        int(distance)
                        if isinstance(distance, (int, float))
                        else None
                    ),
                )
            )
        return places[:50]

    async def _search_india(self, query: str) -> list[Place]:
        response = await self._get(
            f"{GEOAPIFY_ROOT}/v1/geocode/search",
            params={
                "text": query,
                "filter": "countrycode:in",
                "format": "json",
                "limit": 20,
                "apiKey": self.settings.geoapify_api_key,
            },
        )
        payload = self._parse_response(response, "Geoapify India search")
        results = payload.get("results", [])
        places: list[Place] = []
        seen_ids: set[str] = set()
        for result in results:
            if not isinstance(result, dict):
                continue
            place = _place_from_geocoding_result(result)
            if place is None or place.place_id in seen_ids:
                continue
            seen_ids.add(place.place_id)
            places.append(place)
        return places

    def _place_from_feature(
        self,
        feature: dict[str, Any],
        center: Coordinates | None = None,
        details: bool = False,
    ) -> Place | PlaceDetails:
        properties = feature.get("properties", feature)
        datasource = properties.get("datasource") or {}
        raw = datasource.get("raw") or {}
        contact = properties.get("contact") or {}
        if not isinstance(raw, dict):
            raw = {}
        if not isinstance(contact, dict):
            contact = {}
        latitude = properties.get("lat")
        longitude = properties.get("lon")
        if (latitude is None or longitude is None) and feature.get("geometry"):
            coordinates = feature["geometry"].get("coordinates", [])
            if len(coordinates) >= 2:
                longitude, latitude = coordinates[:2]

        location = None
        if isinstance(latitude, (int, float)) and isinstance(longitude, (int, float)):
            location = Coordinates(latitude=latitude, longitude=longitude)

        place_id = properties.get("place_id") or properties.get("id") or ""
        if not isinstance(place_id, str) or not place_id:
            raise GeoapifyError("Geoapify returned a place without an identifier.", 502)
        map_uri = (
            f"https://www.openstreetmap.org/?mlat={location.latitude}"
            f"&mlon={location.longitude}#map=16/{location.latitude}/{location.longitude}"
            if location
            else None
        )
        website = _normalize_http_url(
            properties.get("website")
            or contact.get("website")
            or raw.get("website")
        )
        phone = (
            properties.get("phone")
            or contact.get("phone")
            or raw.get("phone")
        )
        if not isinstance(phone, str):
            phone = None
        categories = properties.get("categories", [])
        opening_hours = (
            properties.get("opening_hours")
            or raw.get("opening_hours")
            or None
        )
        if not isinstance(opening_hours, str):
            opening_hours = None
        display_name = next(
            (
                value.strip()
                for value in (
                    properties.get("name"),
                    properties.get("address_line1"),
                    raw.get("name"),
                    properties.get("address_line2"),
                )
                if isinstance(value, str) and value.strip()
            ),
            "Unnamed place",
        )
        place_values: dict[str, Any] = {
            "place_id": place_id,
            "name": display_name,
            "address": properties.get("formatted")
            or properties.get("address_line2")
            or None,
            "website_uri": website,
            "national_phone_number": phone,
            "location": location,
            "types": categories if isinstance(categories, list) else [],
            "distance_meters": properties.get("distance"),
            "map_uri": map_uri,
            "opening_hours": opening_hours,
            "rating": None,
            "user_rating_count": None,
            "price_level": None,
            "google_maps_uri": None,
            "editorial_summary": None,
            "reviews": [],
        }
        if center and location and place_values["distance_meters"] is None:
            place_values["distance_meters"] = round(
                _distance_meters(center, location)
            )
        if details:
            place_values["menu_note"] = (
                "Geoapify does not provide structured hotel menus. Check the "
                "official website or contact the hotel for current dining details."
            )
            return PlaceDetails(**place_values)
        return Place(**place_values)

    def _require_api_key(self) -> None:
        if not self.settings.geoapify_api_key.strip():
            raise GeoapifyError(
                "Geoapify is not configured. Set GEOAPIFY_API_KEY in backend/.env.",
                503,
            )

    async def _get(self, url: str, **kwargs: Any) -> httpx.Response:
        try:
            return await self.client.get(url, **kwargs)
        except httpx.TimeoutException as error:
            raise GeoapifyError(
                "Geoapify did not respond before the request timed out.", 504
            ) from error
        except httpx.RequestError as error:
            raise GeoapifyError(
                "Could not reach Geoapify. Check the network and API setup.", 503
            ) from error

    def _parse_response(self, response: httpx.Response, operation: str) -> dict[str, Any]:
        if not response.is_success:
            try:
                payload = response.json()
                message = payload.get("message") or payload.get("error", "")
            except ValueError:
                message = ""
            message = str(message).replace(self.settings.geoapify_api_key, "[redacted]")
            status_code = 404 if response.status_code == 404 else (
                429 if response.status_code == 429 else 502
            )
            details = f": {message[:400]}" if message else ""
            raise GeoapifyError(
                f"{operation} failed (Geoapify status {response.status_code}){details}.",
                status_code,
            )
        try:
            payload = response.json()
        except ValueError as error:
            raise GeoapifyError(f"{operation} returned invalid JSON.", 502) from error
        if not isinstance(payload, dict):
            raise GeoapifyError(f"{operation} returned an invalid response.", 502)
        return payload


def _has_display_name(feature: dict[str, Any]) -> bool:
    properties = feature.get("properties", feature)
    if not isinstance(properties, dict):
        return False
    datasource = properties.get("datasource")
    raw = datasource.get("raw") if isinstance(datasource, dict) else {}
    if not isinstance(raw, dict):
        raw = {}
    return any(
        isinstance(value, str) and bool(value.strip())
        for value in (
            properties.get("name"),
            properties.get("address_line1"),
            raw.get("name"),
            properties.get("address_line2"),
        )
    )


def _merge_restaurant_results(
    google_places: list[Place],
    geoapify_places: list[Place],
) -> list[Place]:
    merged = list(google_places)
    google_names = {_normalized_place_name(place.name) for place in google_places}
    merged.extend(
        place
        for place in geoapify_places
        if _normalized_place_name(place.name) not in google_names
    )
    return merged


def _merge_wikipedia_attractions(
    geoapify_places: list[Place],
    wikipedia_places: list[Place],
) -> list[Place]:
    merged = list(wikipedia_places)
    known_names = {
        _normalized_place_name(place.name)
        for place in wikipedia_places
    }
    merged.extend(
        place
        for place in geoapify_places
        if _normalized_place_name(place.name) not in known_names
    )
    return merged[:100]


def _spread_places_by_distance(places: list[Place]) -> list[Place]:
    distance_bands: dict[int, list[Place]] = {}
    for place in places:
        band = (place.distance_meters or 0) // 10_000
        distance_bands.setdefault(band, []).append(place)
    for band_places in distance_bands.values():
        band_places.sort(key=lambda place: place.name.casefold())

    spread: list[Place] = []
    while distance_bands:
        for band in sorted(distance_bands):
            band_places = distance_bands[band]
            spread.append(band_places.pop(0))
            if not band_places:
                del distance_bands[band]
                break
    return spread


def _normalized_place_name(name: str) -> str:
    return "".join(character for character in name.casefold() if character.isalnum())


def _is_low_quality_place_name(name: str) -> bool:
    normalized = name.casefold().strip()
    if not normalized:
        return True
    if len(normalized) <= 2:
        return True
    if re.search(
        r"\b(?:road|street|highway|zone|district|postcode|pin code)\b",
        normalized,
    ):
        return True
    if re.search(r"(?:^|\s)-?\s*\d{5,6}$", normalized):
        return True
    return False


def _place_from_geocoding_result(result: dict[str, Any]) -> Place | None:
    place_id = result.get("place_id")
    if not isinstance(place_id, str) or not place_id.strip():
        return None

    name = next(
        (
            value.strip()
            for value in (
                result.get("name"),
                result.get("address_line1"),
                result.get("formatted"),
            )
            if isinstance(value, str) and value.strip()
        ),
        None,
    )
    latitude = result.get("lat")
    longitude = result.get("lon")
    if (
        not name
        or not isinstance(latitude, (int, float))
        or not isinstance(longitude, (int, float))
    ):
        return None

    location = Coordinates(latitude=latitude, longitude=longitude)
    map_uri = (
        f"https://www.openstreetmap.org/?mlat={latitude}&mlon={longitude}"
        f"#map=16/{latitude}/{longitude}"
    )
    category = result.get("category") or result.get("result_type")
    return Place(
        place_id=place_id,
        name=name,
        address=result.get("formatted") or result.get("address_line2"),
        location=location,
        types=[category] if isinstance(category, str) and category else [],
        map_uri=map_uri,
    )


def _normalize_http_url(value: Any) -> str | None:
    if not isinstance(value, str) or not value.strip():
        return None
    candidate = value.strip()
    if "://" not in candidate:
        candidate = f"https://{candidate}"
    if candidate.startswith(("https://", "http://")):
        return candidate
    return None


def _distance_meters(first: Coordinates, second: Coordinates) -> float:
    earth_radius_meters = 6_371_000
    latitude1 = math.radians(first.latitude)
    latitude2 = math.radians(second.latitude)
    delta_latitude = latitude2 - latitude1
    delta_longitude = math.radians(second.longitude - first.longitude)
    haversine = (
        math.sin(delta_latitude / 2) ** 2
        + math.cos(latitude1)
        * math.cos(latitude2)
        * math.sin(delta_longitude / 2) ** 2
    )
    return earth_radius_meters * 2 * math.atan2(
        math.sqrt(haversine), math.sqrt(1 - haversine)
    )
