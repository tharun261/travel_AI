import { Suspense } from "react";
import { notFound } from "next/navigation";
import { LocationExplorer } from "@/components/location-explorer";
import { getLocationContentForRoute } from "@/lib/location-content";
import { destinations, destinationSlug } from "@/lib/travel-data";

export function generateStaticParams() {
  return destinations.map(({ name }) => ({ slug: destinationSlug(name) }));
}

export default function LocationPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="ambient-background min-h-screen p-8">
          <div className="mx-auto h-80 max-w-[1200px] animate-pulse rounded-[28px] bg-white/70" />
        </main>
      }
    >
      <LocationPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function LocationPageContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ slug }, { q }] = await Promise.all([params, searchParams]);
  const location = getLocationContentForRoute(slug, q);

  if (!location.destination.name) notFound();
  return <LocationExplorer location={location} searchQuery={q} />;
}
