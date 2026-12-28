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
    reviews: list[PlaceReview] = Field(default_factory=list)


class DestinationCenter(BaseModel):
    name: str
    address: str | None = None
    location: Coordinates


class NearbyPlaces(BaseModel):
    transport: list[Place] = Field(default_factory=list)
    rest_stops: list[Place] = Field(default_factory=list)
    hotels: list[Place] = Field(default_factory=list)


class PlaceSearchResponse(BaseModel):
    destination: DestinationCenter
    radius_km: float
    nearby: NearbyPlaces
    india_discovery: list[Place] = Field(default_factory=list)
    lesser_known_places: list[Place] = Field(default_factory=list)
    lesser_known_rule: str


class ChatContextPlace(BaseModel):
    name: str
    category: str | None = None
    address: str | None = None
    rating: float | None = None
    user_rating_count: int | None = None
    website_uri: HttpUrl | None = None


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    destination: str = Field(min_length=1, max_length=160)
    context: list[ChatContextPlace] = Field(default_factory=list, max_length=20)


class ChatResponse(BaseModel):
    reply: str
    model: str


class PlaceDetails(Place):
    menu_url: HttpUrl | None = None
    menu_note: str = (
        "Geoapify does not provide a reliable structured hotel menu. "
        "Use the official website to confirm menus."
    )
    google_enrichment_error: str | None = None
