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
    transport: PlaceSummary[];
    rest_stops: PlaceSummary[];
    hotels: PlaceSummary[];
  };
  india_discovery: PlaceSummary[];
  lesser_known_places: PlaceSummary[];
  lesser_known_rule: string;
};

export type ChatApiResponse = {
  reply: string;
  model: string;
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
