"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { useTranslation } from "@/lib/translations";

export function LocationSearch() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const router = useRouter();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const searchText = query.trim();
    if (!searchText) return;
    router.push(`/assistant?destination=${encodeURIComponent(searchText)}`);
  }

  return (
    <div className="mb-5">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 rounded-2xl border border-[#e9eaf2] bg-white/80 p-3 shadow-[0_10px_28px_rgba(40,42,78,0.04)] sm:flex-row sm:items-center"
      >
        <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-[#f1efff] text-[#6a5fe0] sm:flex">
          <Search size={17} />
        </span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t("Search any destination")}
          placeholder={t("Try Jaipur, India or Paris, France")}
          className="h-11 min-w-0 flex-1 rounded-xl border border-[#e8e5dc] bg-white px-3.5 text-[12px] text-[#343f36] outline-none transition placeholder:text-[#969d94] focus:border-[#c4d2be] focus:ring-2 focus:ring-[#56745d]/10 sm:border-0 sm:bg-transparent sm:px-1 sm:focus:ring-0"
        />
        <button
          type="submit"
          disabled={!query.trim()}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#355e4d] px-5 text-[11px] font-bold text-white shadow-[0_8px_18px_rgba(53,94,77,0.18)] transition hover:-translate-y-0.5 hover:bg-[#294b3d] hover:shadow-[0_12px_24px_rgba(53,94,77,0.25)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t("Explore destination")} <ArrowRight size={14} />
        </button>
      </form>
      <p className="mt-2 px-1 text-[10px] leading-5 text-[#85889b]">
        {t("Search any city, landmark, park, or region worldwide. Include the country to narrow results. Live coverage varies by area.")}
      </p>
    </div>
  );
}
