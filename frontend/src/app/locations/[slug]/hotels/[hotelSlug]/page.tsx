import { Suspense } from "react";
import { notFound } from "next/navigation";
import { HotelDetail } from "@/components/hotel-detail";
import {
  getHotelContent,
  getLocationContent,
  getLocationContentForRoute,
} from "@/lib/location-content";
import type { Hotel } from "@/lib/location-content";
import { destinations, destinationSlug } from "@/lib/travel-data";

export function generateStaticParams() {
  return destinations.flatMap(({ name }) => {
    const slug = destinationSlug(name);
    const location = getLocationContent(slug);
    return (
      location?.hotels.map((hotel) => ({ slug, hotelSlug: hotel.slug })) ?? []
    );
  });
}

export default function HotelPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; hotelSlug: string }>;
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
      <HotelPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function HotelPageContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; hotelSlug: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ slug, hotelSlug }, { q }] = await Promise.all([params, searchParams]);
  const content = getHotelContent(slug, hotelSlug);

  if (content) return <HotelDetail {...content} searchQuery={q} />;

  const location = getLocationContentForRoute(slug, q);
  if (!location.destination.name) notFound();

  const hotel: Hotel = {
    slug: hotelSlug,
    name: "Hotel listing",
    rating: "—",
    reviewCount: "Loading Google Places details",
    price: "Price unavailable",
    address: "Address unavailable",
    description: "Fetching the latest hotel information from Google Places.",
    amenities: [],
    menu: [],
  };
  return (
    <HotelDetail
      location={location}
      hotel={hotel}
      googlePlaceId={hotelSlug}
      searchQuery={q}
    />
  );
}
