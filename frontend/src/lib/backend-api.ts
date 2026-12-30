export type PlaceSummary = {
  place_id: string;
  name: string;
  address: string | null;
  rating: number | null;
  user_rating_count: number | null;
  price_level: string | null;
  map_uri: string | null;
  google_maps_uri: string | null;
  website_uri: string | null;
  national_phone_number: string | null;
  location: { latitude: number; longitude: number } | null;
  types: string[];
  distance_meters: number | null;
  editorial_summary: string | null;
  opening_hours: string | null;
  dining_features?: string[] | null;
};

export type PlaceDetails = PlaceSummary & {
  reviews: Array<{
    rating: number | null;
    text: string | null;
    author_name: string | null;
    relative_time: string | null;
  }>;
  menu_url: string | null;
  menu_note: string;
  google_enrichment_error: string | null;
};

export type PlaceSearchResponse = {
  destination: {
    name: string;
    address: string | null;
    location: { latitude: number; longitude: number };
  };
  radius_km: number;
  nearby: {
    attractions: PlaceSummary[];
    transport: PlaceSummary[];
    rest_stops: PlaceSummary[];
    hotels: PlaceSummary[];
  };
  restaurant_data_note: string | null;
  india_discovery: PlaceSummary[];
  lesser_known_places: PlaceSummary[];
  lesser_known_rule: string;
};

export type MoodPlaceSearchResponse = {
  destination: PlaceSearchResponse["destination"];
  radius_km: number;
  mood_places: PlaceSummary[];
};

export type ChatApiResponse = {
  reply: string;
  model: string;
  recommended_places: ChatRecommendation[];
};

export type ChatRecommendation = {
  place_id: string | null;
  name: string;
  category: string | null;
  address: string | null;
  rating: number | null;
  user_rating_count: number | null;
  website_uri: string | null;
  google_maps_uri: string | null;
  map_uri: string | null;
  national_phone_number: string | null;
  location: { latitude: number; longitude: number } | null;
  price_level: string | null;
  editorial_summary: string | null;
  dining_features: string[];
  types: string[];
  distance_meters: number | null;
  opening_hours: string | null;
};

export type TripPlanRequest = {
  origin: string;
  destination: string;
  duration_days: number;
  travelers: number;
  budget_inr: number;
  start_date: string | null;
  preferences: string[];
};

export type ItineraryActivity = {
  time_of_day: "Morning" | "Afternoon" | "Evening";
  name: string;
  area: string;
  description: string;
  why_it_fits: string;
};

export type ItineraryDay = {
  day: number;
  title: string;
  overview: string;
  activities: ItineraryActivity[];
};

export type GeneratedItinerary = {
  title: string;
  overview: string;
  days: ItineraryDay[];
  budget_guidance: string;
  practical_tips: string[];
  verification_note: string;
};

export type TripPlanResponse = {
  itinerary: GeneratedItinerary;
  model: string;
};

export type TripRouteResponse = {
  origin: PlaceSearchResponse["destination"];
  destination: PlaceSearchResponse["destination"];
  geometry: Array<Array<{ latitude: number; longitude: number }>>;
};

const backendUrl = (
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export async function requestBackend<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${backendUrl}${path}`, init);
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(
        `Cannot reach the TravelMate backend at ${backendUrl}. Start FastAPI and check NEXT_PUBLIC_BACKEND_URL.`,
        { cause: error },
      );
    }
    throw new Error(`Cannot reach the TravelMate backend at ${backendUrl}.`);
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      typeof payload === "object" &&
      payload !== null &&
      "detail" in payload &&
      typeof payload.detail === "string"
        ? payload.detail
        : `Backend request failed with HTTP ${response.status}.`;
    throw new Error(detail);
  }
  return payload as T;
}
