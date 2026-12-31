from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class Coordinates(BaseModel):
    latitude: float
    longitude: float


class PlaceReview(BaseModel):
    rating: int | None = None
    text: str | None = None
    author_name: str | None = None
    relative_time: str | None = None


class Place(BaseModel):
    model_config = ConfigDict(extra="ignore")

    place_id: str
    name: str
    address: str | None = None
    rating: float | None = None
    user_rating_count: int | None = None
    price_level: str | None = None
    map_uri: HttpUrl | None = None
    google_maps_uri: HttpUrl | None = None
    website_uri: HttpUrl | None = None
    national_phone_number: str | None = None
    location: Coordinates | None = None
    types: list[str] = Field(default_factory=list)
    distance_meters: int | None = None
    editorial_summary: str | None = None
    opening_hours: str | None = None
    dining_features: list[str] = Field(default_factory=list)
    reviews: list[PlaceReview] = Field(default_factory=list)


class DestinationCenter(BaseModel):
    name: str
    address: str | None = None
    location: Coordinates
    country_code: str | None = Field(default=None, exclude=True)


class TripRouteResponse(BaseModel):
    origin: DestinationCenter
    destination: DestinationCenter
    geometry: list[list[Coordinates]]


class NearbyPlaces(BaseModel):
    attractions: list[Place] = Field(default_factory=list)
    transport: list[Place] = Field(default_factory=list)
    rest_stops: list[Place] = Field(default_factory=list)
    hotels: list[Place] = Field(default_factory=list)


class PlaceSearchResponse(BaseModel):
    destination: DestinationCenter
    radius_km: float
    nearby: NearbyPlaces
    restaurant_data_note: str | None = None
    india_discovery: list[Place] = Field(default_factory=list)
    lesser_known_places: list[Place] = Field(default_factory=list)
    lesser_known_rule: str


class MoodPlaceSearchResponse(BaseModel):
    destination: DestinationCenter
    radius_km: float
    mood_places: list[Place] = Field(default_factory=list)


class ChatContextPlace(BaseModel):
    place_id: str | None = None
    name: str
    category: str | None = None
    address: str | None = None
    rating: float | None = None
    user_rating_count: int | None = None
    website_uri: HttpUrl | None = None
    google_maps_uri: HttpUrl | None = None
    map_uri: HttpUrl | None = None
    national_phone_number: str | None = None
    location: Coordinates | None = None
    price_level: str | None = None
    editorial_summary: str | None = None
    dining_features: list[str] = Field(default_factory=list)
    types: list[str] = Field(default_factory=list, max_length=12)
    distance_meters: int | None = Field(default=None, ge=0)
    opening_hours: str | None = None


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    destination: str = Field(min_length=1, max_length=160)
    context: list[ChatContextPlace] = Field(default_factory=list, max_length=50)


class ChatResponse(BaseModel):
    reply: str
    model: str
    recommended_places: list[ChatContextPlace] = Field(default_factory=list)


class ChatDecision(BaseModel):
    model_config = ConfigDict(extra="forbid")

    mode: Literal["local_listings", "general_advice"]
    place_indices: list[int] = Field(max_length=3)
    general_advice: str = Field(max_length=1200)


class TripPlanRequest(BaseModel):
    origin: str = Field(min_length=2, max_length=160)
    destination: str = Field(min_length=2, max_length=160)
    duration_days: int = Field(ge=1, le=14)
    travelers: int = Field(ge=1, le=8)
    budget_inr: int = Field(ge=1, le=100_000_000)
    start_date: date | None = None
    preferences: list[str] = Field(default_factory=list, max_length=6)


class ItineraryActivity(BaseModel):
    model_config = ConfigDict(extra="forbid")

    time_of_day: Literal["Morning", "Afternoon", "Evening"]
    name: str = Field(min_length=2, max_length=120)
    area: str = Field(min_length=2, max_length=120)
    description: str = Field(min_length=8, max_length=500)
    why_it_fits: str = Field(min_length=8, max_length=300)


class ItineraryDay(BaseModel):
    model_config = ConfigDict(extra="forbid")

    day: int = Field(ge=1, le=14)
    title: str = Field(min_length=2, max_length=120)
    overview: str = Field(min_length=8, max_length=400)
    activities: list[ItineraryActivity] = Field(min_length=2, max_length=4)


class GeneratedItinerary(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=2, max_length=120)
    overview: str = Field(min_length=8, max_length=500)
    days: list[ItineraryDay] = Field(min_length=1, max_length=14)
    budget_guidance: str = Field(min_length=8, max_length=500)
    practical_tips: list[str] = Field(min_length=2, max_length=6)
    verification_note: str = Field(min_length=8, max_length=300)


class ItineraryActivityDraft(BaseModel):
    model_config = ConfigDict(extra="forbid")

    time_of_day: Literal["Morning", "Afternoon", "Evening"]
    name: str = Field(min_length=2, max_length=90)
    area: str = Field(min_length=2, max_length=70)


class ItineraryDayDraft(BaseModel):
    model_config = ConfigDict(extra="forbid")

    day: int = Field(ge=1, le=14)
    title: str = Field(min_length=2, max_length=80)
    overview: str = Field(min_length=8, max_length=140)
    activities: list[ItineraryActivityDraft] = Field(min_length=2, max_length=2)


class GeneratedItineraryDraft(BaseModel):
    model_config = ConfigDict(extra="forbid")

    days: list[ItineraryDayDraft] = Field(min_length=1, max_length=14)
    practical_tips: list[str] = Field(min_length=2, max_length=3)


class TripPlanResponse(BaseModel):
    itinerary: GeneratedItinerary
    model: str


class PlaceDetails(Place):
    menu_url: HttpUrl | None = None
    menu_note: str = (
        "Geoapify does not provide a reliable structured hotel menu. "
        "Use the official website to confirm menus."
    )
    google_enrichment_error: str | None = None
