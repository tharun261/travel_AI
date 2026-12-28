import { Suspense } from "react";
import { LocationExplorer } from "@/components/location-explorer";
import { getLocationContentForRoute } from "@/lib/location-content";
import { destinationSlug } from "@/lib/travel-data";

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="ambient-background min-h-screen p-8">
          <div className="mx-auto h-80 max-w-[1200px] animate-pulse rounded-[28px] bg-white/70" />
        </main>
      }
    >
      <AssistantPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AssistantPageContent({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string }>;
}) {
  const { destination: query } = await searchParams;
  const destination = query?.trim() || "Udaipur";
  const location = getLocationContentForRoute(
    destinationSlug(destination) || "udaipur",
    destination,
  );
  const searchQuery = destination.includes(",")
    ? destination
    : `${destination}, India`;
  return <LocationExplorer location={location} searchQuery={searchQuery} />;
}
