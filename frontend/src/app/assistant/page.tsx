import { Suspense } from "react";
import { TravelAssistant } from "@/components/travel-assistant";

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
  const destination = query?.trim() ?? "";
  return <TravelAssistant key={destination} initialDestination={destination} />;
}
