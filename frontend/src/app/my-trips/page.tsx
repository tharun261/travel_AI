"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Trash2, Users } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { readSavedTrips, removeSavedTrip, type SavedTrip } from "@/lib/trip-storage";

export default function MyTripsPage() {
  const [trips, setTrips] = useState<SavedTrip[]>([]);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setTrips(readSavedTrips());
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function deleteTrip(id: string) {
    try {
      removeSavedTrip(id);
      setTrips((current) => current.filter((trip) => trip.id !== id));
      setStorageError(null);
    } catch {
      setStorageError("This trip could not be removed from this browser.");
    }
  }

  return (
    <main className="ambient-background min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-[1000px] px-5 pb-16 pt-9 sm:px-8 sm:pt-12">
        <p className="section-eyebrow">YOUR TRAVEL NOTES</p>
        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-[32px] font-semibold tracking-[-0.05em] text-[#28352d] sm:text-[42px]">
              My Trips
            </h1>
            <p className="mt-2 max-w-[620px] text-[13px] leading-6 text-[#777f76]">
              Itineraries you’ve generated are saved in this browser so you can
              come back to them later.
            </p>
          </div>
          <Link
            href="/plan"
            className="inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-[#355e4d] px-4 text-[11px] font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#294b3d]"
          >
            Plan another trip <ArrowRight size={14} />
          </Link>
        </div>

        {storageError && (
          <p
            className="mt-5 rounded-xl border border-[#ecd8d2] bg-[#fff9f6] px-4 py-3 text-[11px] text-[#9a5147]"
            role="alert"
          >
            {storageError}
          </p>
        )}

        {trips.length === 0 ? (
          <section className="mt-8 rounded-[24px] border border-[#e7e5dd] bg-white/85 px-6 py-12 text-center shadow-[0_12px_34px_rgba(43,55,43,0.05)]">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#edf2e9] text-[#56745d]">
              <MapPin size={22} />
            </span>
            <h2 className="mt-4 text-[17px] font-semibold text-[#303b32]">
              Your next trip starts here
            </h2>
            <p className="mx-auto mt-2 max-w-[400px] text-[12px] leading-5 text-[#777f76]">
              Generate a personalized plan and it will be saved here on this
              device.
            </p>
            <Link
              href="/plan"
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#355e4d] px-4 text-[11px] font-semibold text-white transition hover:bg-[#294b3d]"
            >
              Start planning <ArrowRight size={14} />
            </Link>
          </section>
        ) : (
          <div className="mt-8 space-y-4">
            {trips.map((trip) => (
              <Card
                key={trip.id}
                className="overflow-hidden rounded-[22px] border-[#e7e5dd] bg-white/90 shadow-[0_12px_34px_rgba(43,55,43,0.05)]"
              >
                <CardContent className="p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <p className="section-eyebrow">
                        {trip.request.destination} · {trip.request.duration_days}{" "}
                        {trip.request.duration_days === 1 ? "DAY" : "DAYS"}
                      </p>
                      <h2 className="mt-1 text-[19px] font-semibold tracking-[-0.03em] text-[#303b32]">
                        {trip.response.itinerary.title}
                      </h2>
                      <p className="mt-2 max-w-[700px] text-[12px] leading-5 text-[#737b72]">
                        {trip.response.itinerary.overview}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[10px] font-medium text-[#68736a]">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={12} /> {trip.request.origin} to{" "}
                          {trip.request.destination}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users size={12} /> {trip.request.travelers}{" "}
                          {trip.request.travelers === 1 ? "traveler" : "travelers"}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={12} /> Budget cap ₹
                          {trip.request.budget_inr.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => deleteTrip(trip.id)}
                      aria-label={`Remove ${trip.request.destination} trip`}
                      className="h-9 w-fit shrink-0 rounded-lg border-[#e8dfd9] text-[#9a5147] hover:bg-[#fff7f4]"
                    >
                      <Trash2 size={14} /> Remove
                    </Button>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {trip.response.itinerary.days.map((day) => (
                      <article
                        key={`${trip.id}-${day.day}`}
                        className="rounded-xl border border-[#ecebe4] bg-[#fafaf7] p-3.5"
                      >
                        <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#718a68]">
                          Day {day.day}
                        </p>
                        <h3 className="mt-1 text-[12px] font-semibold text-[#3d463f]">
                          {day.title}
                        </h3>
                        <p className="mt-1 text-[10px] leading-4 text-[#777f76]">
                          {day.activities.map((activity) => activity.name).join(" · ")}
                        </p>
                      </article>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
