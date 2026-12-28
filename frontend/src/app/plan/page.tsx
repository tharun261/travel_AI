import { Suspense } from "react";
import { TravelMateDashboard } from "@/components/travelmate-dashboard";

export default function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="ambient-background min-h-screen p-8">
          <div className="mx-auto h-80 max-w-[1000px] animate-pulse rounded-[28px] bg-white/70" />
        </main>
      }
    >
      <PlanPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PlanPageContent({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string }>;
}) {
  const { destination } = await searchParams;
  return (
    <TravelMateDashboard
      key={destination?.trim() || "Udaipur"}
      view="planner"
      initialDestination={destination?.trim() || "Udaipur"}
    />
  );
}
