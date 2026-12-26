"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { destinationSlug } from "@/lib/travel-data";

export function LocationSearch() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const destination = query.trim();
    if (!destination) return;
    router.push(
      `/locations/${destinationSlug(destination)}?q=${encodeURIComponent(destination)}`,
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#e9eaf2] bg-white/80 p-3 shadow-[0_10px_28px_rgba(40,42,78,0.04)] sm:flex-row sm:items-center"
    >
      <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-[#f1efff] text-[#6a5fe0] sm:flex">
        <Search size={17} />
      </span>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label="Search a destination"
        placeholder="Search anywhere in India — try Ooty, Goa, or Dharamshala"
        className="h-11 min-w-0 flex-1 rounded-xl border border-[#e9e9f1] bg-white px-3.5 text-[12px] text-[#34364e] outline-none transition placeholder:text-[#a0a2b1] focus:border-[#c9c4ff] focus:ring-2 focus:ring-[#7166ed]/10 sm:border-0 sm:bg-transparent sm:px-1 sm:focus:ring-0"
      />
      <button
        type="submit"
        disabled={!query.trim()}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#7166ed] to-[#564bd6] px-5 text-[11px] font-bold text-white shadow-[0_8px_18px_rgba(96,83,225,0.18)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(96,83,225,0.25)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        Explore destination <ArrowRight size={14} />
      </button>
    </form>
  );
}
