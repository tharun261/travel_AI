"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, CircleHelp } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useTranslation } from "@/lib/translations";

const questions = [
  {
    question: "How do I save a trip?",
    answer:
      "Generate an itinerary and it will appear in My Trips on this device.",
  },
  {
    question: "How do I change my language?",
    answer:
      "Choose English, Hindi, or Tamil in your account. The interface updates immediately.",
  },
  {
    question: "How do I get help planning?",
    answer:
      "Open the AI Assistant and ask about places, routes, or travel ideas.",
  },
];

export default function HelpPage() {
  const { t } = useTranslation();

  return (
    <main className="ambient-background min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-[820px] px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
        <Link
          href="/account"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#657267] hover:text-[#355e4d]"
        >
          <ArrowLeft size={15} /> {t("Back to account")}
        </Link>
        <section className="mt-6 rounded-[26px] border border-[#e5e8e1] bg-white p-6 shadow-[0_16px_45px_rgba(43,55,43,0.07)] sm:p-9">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-[#edf2e9] text-[#355e4d]">
            <CircleHelp size={22} />
          </span>
          <p className="section-eyebrow mt-6">{t("TRAVELMATE SUPPORT")}</p>
          <h1 className="mt-2 text-[34px] font-semibold tracking-[-0.05em] text-[#28352d]">
            {t("Help center")}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#657267]">
            {t("Get help with planning and using TravelMate.")}
          </p>

          <h2 className="mt-8 text-lg font-semibold text-[#303b32]">
            {t("Frequently asked questions")}
          </h2>
          <div className="mt-3 divide-y divide-[#eceee9] rounded-2xl border border-[#e5e8e1]">
            {questions.map(({ question, answer }) => (
              <details key={question} className="group px-4 py-4 sm:px-5">
                <summary className="cursor-pointer list-none pr-6 text-sm font-semibold text-[#303b32] marker:hidden">
                  {t(question)}
                </summary>
                <p className="mt-2 text-sm leading-6 text-[#657267]">
                  {t(answer)}
                </p>
              </details>
            ))}
          </div>

          <div className="mt-6 rounded-2xl bg-[#f7f9f5] p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div>
              <h2 className="text-sm font-semibold text-[#303b32]">
                {t("Need more help?")}
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#657267]">
                {t("Open the AI Assistant and ask about places, routes, or travel ideas.")}
              </p>
            </div>
            <Link
              href="/assistant"
              className="mt-4 inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#355e4d] px-4 text-xs font-semibold text-white transition hover:bg-[#294b3d] sm:mt-0"
            >
              {t("Open the AI travel assistant")}
              <ArrowRight size={14} />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
