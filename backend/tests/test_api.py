import asyncio
import json
from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


@contextmanager
def api_client(
    settings: Settings,
    handler: Any | None = None,
) -> Iterator[TestClient]:
    client = httpx.AsyncClient(transport=httpx.MockTransport(handler)) if handler else None
    application = create_app(settings=settings, http_client=client)
    try:
        with TestClient(application) as test_client:
            yield test_client
    finally:
        if client is not None:
            asyncio.run(client.aclose())


def google_place(
    place_id: str,
    name: str,
    *,
    rating: float = 4.5,
    review_count: int = 120,
    latitude: float = 24.581,
    longitude: float = 73.711,
) -> dict[str, Any]:
    return {
        "id": place_id,
        "displayName": {"text": name},
        "formattedAddress": f"{name}, Rajasthan, India",
        "rating": rating,
        "userRatingCount": review_count,
        "googleMapsUri": f"https://maps.google.com/?q={place_id}",
        "websiteUri": "https://example.com",
        "location": {"latitude": latitude, "longitude": longitude},
        "types": ["tourist_attraction"],
    }


def test_health_does_not_expose_google_key() -> None:
    settings = Settings(
        google_maps_api_key="private-test-key",
        ollama_model="qwen2.5:3b",
    )
    with api_client(settings) as client:
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "integrations": {
            "google_places_configured": True,
            "ollama_model": "qwen2.5:3b",
            "ollama_base_url": "http://127.0.0.1:11434",
        },
    }
    assert "private-test-key" not in response.text


def test_places_search_explains_missing_google_key() -> None:
    with api_client(Settings(google_maps_api_key="")) as client:
        response = client.get(
            "/api/places/search",
            params={"destination": "Udaipur, India"},
        )

    assert response.status_code == 503
    assert "GOOGLE_MAPS_API_KEY" in response.json()["detail"]


def test_places_search_returns_nearby_and_lesser_known_results() -> None:
    async def google_handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        if request.url.path.endswith("places:searchText"):
            if body["textQuery"] == "Udaipur, India":
                return httpx.Response(
                    200,
                    json={
                        "places": [
                            {
                                "id": "destination",
                                "displayName": {"text": "Udaipur"},
                                "formattedAddress": "Udaipur, Rajasthan, India",
                                "location": {
                                    "latitude": 24.5854,
                                    "longitude": 73.7125,
                                },
                            }
                        ]
                    },
                )
            return httpx.Response(
                200,
                json={
                    "places": [
                        google_place("quiet-place", "Quiet place", review_count=120),
                        google_place(
                            "popular-place",
                            "Popular place",
                            review_count=5000,
                        ),
                    ]
                },
            )

        body_types = body["includedTypes"]
        return httpx.Response(
            200,
            json={"places": [google_place(f"near-{body_types[0]}", body_types[0])]},
        )

    settings = Settings(google_maps_api_key="test-key")
    with api_client(settings, google_handler) as client:
        response = client.get(
            "/api/places/search",
            params={
                "destination": "Udaipur, India",
                "radius_km": 25,
                "india_query": "hidden places",
                "include_india_discovery": "true",
            },
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["radius_km"] == 25
    assert payload["nearby"]["transport"][0]["name"] == "bus_station"
    assert payload["nearby"]["hotels"][0]["name"] == "lodging"
    assert payload["india_discovery"][1]["name"] == "Popular place"
    assert [item["name"] for item in payload["lesser_known_places"]] == [
        "Quiet place"
    ]
    assert "not an official" in payload["lesser_known_rule"]


def test_places_search_rejects_radius_over_google_limit() -> None:
    with api_client(Settings(google_maps_api_key="test-key")) as client:
        response = client.get(
            "/api/places/search",
            params={"destination": "Udaipur", "radius_km": 51},
        )

    assert response.status_code == 422


def test_place_details_return_reviews_and_official_site() -> None:
    async def google_handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path.endswith("/places/ChIJhotel")
        return httpx.Response(
            200,
            json={
                **google_place("ChIJhotel", "Example Hotel"),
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

    with api_client(Settings(google_maps_api_key="test-key"), google_handler) as client:
        response = client.get("/api/places/ChIJhotel")

    assert response.status_code == 200
    payload = response.json()
    assert payload["name"] == "Example Hotel"
    assert payload["website_uri"] == "https://example.com/"
    assert payload["menu_url"] is None
    assert payload["reviews"][0]["text"] == "Helpful staff."


def test_chat_uses_configured_qwen_model() -> None:
    async def ollama_handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/api/chat"
        body = json.loads(request.content)
        assert body["model"] == "qwen2.5:3b"
        assert body["stream"] is False
        assert body["messages"][0]["role"] == "system"
        return httpx.Response(
            200,
            json={"message": {"content": "Check the official site for current menus."}},
        )

    settings = Settings(ollama_model="qwen2.5:3b")
    with api_client(settings, ollama_handler) as client:
        response = client.post(
            "/api/chat",
            json={
                "message": "Is a menu available?",
                "destination": "Udaipur",
                "context": [{"name": "Example Hotel", "rating": 4.5}],
            },
        )

    assert response.status_code == 200
    assert response.json() == {
        "reply": "Check the official site for current menus.",
        "model": "qwen2.5:3b",
    }


def test_chat_reports_ollama_unavailable() -> None:
    async def offline_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("offline", request=request)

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
