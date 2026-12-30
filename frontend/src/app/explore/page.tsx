import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { LocationSearch } from "@/components/location-search";
import { Card, CardContent } from "@/components/ui/card";
import { destinations, destinationSlug } from "@/lib/travel-data";

const indiaSearchSuggestions = [
  "Hampi, Karnataka",
  "Jaipur, Rajasthan",
  "Varanasi, Uttar Pradesh",
  "Goa",
  "Ooty, Tamil Nadu",
  "Ajanta Caves, Maharashtra",
  "Kaziranga National Park, Assam",
  "Ziro Valley, Arunachal Pradesh",
];

export default function ExplorePage() {
  return (
    <main className="ambient-background min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-9 sm:px-8 sm:pt-12">
        <p className="section-eyebrow">DISCOVER THE WORLD</p>
        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-[32px] font-semibold tracking-[-0.05em] text-[#28352d] sm:text-[42px]">
              Explore destinations everywhere
            </h1>
            <p className="mt-2 max-w-[620px] text-[13px] leading-6 text-[#777f76]">
              Search for any city, landmark, temple, national park, or region.
              Open a destination to see live nearby places, a map, and the
              travel assistant. Coverage depends on available Geoapify and
              OpenStreetMap data.
            </p>
          </div>
          <Link
            href="/plan"
            className="inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-[#355e4d] px-4 text-[11px] font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#294b3d]"
          >
            Start planning <ArrowRight size={14} />
          </Link>
        </div>

        <div className="mt-7">
          <LocationSearch />
        </div>

        <section className="mb-7" aria-labelledby="popular-india-searches">
          <h2
            id="popular-india-searches"
            className="mb-3 text-[11px] font-semibold text-[#646b62]"
          >
            Popular searches across India
          </h2>
          <div className="flex flex-wrap gap-2">
            {indiaSearchSuggestions.map((place) => {
              const destination = /(?:,\s*)?india$/i.test(place)
                ? place
                : `${place}, India`;
              return (
                <Link
                  key={place}
                  href={`/assistant?destination=${encodeURIComponent(destination)}`}
                  className="rounded-full border border-[#e7e5dd] bg-white/80 px-3 py-2 text-[10px] font-medium text-[#646b62] transition hover:border-[#cbd9c7] hover:bg-[#f5f8f2] hover:text-[#355e4d]"
                >
                  {place}
                </Link>
              );
            })}
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {destinations
            .filter((place) => place.country.endsWith(", India"))
            .map((place) => (
            <Card
              key={place.name}
              className="destination-card group overflow-hidden rounded-[22px] border-[#e9e6de] bg-white/95 transition duration-300 hover:-translate-y-1 hover:border-[#cbd9c7] hover:shadow-[0_16px_36px_rgba(53,78,58,0.12)]"
            >
              <Link
                href={`/locations/${destinationSlug(place.name)}`}
                className="block"
                aria-label={`Explore ${place.name}`}
              >
                <div className="relative h-[225px] overflow-hidden">
                  <div
                    className="destination-photo absolute inset-0"
                    style={{ backgroundImage: `url("${place.image}")` }}
                    role="img"
                    aria-label={`Scenic view of ${place.name}`}
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-[#19271f]/75 via-transparent to-black/5" />
                  <span className="absolute left-4 top-4 rounded-full border border-white/35 bg-white/20 px-3 py-1.5 text-[9px] font-bold tracking-[0.12em] text-white backdrop-blur-md">
                    {place.tag}
                  </span>
                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                    <div>
                      <p className="text-[10px] text-white/80">{place.country}</p>
                      <h2 className="mt-1 text-[26px] font-semibold tracking-[-0.04em]">
                        {place.name}
                      </h2>
                    </div>
                    <span className="mb-1 flex size-9 items-center justify-center rounded-full bg-white/20 backdrop-blur transition group-hover:translate-x-1 group-hover:bg-white/30">
                      <ArrowUpRight size={17} />
                    </span>
                  </div>
                </div>
              </Link>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <p className="text-[11px] leading-5 text-[#777f76]">
                  {place.description}
                </p>
                <MapPin size={16} className="shrink-0 text-[#65806a]" />
              </CardContent>
            </Card>
            ))}
        </div>
      </div>
    </main>
  );
}
