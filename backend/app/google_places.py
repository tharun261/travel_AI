import asyncio
import math
from typing import Any
from urllib.parse import quote

import httpx

from app.config import Settings
from app.schemas import (
    Coordinates,
    DestinationCenter,
    NearbyPlaces,
    Place,
    PlaceDetails,
    PlaceReview,
)


PLACES_API_ROOT = "https://places.googleapis.com/v1"
PLACE_FIELD_MASK = ",".join(
    [
        "places.id",
        "places.displayName",
        "places.formattedAddress",
        "places.rating",
        "places.userRatingCount",
        "places.priceLevel",
        "places.googleMapsUri",
        "places.websiteUri",
        "places.nationalPhoneNumber",
        "places.location",
        "places.editorialSummary",
        "places.types",
    ]
)
RESTAURANT_FIELD_MASK = ",".join(
    [
        PLACE_FIELD_MASK,
        "places.regularOpeningHours.weekdayDescriptions",
        "places.servesBreakfast",
        "places.servesLunch",
        "places.servesDinner",
        "places.servesVegetarianFood",
        "places.dineIn",
        "places.takeout",
        "places.delivery",
        "places.outdoorSeating",
    ]
)
DETAIL_FIELD_MASK = ",".join(
    [
        "id",
        "displayName",
        "formattedAddress",
        "rating",
        "userRatingCount",
        "priceLevel",
        "googleMapsUri",
        "websiteUri",
        "nationalPhoneNumber",
        "location",
        "editorialSummary",
        "types",
        "reviews.rating",
        "reviews.text",
        "reviews.authorAttribution",
        "reviews.relativePublishTimeDescription",
    ]
)
INDIA_BOUNDS = {
    "low": {"latitude": 6.5, "longitude": 68.0},
    "high": {"latitude": 35.7, "longitude": 97.5},
}
NEARBY_TYPES = {
    "transport": ["bus_station", "transit_station", "train_station", "airport"],
    "rest_stops": ["rest_stop", "cafe", "restaurant", "park", "tourist_attraction"],
    "hotels": ["lodging"],
}


class GooglePlacesError(Exception):
    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.status_code = status_code


class GooglePlacesService:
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
        radius_meters = radius_km * 1000

        nearby_tasks = {
            category: self._search_nearby(
                included_types=types,
                center=center.location,
                radius_meters=radius_meters,
            )
            for category, types in NEARBY_TYPES.items()
        }
        if include_india_discovery:
            nearby_tasks["india_discovery"] = self._search_india(india_query)

        results = await asyncio.gather(*nearby_tasks.values())
        grouped = dict(zip(nearby_tasks, results, strict=True))
        nearby = NearbyPlaces(
            transport=grouped["transport"],
            rest_stops=grouped["rest_stops"],
            hotels=grouped["hotels"],
        )
        india_places = grouped.get("india_discovery", [])
        lesser_known = self._lesser_known(india_places)

        return {
            "destination": center,
            "radius_km": radius_km,
            "nearby": nearby,
            "india_discovery": india_places,
            "lesser_known_places": lesser_known,
            "lesser_known_rule": (
                "Heuristic only: Google rating of at least 3.8 and no more than "
                f"{self.settings.lesser_known_max_reviews} user ratings. This is "
                "not an official Google or tourism designation."
            ),
        }

    async def get_details(self, place_id: str) -> PlaceDetails:
        self._require_api_key()
        response = await self._get(
            f"{PLACES_API_ROOT}/places/{quote(place_id, safe='')}",
            headers=self._headers(DETAIL_FIELD_MASK.replace("places.", "")),
        )
        payload = self._parse_response(response, "Google Place details")
        return self._place_from_record(payload, details=True)

    async def search_restaurants(
        self,
        center: Coordinates,
        radius_meters: float,
    ) -> list[Place]:
        return await self._search_nearby(
            included_types=["restaurant", "cafe"],
            center=center,
            radius_meters=radius_meters,
            field_mask=RESTAURANT_FIELD_MASK,
        )

    async def get_details_by_text(
        self,
        name: str,
        address: str | None,
    ) -> PlaceDetails | None:
        self._require_api_key()
        query = f"{name}, {address}" if address else name
        response = await self._post(
            f"{PLACES_API_ROOT}/places:searchText",
            headers=self._headers("places.id,places.displayName"),
            json={"textQuery": query, "maxResultCount": 1},
        )
        payload = self._parse_response(response, "Google hotel matching search")
        places = payload.get("places", [])
        if not places:
            return None

        match = places[0]
        google_name = match.get("displayName", {}).get("text", "")
        if not _names_match(name, google_name):
            return None
        place_id = match.get("id")
        if not isinstance(place_id, str) or not place_id:
            raise GooglePlacesError(
                "Google Places returned a match without a place ID.", 502
            )
        return await self.get_details(place_id)

    async def _find_destination_center(self, destination: str) -> DestinationCenter:
        self._require_api_key()
        response = await self._post(
            f"{PLACES_API_ROOT}/places:searchText",
            headers=self._headers(
                "places.id,places.displayName,places.formattedAddress,places.location"
            ),
            json={"textQuery": destination, "maxResultCount": 1},
        )
        payload = self._parse_response(response, "Destination lookup")
        places = payload.get("places", [])
        if not places:
            raise GooglePlacesError(
                f"Google Places did not find a location for '{destination}'.", 404
            )

        place = places[0]
        raw_location = place.get("location")
        if not raw_location:
            raise GooglePlacesError(
                "Google Places found the destination but did not return coordinates.",
                502,
            )

        return DestinationCenter(
            name=place.get("displayName", {}).get("text", destination),
            address=place.get("formattedAddress"),
            location=Coordinates(
                latitude=raw_location["latitude"],
                longitude=raw_location["longitude"],
            ),
        )

    async def _search_nearby(
        self,
        included_types: list[str],
        center: Coordinates,
        radius_meters: float,
        field_mask: str = PLACE_FIELD_MASK,
    ) -> list[Place]:
        response = await self._post(
            f"{PLACES_API_ROOT}/places:searchNearby",
            headers=self._headers(field_mask),
            json={
                "includedTypes": included_types,
                "maxResultCount": 10,
                "rankPreference": "DISTANCE",
                "locationRestriction": {
                    "circle": {
                        "center": center.model_dump(),
                        "radius": radius_meters,
                    }
                },
            },
        )
        payload = self._parse_response(response, "Nearby Places search")
        return [
            self._place_from_record(item, center=center)
            for item in payload.get("places", [])
        ]

    async def _search_india(self, query: str) -> list[Place]:
        response = await self._post(
            f"{PLACES_API_ROOT}/places:searchText",
            headers=self._headers(PLACE_FIELD_MASK),
            json={
                "textQuery": f"{query} in India",
                "maxResultCount": 20,
                "rankPreference": "RELEVANCE",
                "locationBias": {"rectangle": INDIA_BOUNDS},
            },
        )
        payload = self._parse_response(response, "India-wide Places search")
        return [self._place_from_record(item) for item in payload.get("places", [])]

    def _lesser_known(self, places: list[Place]) -> list[Place]:
        return sorted(
            (
                place
                for place in places
                if place.rating is not None
                and place.rating >= 3.8
                and place.user_rating_count is not None
                and place.user_rating_count <= self.settings.lesser_known_max_reviews
            ),
            key=lambda place: (
                -(place.rating or 0),
                place.user_rating_count or 0,
            ),
        )

    def _place_from_record(
        self,
        record: dict[str, Any],
        center: Coordinates | None = None,
        details: bool = False,
    ) -> Place:
        raw_location = record.get("location")
        location = (
            Coordinates(
                latitude=raw_location["latitude"],
                longitude=raw_location["longitude"],
            )
            if raw_location
            else None
        )
        reviews = [
            PlaceReview(
                rating=review.get("rating"),
                text=review.get("text", {}).get("text"),
                author_name=review.get("authorAttribution", {}).get("displayName"),
                relative_time=review.get("relativePublishTimeDescription"),
            )
            for review in record.get("reviews", [])
        ]
        regular_hours = record.get("regularOpeningHours") or {}
        weekday_descriptions = regular_hours.get("weekdayDescriptions", [])
        opening_hours = (
            "\n".join(
                description
                for description in weekday_descriptions
                if isinstance(description, str) and description.strip()
            )
            if isinstance(weekday_descriptions, list)
            else None
        )
        dining_feature_fields = (
            ("servesVegetarianFood", "Vegetarian options"),
            ("servesBreakfast", "Breakfast"),
            ("servesLunch", "Lunch"),
            ("servesDinner", "Dinner"),
            ("dineIn", "Dine-in"),
            ("takeout", "Takeaway"),
            ("delivery", "Delivery"),
            ("outdoorSeating", "Outdoor seating"),
        )
        values: dict[str, Any] = {
            "place_id": record.get("id", ""),
            "name": record.get("displayName", {}).get("text", "Unnamed place"),
            "address": record.get("formattedAddress"),
            "rating": record.get("rating"),
            "user_rating_count": record.get("userRatingCount"),
            "price_level": record.get("priceLevel"),
            "google_maps_uri": record.get("googleMapsUri"),
            "website_uri": record.get("websiteUri"),
            "national_phone_number": record.get("nationalPhoneNumber"),
            "location": location,
            "types": record.get("types", []),
            "editorial_summary": record.get("editorialSummary", {}).get("text"),
            "opening_hours": opening_hours,
            "dining_features": [
                label
                for field, label in dining_feature_fields
                if record.get(field) is True
            ],
            "reviews": reviews,
        }
        if center and location:
            values["distance_meters"] = round(
                _distance_meters(center, location)
            )

        if details:
            return PlaceDetails(**values)
        return Place(**values)

    def _require_api_key(self) -> None:
        if not self.settings.google_maps_api_key.strip():
            raise GooglePlacesError(
                "Google Places is not configured. Set GOOGLE_MAPS_API_KEY in backend/.env.",
                503,
            )

    async def _post(self, url: str, **kwargs: Any) -> httpx.Response:
        try:
            return await self.client.post(url, **kwargs)
        except httpx.TimeoutException as error:
            raise GooglePlacesError(
                "Google Places did not respond before the request timed out.", 504
            ) from error
        except httpx.RequestError as error:
            raise GooglePlacesError(
                "Could not reach Google Places. Check the network and API setup.",
                503,
            ) from error

    async def _get(self, url: str, **kwargs: Any) -> httpx.Response:
        try:
            return await self.client.get(url, **kwargs)
        except httpx.TimeoutException as error:
            raise GooglePlacesError(
                "Google Places did not respond before the request timed out.", 504
            ) from error
        except httpx.RequestError as error:
            raise GooglePlacesError(
                "Could not reach Google Places. Check the network and API setup.",
                503,
            ) from error

    def _headers(self, field_mask: str) -> dict[str, str]:
        return {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": self.settings.google_maps_api_key,
            "X-Goog-FieldMask": field_mask,
        }

    @staticmethod
    def _parse_response(response: httpx.Response, operation: str) -> dict[str, Any]:
        if not response.is_success:
            try:
                payload = response.json()
                message = payload.get("error", {}).get("message", "")
            except ValueError:
                message = ""
            if response.status_code == 404:
                status_code = 404
            elif response.status_code == 429:
                status_code = 429
            else:
                status_code = 502
            details = f": {message[:400]}" if message else ""
            raise GooglePlacesError(
                f"{operation} failed (Google status {response.status_code}){details}.",
                status_code,
            )
        try:
            payload = response.json()
        except ValueError as error:
            raise GooglePlacesError(
                f"{operation} returned invalid JSON.", 502
            ) from error
        if not isinstance(payload, dict):
            raise GooglePlacesError(f"{operation} returned an invalid response.", 502)
        return payload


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


def _names_match(first: str, second: str) -> bool:
    generic_words = {"hotel", "resort", "the", "inn", "stay", "lodge"}

    def core_words(value: str) -> set[str]:
        normalized = "".join(
            character.lower() if character.isalnum() else " "
            for character in value
        )
        return set(normalized.split()) - generic_words

    first_words = core_words(first)
    second_words = core_words(second)
    return bool(first_words and second_words and first_words & second_words)
