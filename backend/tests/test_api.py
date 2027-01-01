import asyncio
import json
from collections.abc import Generator
from contextlib import contextmanager
from typing import Any

import httpx
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


@contextmanager
def api_client(
    settings: Settings,
    handler: Any | None = None,
) -> Generator[TestClient, None, None]:
    client = httpx.AsyncClient(transport=httpx.MockTransport(handler)) if handler else None
    application = create_app(settings=settings, http_client=client)
    try:
        with TestClient(application) as test_client:
            yield test_client
    finally:
        if client is not None:
            asyncio.run(client.aclose())


def geoapify_feature(
    place_id: str,
    name: str,
    *,
    categories: list[str] | None = None,
    latitude: float = 24.581,
    longitude: float = 73.711,
) -> dict[str, Any]:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [longitude, latitude]},
        "properties": {
            "place_id": place_id,
            "name": name,
            "formatted": f"{name}, Rajasthan, India",
            "categories": categories or ["tourism.attraction"],
            "lat": latitude,
            "lon": longitude,
            "distance": 345,
            "website": "https://example.com",
            "phone": "+91 1234567890",
        },
    }


def geo_settings(**overrides: str) -> Settings:
    return Settings(geoapify_api_key="geo-test-key", **overrides)


def itinerary_draft_payload(day_count: int) -> dict[str, Any]:
    return {
        "days": [
            {
                "day": day,
                "title": f"Day {day} at an easy pace",
                "overview": "Keep the schedule flexible and leave room to pause.",
                "activities": [
                    {
                        "time_of_day": "Morning",
                        "name": "Explore the old city",
                        "area": "Old City",
                    },
                    {
                        "time_of_day": "Afternoon",
                        "name": "Take a lakeside break",
                        "area": "Lake Pichola",
                    },
                ],
            }
            for day in range(1, day_count + 1)
        ],
        "practical_tips": [
            "Check attraction hours before setting out.",
            "Allow extra time for getting around the old city.",
        ],
    }


def test_health_reports_provider_configuration_without_exposing_keys() -> None:
    settings = geo_settings(google_maps_api_key="google-test-key")
    with api_client(settings) as client:
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["integrations"]["geoapify_configured"] is True
    assert response.json()["integrations"]["google_places_enrichment_configured"] is True
    assert "geo-test-key" not in response.text
    assert "google-test-key" not in response.text


def test_signup_login_and_logout_use_http_only_sessions(tmp_path) -> None:
    settings = Settings(auth_database_path=tmp_path / "accounts.sqlite3")
    sign_up_payload = {
        "name": "Sreejith",
        "place": "Kochi",
        "date_of_birth": "1998-06-15",
        "gender": "prefer_not_to_say",
        "identifier": "Traveler@Example.com",
        "password": "a-strong-password",
    }

    with api_client(settings) as client:
        created = client.post("/api/auth/signup", json=sign_up_payload)
        assert created.status_code == 201
        assert created.json()["identifier"] == "traveler@example.com"
        assert created.json()["identifier_type"] == "email"
        assert "httponly" in created.headers["set-cookie"].lower()
        assert "password" not in created.json()

        current = client.get("/api/auth/me")
        assert current.status_code == 200
        assert current.json()["name"] == "Sreejith"
        assert isinstance(current.json()["age"], int)

        logged_out = client.post("/api/auth/logout")
        assert logged_out.status_code == 204
        assert client.get("/api/auth/me").status_code == 401

        signed_in = client.post(
            "/api/auth/login",
            json={
                "identifier": "TRAVELER@example.com",
                "password": "a-strong-password",
            },
        )
        assert signed_in.status_code == 200
        assert signed_in.json()["name"] == "Sreejith"


def test_auth_rejects_duplicate_accounts_and_incorrect_password(tmp_path) -> None:
    settings = Settings(auth_database_path=tmp_path / "accounts.sqlite3")
    payload = {
        "name": "Traveler",
        "place": "Chennai",
        "date_of_birth": "2000-01-02",
        "gender": "woman",
        "identifier": "+919876543210",
        "password": "a-strong-password",
    }

    with api_client(settings) as client:
        assert client.post("/api/auth/signup", json=payload).status_code == 201
        duplicate = client.post("/api/auth/signup", json=payload)
        assert duplicate.status_code == 409
        incorrect_password = client.post(
            "/api/auth/login",
            json={
                "identifier": "9876543210",
                "password": "wrong-password",
            },
        )
        assert incorrect_password.status_code == 401


def test_places_search_explains_missing_geoapify_key() -> None:
    with api_client(Settings(geoapify_api_key="")) as client:
        response = client.get(
            "/api/places/search",
            params={"destination": "Udaipur, India"},
        )

    assert response.status_code == 503
    assert "GEOAPIFY_API_KEY" in response.json()["detail"]


def test_places_search_maps_geoapify_results_to_api_contract() -> None:
    async def geoapify_handler(request: httpx.Request) -> httpx.Response:
        if request.url.host == "en.wikipedia.org":
            return httpx.Response(
                200,
                json={
                    "query": {
                        "geosearch": [
                            {
                                "pageid": 123,
                                "title": "Lake Pichola",
                                "lat": 24.572,
                                "lon": 73.678,
                                "dist": 420,
                            }
                        ]
                    }
                },
            )
        assert request.url.params["apiKey"] == "geo-test-key"
        if request.url.path == "/v1/geocode/search":
            if request.url.params["text"] == "Taj Mahal":
                assert request.url.params["filter"] == "countrycode:in"
                assert request.url.params["format"] == "json"
                return httpx.Response(
                    200,
                    json={
                        "results": [
                            {
                                "place_id": "geo-discovery",
                                "name": "Taj Mahal",
                                "formatted": "Taj Mahal, Agra, India",
                                "lat": 27.175,
                                "lon": 78.042,
                                "result_type": "amenity",
                            }
                        ]
                    },
                )
            return httpx.Response(
                200,
                json={
                    "results": [
                        {
                            "place_id": "geo-udaipur",
                            "name": "Udaipur",
                            "formatted": "Udaipur, Rajasthan, India",
                            "lat": 24.5854,
                            "lon": 73.7125,
                        }
                    ]
                },
            )

        assert request.url.path == "/v2/places"
        categories = request.url.params["categories"]
        if "accommodation.hotel" in categories:
            feature = geoapify_feature(
                "geo-hotel", "Example Hotel", categories=["accommodation.hotel"]
            )
        elif "tourism.attraction" in categories:
            assert "natural" in categories
            assert "leisure.park" in categories
            feature = geoapify_feature(
                "geo-attraction",
                "City Palace",
                categories=["tourism.attraction"],
            )
        elif "public_transport" in categories:
            feature = geoapify_feature(
                "geo-bus-stop",
                "Udaipur Bus Station",
                categories=["public_transport.station"],
            )
        else:
            feature = geoapify_feature(
                "geo-cafe", "Lake Cafe", categories=["catering.cafe"]
            )
        assert request.url.params["filter"].startswith("circle:73.7125,24.5854,")
        return httpx.Response(200, json={"features": [feature]})

    with api_client(geo_settings(), geoapify_handler) as client:
        response = client.get(
            "/api/places/search",
            params={
                "destination": "Udaipur, India",
                "radius_km": 25,
                "india_query": "Taj Mahal",
            },
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["destination"]["location"] == {
        "latitude": 24.5854,
        "longitude": 73.7125,
    }
    assert payload["radius_km"] == 25
    assert payload["nearby"]["attractions"][0]["name"] == "Lake Pichola"
    assert "City Palace" in [
        place["name"] for place in payload["nearby"]["attractions"]
    ]
    assert payload["nearby"]["transport"][0]["name"] == "Udaipur Bus Station"
    assert payload["nearby"]["transport"][0]["rating"] is None
    assert payload["nearby"]["hotels"][0]["place_id"] == "geo-hotel"
    assert payload["nearby"]["rest_stops"][0]["map_uri"].startswith(
        "https://www.openstreetmap.org/"
    )
    assert "GOOGLE_MAPS_API_KEY" in payload["restaurant_data_note"]
    assert payload["india_discovery"][0]["name"] == "Taj Mahal"
    assert payload["lesser_known_places"] == []
    assert "does not provide review counts" in payload["lesser_known_rule"]


def test_places_search_enriches_and_deduplicates_restaurants_with_google() -> None:
    async def hybrid_handler(request: httpx.Request) -> httpx.Response:
        if request.url.host == "en.wikipedia.org":
            return httpx.Response(
                200,
                json={"query": {"geosearch": []}},
            )
        if request.url.host == "api.geoapify.com":
            if request.url.path == "/v1/geocode/search":
                return httpx.Response(
                    200,
                    json={
                        "results": [
                            {
                                "name": "Udaipur",
                                "formatted": "Udaipur, Rajasthan, India",
                                "lat": 24.5854,
                                "lon": 73.7125,
                            }
                        ]
                    },
                )
            categories = request.url.params["categories"]
            if "catering.cafe" in categories:
                feature = geoapify_feature(
                    "geo-lake-cafe",
                    "Lake Cafe",
                    categories=["catering.cafe"],
                    latitude=24.586,
                    longitude=73.713,
                )
            elif "accommodation.hotel" in categories:
                feature = geoapify_feature(
                    "geo-hotel",
                    "Example Hotel",
                    categories=["accommodation.hotel"],
                )
            else:
                feature = geoapify_feature(
                    "geo-bus-stop",
                    "City Bus Stop",
                    categories=["public_transport.station"],
                )
            return httpx.Response(200, json={"features": [feature]})

        assert request.url.path.endswith("places:searchNearby")
        assert request.headers["X-Goog-Api-Key"] == "google-test-key"
        field_mask = request.headers["X-Goog-FieldMask"]
        assert "places.rating" in field_mask
        assert "places.userRatingCount" in field_mask
        assert "places.regularOpeningHours.weekdayDescriptions" in field_mask
        assert json.loads(request.content)["includedTypes"] == ["restaurant", "cafe"]
        return httpx.Response(
            200,
            json={
                "places": [
                    {
                        "id": "google-lake-cafe",
                        "displayName": {"text": "Lake Cafe"},
                        "formattedAddress": "Lake Road, Udaipur, India",
                        "rating": 4.6,
                        "userRatingCount": 230,
                        "priceLevel": "PRICE_LEVEL_MODERATE",
                        "googleMapsUri": "https://maps.google.com/?q=google-lake-cafe",
                        "websiteUri": "https://example.com/cafe",
                        "nationalPhoneNumber": "+91 1234567890",
                        "location": {
                            "latitude": 24.5861,
                            "longitude": 73.7131,
                        },
                        "regularOpeningHours": {
                            "weekdayDescriptions": [
                                "Monday: 9:00 AM–8:00 PM",
                                "Tuesday: 9:00 AM–8:00 PM",
                            ]
                        },
                        "servesVegetarianFood": True,
                        "servesDinner": True,
                        "dineIn": True,
                        "types": ["cafe", "restaurant", "food"],
                    }
                ]
            },
        )

    with api_client(
        geo_settings(google_maps_api_key="google-test-key"),
        hybrid_handler,
    ) as client:
        response = client.get(
            "/api/places/search",
            params={
                "destination": "Udaipur, India",
                "include_india_discovery": "false",
            },
        )

    assert response.status_code == 200
    payload = response.json()
    restaurants = [
        place
        for place in payload["nearby"]["rest_stops"]
        if "catering.cafe" in place["types"] or "cafe" in place["types"]
    ]
    assert len(restaurants) == 1
    restaurant = restaurants[0]
    assert restaurant["place_id"] == "google-lake-cafe"
    assert restaurant["rating"] == 4.6
    assert restaurant["user_rating_count"] == 230
    assert restaurant["price_level"] == "PRICE_LEVEL_MODERATE"
    assert restaurant["opening_hours"] == (
        "Monday: 9:00 AM–8:00 PM\nTuesday: 9:00 AM–8:00 PM"
    )
    assert restaurant["dining_features"] == [
        "Vegetarian options",
        "Dinner",
        "Dine-in",
    ]
    assert "from Google Places" in payload["restaurant_data_note"]


def test_mood_recommendations_use_selected_geoapify_categories() -> None:
    async def geoapify_handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/v1/geocode/search":
            assert request.url.params["text"] == "Hampi, India"
            return httpx.Response(
                200,
                json={
                    "results": [
                        {
                            "place_id": "hampi-center",
                            "name": "Hampi",
                            "formatted": "Hampi, Karnataka, India",
                            "lat": 15.335,
                            "lon": 76.46,
                        }
                    ]
                },
            )

        assert request.url.path == "/v2/places"
        categories = set(request.url.params["categories"].split(","))
        assert categories == {
            "tourism",
            "entertainment.museum",
            "catering.restaurant",
            "catering.cafe",
        }
        return httpx.Response(
            200,
            json={
                "features": [
                    geoapify_feature(
                        "hampi-temple",
                        "Virupaksha Temple",
                        categories=["tourism.sights"],
                        latitude=15.335,
                        longitude=76.46,
                    )
                ]
            },
        )

    with api_client(geo_settings(), geoapify_handler) as client:
        response = client.get(
            "/api/places/recommendations",
            params=[
                ("destination", "Hampi, India"),
                ("radius_km", "25"),
                ("mood", "Culture"),
                ("mood", "Foodie"),
            ],
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["destination"]["name"] == "Hampi"
    assert payload["radius_km"] == 25
    assert payload["mood_places"][0]["name"] == "Virupaksha Temple"
    assert payload["mood_places"][0]["location"] == {
        "latitude": 15.335,
        "longitude": 76.46,
    }


def test_places_search_omits_results_without_display_names() -> None:
    async def geoapify_handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/v1/geocode/search":
            if request.url.params["text"] == "Taj Mahal":
                return httpx.Response(
                    200,
                    json={
                        "results": [
                            {
                                "place_id": "geo-discovery",
                                "name": "Taj Mahal",
                                "formatted": "Taj Mahal, Agra, India",
                                "lat": 27.175,
                                "lon": 78.042,
                            },
                            {
                                "place_id": "unnamed-discovery",
                                "lat": 27.16,
                                "lon": 78.03,
                            },
                        ]
                    },
                )
            return httpx.Response(
                200,
                json={
                    "results": [
                        {
                            "place_id": "geo-udaipur",
                            "name": "Udaipur",
                            "formatted": "Udaipur, Rajasthan, India",
                            "lat": 24.5854,
                            "lon": 73.7125,
                        }
                    ]
                },
            )
        return httpx.Response(
            200,
            json={
                "features": [
                    geoapify_feature("named-place", "Named place"),
                    {
                        "type": "Feature",
                        "geometry": {
                            "type": "Point",
                            "coordinates": [73.711, 24.581],
                        },
                        "properties": {
                            "place_id": "unnamed-place",
                            "categories": ["tourism.attraction"],
                        },
                    },
                ]
            },
        )

    with api_client(geo_settings(), geoapify_handler) as client:
        response = client.get(
            "/api/places/search",
            params={"destination": "Udaipur, India"},
        )

    assert response.status_code == 200
    payload = response.json()
    assert all(
        len(places) == 1
        for places in (
            payload["nearby"]["transport"],
            payload["nearby"]["rest_stops"],
            payload["nearby"]["hotels"],
            payload["nearby"]["attractions"],
            payload["india_discovery"],
        )
    )
    assert all(
        place["name"] != "Unnamed place"
        for group in (
            payload["nearby"]["transport"],
            payload["nearby"]["rest_stops"],
            payload["nearby"]["hotels"],
            payload["nearby"]["attractions"],
            payload["india_discovery"],
        )
        for place in group
    )


def test_regional_places_search_samples_across_the_selected_radius() -> None:
    async def regional_handler(request: httpx.Request) -> httpx.Response:
        if request.url.host == "en.wikipedia.org":
            return httpx.Response(200, json={"query": {"geosearch": []}})
        if request.url.path == "/v1/geocode/search":
            return httpx.Response(
                200,
                json={
                    "results": [
                        {
                            "name": "Chennai",
                            "formatted": "Chennai, Tamil Nadu, India",
                            "lat": 13.0837,
                            "lon": 80.2702,
                        }
                    ]
                },
            )
        categories = request.url.params["categories"]
        if "tourism.attraction" not in categories:
            return httpx.Response(200, json={"features": []})
        circle = request.url.params["filter"].split(":", 1)[1].split(",")
        longitude = float(circle[0])
        latitude = float(circle[1])
        feature = geoapify_feature(
            f"regional-{latitude:.4f}-{longitude:.4f}",
            f"Regional attraction {latitude:.4f} {longitude:.4f}",
            categories=["tourism.attraction"],
            latitude=latitude,
            longitude=longitude,
        )
        return httpx.Response(200, json={"features": [feature]})

    with api_client(geo_settings(), regional_handler) as client:
        response = client.get(
            "/api/places/search",
            params={
                "destination": "Chennai, India",
                "radius_km": 50,
                "include_india_discovery": "false",
            },
        )

    assert response.status_code == 200
    attractions = response.json()["nearby"]["attractions"]
    assert len(attractions) == 9
    assert max(place["distance_meters"] for place in attractions) > 20_000
    assert all(place["distance_meters"] <= 50_000 for place in attractions)


def test_places_search_rejects_radius_over_limit() -> None:
    with api_client(geo_settings()) as client:
        response = client.get(
            "/api/places/search",
            params={"destination": "Udaipur", "radius_km": 101},
        )

    assert response.status_code == 422


def test_geoapify_details_are_enriched_with_google_ratings_and_reviews() -> None:
    async def hybrid_handler(request: httpx.Request) -> httpx.Response:
        if request.url.host == "api.geoapify.com":
            assert request.url.path == "/v2/place-details"
            assert request.url.params["id"] == "geo-hotel"
            return httpx.Response(
                200,
                json={
                    "features": [
                        geoapify_feature(
                            "geo-hotel",
                            "Example Heritage Hotel",
                            categories=["accommodation.hotel"],
                        )
                    ]
                },
            )
        if request.url.path.endswith("places:searchText"):
            assert json.loads(request.content)["textQuery"].startswith(
                "Example Heritage Hotel"
            )
            return httpx.Response(
                200,
                json={
                    "places": [
                        {
                            "id": "ChIJhotel",
                            "displayName": {"text": "Example Heritage Hotel"},
                        }
                    ]
                },
            )
        assert request.url.path.endswith("/places/ChIJhotel")
        return httpx.Response(
            200,
            json={
                "id": "ChIJhotel",
                "displayName": {"text": "Example Heritage Hotel"},
                "rating": 4.7,
                "userRatingCount": 150,
                "googleMapsUri": "https://maps.google.com/?q=ChIJhotel",
                "reviews": [
                    {
                        "rating": 5,
                        "text": {"text": "Helpful staff."},
                        "authorAttribution": {"displayName": "Traveler"},
                        "relativePublishTimeDescription": "a month ago",
                    }
                ],
            },
        )

    settings = geo_settings(google_maps_api_key="google-test-key")
    with api_client(settings, hybrid_handler) as client:
        response = client.get("/api/places/geo-hotel")

    assert response.status_code == 200
    payload = response.json()
    assert payload["place_id"] == "geo-hotel"
    assert payload["rating"] == 4.7
    assert payload["user_rating_count"] == 150
    assert payload["google_maps_uri"] == "https://maps.google.com/?q=ChIJhotel"
    assert payload["reviews"][0]["text"] == "Helpful staff."
    assert payload["menu_url"] is None
    assert payload["google_enrichment_error"] is None


def test_geoapify_details_work_without_optional_google_enrichment() -> None:
    async def geoapify_handler(_request: httpx.Request) -> httpx.Response:
        del _request
        return httpx.Response(
            200,
            json={
                "features": [
                    geoapify_feature(
                        "geo-hotel",
                        "Example Hotel",
                        categories=["accommodation.hotel"],
                    )
                ]
            },
        )

    with api_client(geo_settings(), geoapify_handler) as client:
        response = client.get("/api/places/geo-hotel")

    assert response.status_code == 200
    payload = response.json()
    assert payload["rating"] is None
    assert payload["reviews"] == []
    assert "GOOGLE_MAPS_API_KEY" in payload["google_enrichment_error"]


def test_geoapify_errors_redact_api_key() -> None:
    async def invalid_key_handler(request: httpx.Request) -> httpx.Response:
        del request
        return httpx.Response(401, json={"message": "Invalid key: geo-test-key"})

    with api_client(geo_settings(), invalid_key_handler) as client:
        response = client.get(
            "/api/places/search",
            params={"destination": "Udaipur"},
        )

    assert response.status_code == 502
    assert "geo-test-key" not in response.text
    assert "[redacted]" in response.text


def test_chat_uses_configured_qwen_model() -> None:
    async def ollama_handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/api/chat"
        body = json.loads(request.content)
        assert body["model"] == "qwen2.5:3b"
        assert body["stream"] is False
        assert body["options"]["num_predict"] == 512
        assert "properties" in body["format"]
        assert body["format"]["properties"]["place_indices"]["items"]["enum"] == [
            0
        ]
        assert body["messages"][0]["role"] == "system"
        assert '"index": 0' in body["messages"][1]["content"]
        assert '"distance_meters": 420' in body["messages"][1]["content"]
        assert '"opening_hours": "Listed hours"' in body["messages"][1]["content"]
        return httpx.Response(
            200,
            json={
                "message": {
                    "content": json.dumps(
                        {
                            "mode": "local_listings",
                            "place_indices": [0],
                            "general_advice": "",
                        }
                    )
                }
            },
        )

    with api_client(Settings(ollama_model="qwen2.5:3b"), ollama_handler) as client:
        response = client.post(
            "/api/chat",
            json={
                "message": "Suggest a hotel",
                "destination": "Udaipur",
                "context": [
                    {
                        "name": "Example Hotel",
                        "category": "hotel",
                        "rating": 4.5,
                        "distance_meters": 420,
                        "opening_hours": "Listed hours",
                        "types": ["accommodation.hotel"],
                    }
                ],
            },
        )

    assert response.status_code == 200
    result = response.json()
    assert result["reply"].startswith(
        "Absolutely—let’s make this a useful shortlist for your Udaipur trip."
    )
    assert (
        "1. Example Hotel is listed as a hotel; about 420 m from the destination"
        in result["reply"]
    )
    assert "the listing shows a rating of 4.5" in result["reply"]
    assert "listed hours are Listed hours" in result["reply"]
    assert "check the attached map" in result["reply"]
    assert result["model"] == "qwen2.5:3b"
    assert result["recommended_places"][0]["name"] == "Example Hotel"


def test_chat_returns_general_guidance_without_generic_prefix() -> None:
    async def ollama_handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        assert "format" in body
        assert body["format"]["properties"]["place_indices"]["maxItems"] == 0
        assert body["format"]["properties"]["general_advice"]["minLength"] == 80
        return httpx.Response(
            200,
            json={
                "message": {
                    "content": json.dumps(
                        {
                            "mode": "general_advice",
                            "place_indices": [],
                            "general_advice": (
                                "Keep an indoor activity in reserve if the "
                                "forecast changes."
                            ),
                        }
                    )
                }
            },
        )

    with api_client(Settings(ollama_model="qwen2.5:3b"), ollama_handler) as client:
        response = client.post(
            "/api/chat",
            json={
                "message": "What if it rains on day two?",
                "destination": "Udaipur",
            },
        )

    assert response.status_code == 200
    assert response.json()["reply"] == (
        "Keep an indoor activity in reserve if the forecast changes."
    )


def test_chat_attaches_places_named_in_a_one_day_plan() -> None:
    async def ollama_handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        assert body["format"]["properties"]["place_indices"]["items"]["enum"] == [
            0,
            1,
        ]
        assert body["format"]["properties"]["general_advice"]["maxLength"] == 1200
        assert body["format"]["properties"]["general_advice"]["minLength"] == 80
        assert "Morning" in body["messages"][0]["content"]
        return httpx.Response(
            200,
            json={
                "message": {
                    "content": json.dumps(
                        {
                            "mode": "general_advice",
                            "place_indices": [0, 1],
                            "general_advice": (
                                "For a rewarding Chennai day, keep the pace relaxed. "
                                "Morning — Start at Fort St George. "
                                "Afternoon — Take in Marina Beach. "
                                "Check current hours before setting out."
                            ),
                        }
                    )
                }
            },
        )

    with api_client(Settings(), ollama_handler) as client:
        response = client.post(
            "/api/chat",
            json={
                "message": "Suggest a one-day plan in Chennai",
                "destination": "Chennai",
                "context": [
                    {
                        "place_id": "fort-st-george",
                        "name": "Fort St George",
                        "category": "tourist attraction",
                        "types": ["tourism.attraction"],
                    },
                    {
                        "place_id": "marina-beach",
                        "name": "Marina Beach",
                        "category": "beach",
                        "types": ["natural.beach"],
                    },
                ],
            },
        )

    assert response.status_code == 200
    result = response.json()
    assert result["reply"].startswith("Great choice—let’s give Chennai")
    assert "Morning —" in result["reply"]
    assert "Afternoon —" in result["reply"]
    assert "Evening —" in result["reply"]
    assert "historical landmark" not in result["reply"]
    assert [
        place["name"] for place in result["recommended_places"]
    ] == ["Fort St George", "Marina Beach"]


def test_chat_only_receives_listings_matching_the_question() -> None:
    async def ollama_handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        candidate_json = body["messages"][1]["content"]
        assert "City Palace" in candidate_json
        assert "Example Hotel" not in candidate_json
        assert "Jagdish Temple Road" not in candidate_json
        assert body["format"]["properties"]["place_indices"]["items"]["enum"] == [
            0
        ]
        return httpx.Response(
            200,
            json={
                "message": {
                    "content": json.dumps(
                        {
                            "mode": "local_listings",
                            "place_indices": [0],
                            "general_advice": "",
                        }
                    )
                }
            },
        )

    with api_client(Settings(), ollama_handler) as client:
        response = client.post(
            "/api/chat",
            json={
                "message": "What hidden spots should I visit?",
                "destination": "Udaipur",
                "context": [
                    {
                        "name": "Example Hotel",
                        "category": "hotel",
                        "types": ["accommodation.hotel"],
                    },
                    {
                        "name": "City Palace",
                        "place_id": "city-palace-id",
                        "category": "attraction",
                        "location": {"latitude": 24.576, "longitude": 73.683},
                        "types": ["tourism.attraction"],
                    },
                    {
                        "name": "Jagdish Temple Road",
                        "place_id": "jagdish-road-id",
                        "category": "attraction",
                        "types": ["tourism.sights"],
                    },
                ],
            },
        )

    assert response.status_code == 200
    assert "City Palace" in response.json()["reply"]
    assert "Example Hotel" not in response.json()["reply"]
    assert response.json()["recommended_places"][0]["place_id"] == "city-palace-id"


def test_chat_returns_a_one_day_plan_when_ollama_is_offline() -> None:
    async def offline_handler(_request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("offline", request=_request)

    with api_client(Settings(), offline_handler) as client:
        response = client.post(
            "/api/chat",
            json={
                "message": "Suggest a best one day plan in Chennai",
                "destination": "Chennai",
                "context": [
                    {
                        "name": "Fort St George",
                        "category": "tourist attraction",
                        "address": "Rajaji Salai",
                        "types": ["tourism.attraction"],
                    },
                    {
                        "name": "Marina Beach",
                        "category": "park",
                        "address": "Kamarajar Promenade",
                        "types": ["natural.beach", "leisure.park"],
                    },
                    {
                        "name": "Murugan Idli Shop",
                        "category": "restaurant",
                        "types": ["catering.restaurant"],
                    },
                ],
            },
        )

    assert response.status_code == 200
    reply = response.json()["reply"]
    assert "Great choice" in reply
    assert "a day that feels considered, not rushed" in reply
    assert "Morning —" in reply
    assert "Afternoon —" in reply
    assert "Evening —" in reply
    assert "Fort St George" in reply
    assert "Marina Beach" in reply
    assert "Murugan Idli Shop" in reply
    assert [
        place["name"] for place in response.json()["recommended_places"]
    ] == ["Fort St George", "Marina Beach", "Murugan Idli Shop"]


def test_chat_uses_grounded_itinerary_when_model_returns_empty_advice() -> None:
    async def ollama_handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        assert body["format"]["properties"]["general_advice"]["minLength"] == 80
        return httpx.Response(
            200,
            json={
                "message": {
                    "content": json.dumps(
                        {
                            "mode": "general_advice",
                            "place_indices": [0, 1],
                            "general_advice": "",
                        }
                    )
                }
            },
        )

    with api_client(Settings(), ollama_handler) as client:
        response = client.post(
            "/api/chat",
            json={
                "message": "Suggest a one-day plan in Chennai",
                "destination": "Chennai",
                "context": [
                    {
                        "name": "Fort St George",
                        "category": "tourist attraction",
                        "types": ["tourism.attraction"],
                    },
                    {
                        "name": "Marina Beach",
                        "category": "nature area",
                        "types": ["natural.beach"],
                    },
                ],
            },
        )

    assert response.status_code == 200
    result = response.json()
    assert "Morning —" in result["reply"]
    assert "Afternoon —" in result["reply"]
    assert [
        place["name"] for place in result["recommended_places"]
    ] == ["Fort St George", "Marina Beach"]


def test_chat_handles_a_place_question_without_matching_listings() -> None:
    async def ollama_handler(_request: httpx.Request) -> httpx.Response:
        raise AssertionError("Ollama should not rank an empty candidate list.")

    with api_client(Settings(), ollama_handler) as client:
        response = client.post(
            "/api/chat",
            json={
                "message": "Suggest a few peaceful activities in Udaipur",
                "destination": "Udaipur",
                "context": [],
            },
        )

    assert response.status_code == 200
    assert "matching quiet or nature-based activity" in response.json()["reply"]


def test_chat_rejects_unknown_place_indices() -> None:
    async def ollama_handler(_request: httpx.Request) -> httpx.Response:
        del _request
        return httpx.Response(
            200,
            json={
                "message": {
                    "content": json.dumps(
                        {
                            "mode": "local_listings",
                            "place_indices": [1],
                            "general_advice": "",
                        }
                    )
                }
            },
        )

    with api_client(Settings(), ollama_handler) as client:
        response = client.post(
            "/api/chat",
            json={
                "message": "Suggest a hotel",
                "destination": "Udaipur",
                "context": [
                    {
                        "name": "Example Hotel",
                        "category": "hotel",
                        "types": ["accommodation.hotel"],
                    }
                ],
            },
        )

    assert response.status_code == 502
    assert "unknown place recommendation" in response.json()["detail"]


def test_chat_reports_ollama_unavailable() -> None:
    async def offline_handler(_request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("offline", request=_request)

    with api_client(Settings(), offline_handler) as client:
        response = client.post(
            "/api/chat",
            json={"message": "Suggest a stop", "destination": "Manali"},
        )

    assert response.status_code == 503
    assert "Could not reach Ollama" in response.json()["detail"]


def test_chat_rejects_blank_message() -> None:
    with api_client(Settings()) as client:
        response = client.post(
            "/api/chat",
            json={"message": "  ", "destination": "Manali"},
        )

    assert response.status_code == 422


def test_trip_plan_uses_configured_model_and_returns_complete_itinerary() -> None:
    async def ollama_handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/api/chat"
        body = json.loads(request.content)
        assert body["model"] == "qwen2.5:3b"
        assert body["stream"] is False
        assert set(body["format"]["properties"]) == {"days", "practical_tips"}
        assert body["format"]["properties"]["days"]["minItems"] == 3
        assert body["format"]["properties"]["days"]["maxItems"] == 3
        day_schema = body["format"]["$defs"]["ItineraryDayDraft"]["properties"]
        assert day_schema["activities"]["minItems"] == 2
        assert day_schema["activities"]["maxItems"] == 2
        assert body["options"]["num_predict"] >= 3 * 200
        details = json.loads(body["messages"][1]["content"])
        assert details == {
            "origin": "New Delhi",
            "destination": "Udaipur",
            "duration_days": 3,
            "travelers": 2,
            "budget_inr": 35000,
            "start_date": "2027-01-18",
            "preferences": ["Culture", "Foodie"],
        }
        itinerary = itinerary_draft_payload(3)
        return httpx.Response(
            200,
            json={
                "message": {
                    "content": json.dumps(
                        {
                            "days": itinerary["days"],
                            "practical_tips": itinerary["practical_tips"],
                        }
                    )
                }
            },
        )

    with api_client(Settings(ollama_model="qwen2.5:3b"), ollama_handler) as client:
        response = client.post(
            "/api/trips/plan",
            json={
                "origin": "New Delhi",
                "destination": "Udaipur",
                "duration_days": 3,
                "travelers": 2,
                "budget_inr": 35000,
                "start_date": "2027-01-18",
                "preferences": ["Culture", "Foodie"],
            },
        )

    assert response.status_code == 200
    result = response.json()
    assert result["model"] == "qwen2.5:3b"
    assert result["itinerary"]["title"] == "3-Day Trip to Udaipur"
    assert result["itinerary"]["overview"] == (
        "A 3-day first draft for 2 travelers, from New Delhi to Udaipur."
    )
    assert [day["day"] for day in result["itinerary"]["days"]] == [1, 2, 3]
    assert len(result["itinerary"]["days"][0]["activities"]) == 2
    activity = result["itinerary"]["days"][0]["activities"][0]
    assert "flexible pace" in activity["description"]
    assert "Culture, Foodie" in activity["why_it_fits"]
    assert "₹35,000" in result["itinerary"]["budget_guidance"]
    assert "Intercity travel is not scheduled" in result["itinerary"]["verification_note"]


def test_trip_plan_rejects_incomplete_itinerary() -> None:
    async def ollama_handler(_request: httpx.Request) -> httpx.Response:
        del _request
        itinerary = itinerary_draft_payload(2)
        return httpx.Response(
            200,
            json={
                "message": {
                    "content": json.dumps(
                        {
                            "days": itinerary["days"],
                            "practical_tips": itinerary["practical_tips"],
                        }
                    )
                }
            },
        )

    with api_client(Settings(), ollama_handler) as client:
        response = client.post(
            "/api/trips/plan",
            json={
                "origin": "New Delhi",
                "destination": "Udaipur",
                "duration_days": 3,
                "travelers": 2,
                "budget_inr": 35000,
            },
        )

    assert response.status_code == 502
    assert "incomplete itinerary" in response.json()["detail"]


def test_trip_plan_rejects_malformed_ollama_message() -> None:
    async def ollama_handler(_request: httpx.Request) -> httpx.Response:
        del _request
        return httpx.Response(200, json={"message": "unexpected response shape"})

    with api_client(Settings(), ollama_handler) as client:
        response = client.post(
            "/api/trips/plan",
            json={
                "origin": "New Delhi",
                "destination": "Udaipur",
                "duration_days": 1,
                "travelers": 2,
                "budget_inr": 35000,
            },
        )

    assert response.status_code == 502
    assert "empty or invalid itinerary" in response.json()["detail"]


def test_trip_plan_validates_requested_duration() -> None:
    with api_client(Settings()) as client:
        response = client.post(
            "/api/trips/plan",
            json={
                "origin": "New Delhi",
                "destination": "Udaipur",
                "duration_days": 15,
                "travelers": 2,
                "budget_inr": 35000,
            },
        )

    assert response.status_code == 422


def test_trip_route_returns_geoapify_driving_geometry() -> None:
    async def geoapify_handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/v1/geocode/search":
            text = request.url.params["text"]
            if text == "Delhi, India":
                if request.url.params.get("filter") == "countrycode:in":
                    name, latitude, longitude, country_code = (
                        "Delhi",
                        28.6,
                        77.2,
                        "in",
                    )
                else:
                    name, latitude, longitude, country_code = (
                        "Delhi",
                        32.4576,
                        -91.4932,
                        "us",
                    )
            else:
                name, latitude, longitude, country_code = (
                    "Agra",
                    27.17,
                    78.04,
                    "in",
                )
            return httpx.Response(
                200,
                json={
                    "results": [
                        {
                            "name": name,
                            "formatted": f"{name}, India",
                            "lat": latitude,
                            "lon": longitude,
                            "country_code": country_code,
                        }
                    ]
                },
            )

        assert request.url.path == "/v1/routing"
        assert request.url.params["mode"] == "drive"
        assert request.url.params["waypoints"] == "28.6,77.2|27.17,78.04"
        return httpx.Response(
            200,
            json={
                "features": [
                    {
                        "geometry": {
                            "type": "MultiLineString",
                            "coordinates": [
                                [[77.2, 28.6], [77.5, 28.3]],
                                [[77.5, 28.3], [78.04, 27.17]],
                            ],
                        }
                    }
                ]
            },
        )

    with api_client(geo_settings(), geoapify_handler) as client:
        response = client.get(
            "/api/trips/route",
            params={
                "origin": "Delhi, India",
                "destination": "Agra, India",
            },
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["origin"]["name"] == "Delhi"
    assert payload["destination"]["name"] == "Agra"
    assert payload["geometry"] == [
        [
            {"latitude": 28.6, "longitude": 77.2},
            {"latitude": 28.3, "longitude": 77.5},
        ],
        [
            {"latitude": 28.3, "longitude": 77.5},
            {"latitude": 27.17, "longitude": 78.04},
        ],
    ]


def test_trip_route_limits_geometry_points_and_preserves_endpoints() -> None:
    async def geoapify_handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/v1/geocode/search":
            return httpx.Response(
                200,
                json={
                    "results": [
                        {
                            "name": request.url.params["text"],
                            "formatted": f"{request.url.params['text']}, India",
                            "lat": 24.0,
                            "lon": 73.0,
                        }
                    ]
                },
            )

        assert request.url.path == "/v1/routing"
        points = [[73.0 + index / 2500, 24.0 + index / 2500] for index in range(2501)]
        return httpx.Response(
            200,
            json={
                "features": [
                    {
                        "geometry": {
                            "type": "LineString",
                            "coordinates": points,
                        }
                    }
                ]
            },
        )

    with api_client(geo_settings(), geoapify_handler) as client:
        response = client.get(
            "/api/trips/route",
            params={"origin": "Origin, India", "destination": "Destination, India"},
        )

    assert response.status_code == 200
    points = response.json()["geometry"][0]
    assert len(points) == 2_000
    assert points[0] == {"latitude": 24.0, "longitude": 73.0}
    assert points[-1] == {"latitude": 25.0, "longitude": 74.0}
