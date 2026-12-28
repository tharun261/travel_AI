import type { TripPlanRequest, TripPlanResponse } from "@/lib/backend-api";

const STORAGE_KEY = "travelmate.saved-trips";

export type SavedTrip = {
  id: string;
  saved_at: string;
  request: TripPlanRequest;
  response: TripPlanResponse;
};

function isSavedTrip(value: unknown): value is SavedTrip {
  if (typeof value !== "object" || value === null) return false;
  const trip = value as Partial<SavedTrip>;
  return (
    typeof trip.id === "string" &&
    typeof trip.saved_at === "string" &&
    typeof trip.request === "object" &&
    trip.request !== null &&
    typeof trip.response === "object" &&
    trip.response !== null &&
    typeof trip.response.itinerary === "object" &&
    trip.response.itinerary !== null
  );
}

export function readSavedTrips(): SavedTrip[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  return Array.isArray(parsed) ? parsed.filter(isSavedTrip) : [];
}

export function saveTrip(trip: SavedTrip): void {
  const trips = readSavedTrips();
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([trip, ...trips.filter((item) => item.id !== trip.id)]),
  );
}

export function removeSavedTrip(id: string): void {
  const trips = readSavedTrips();
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(trips.filter((trip) => trip.id !== id)),
  );
}
