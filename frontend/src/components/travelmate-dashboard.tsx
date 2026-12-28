"use client";

import { useState, type FormEvent } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import Link from "next/link";
import {
  ArrowDownUp,
  ArrowRight,
  ArrowUpRight,
  Bot,
  CalendarDays,
  Check,
  Clock3,
  Compass,
  Heart,
  LoaderCircle,
  MapPin,
  Menu,
  Plane,
  Sparkles,
  Sun,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  destinations,
  destinationSlug,
  features,
  sampleDays,
  tripPreferences,
} from "@/lib/travel-data";
import {
  requestBackend,
  type TripPlanResponse,
} from "@/lib/backend-api";
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
} from "@/components/scroll-motion";
import { LocationSearch } from "@/components/location-search";

const imageForTrip = destinations.find((place) => place.name === "Udaipur")?.image;

const budgetBreakdown: {
  label: string;
  amount: string;
  percent: number;
  color: string;
}[] = [
  { label: "Stay", amount: "₹13,000", percent: 40, color: "#718b70" },
  { label: "Getting around", amount: "₹6,500", percent: 20, color: "#94aa95" },
  { label: "Food & coffee", amount: "₹8,000", percent: 25, color: "#c89d6d" },
  { label: "Experiences", amount: "₹5,000", percent: 15, color: "#c98072" },
];

export function TravelMateDashboard() {
  const shouldReduceMotion = useReducedMotion();
  const [origin, setOrigin] = useState("New Delhi");
  const [destination, setDestination] = useState("Udaipur");
  const [duration, setDuration] = useState("3");
  const [travelers, setTravelers] = useState("2");
  const [budget, setBudget] = useState("35,000");
  const [preferences, setPreferences] = useState<string[]>([
    "Foodie",
    "Culture",
  ]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [tripDialogOpen, setTripDialogOpen] = useState(false);
  const [tripPlan, setTripPlan] = useState<TripPlanResponse | null>(null);
  const [tripError, setTripError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [savedDestinations, setSavedDestinations] = useState<string[]>([]);

  const formattedDate = selectedDate
    ? selectedDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Choose a date";
  const heroContainerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: shouldReduceMotion ? 0 : 0.15,
        staggerChildren: shouldReduceMotion ? 0 : 0.12,
      },
    },
  };
  const heroItemVariants: Variants = {
    hidden: {
      opacity: shouldReduceMotion ? 1 : 0,
      y: shouldReduceMotion ? 0 : 18,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" },
    },
  };
  const tripSummary: { icon: LucideIcon; value: string }[] = [
    {
      icon: CalendarDays,
      value: `${duration} ${duration === "1" ? "day" : "days"}`,
    },
    {
      icon: Users,
      value: `${travelers} ${travelers === "1" ? "traveler" : "travelers"}`,
    },
    { icon: Wallet, value: `₹${budget || "—"}` },
  ];
  const assistantDestination = destination.trim() || "Udaipur";
  const assistantSlug = destinationSlug(assistantDestination) || "custom";
  const assistantHref = `/locations/${assistantSlug}?q=${encodeURIComponent(
    assistantDestination,
  )}#ai-assistant`;

  function togglePreference(preference: string) {
    setPreferences((current) =>
      current.includes(preference)
        ? current.filter((item) => item !== preference)
        : [...current, preference],
    );
  }

  function toggleSaved(name: string) {
    setSavedDestinations((current) =>
      current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name],
    );
  }

  function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void generateTripPlan();
  }

  async function generateTripPlan() {
    if (isGenerating) return;
    setTripDialogOpen(true);
    setTripPlan(null);
    setTripError(null);
    if (!origin.trim() || !destination.trim()) {
      setTripError("Add both a starting point and a destination.");
      return;
    }
    const budgetInr = Number(budget.replace(/[^\d]/g, ""));
    if (!Number.isSafeInteger(budgetInr) || budgetInr < 1) {
      setTripError("Enter a budget greater than ₹0 to create your itinerary.");
      return;
    }

    setIsGenerating(true);
    try {
      const result = await requestBackend<TripPlanResponse>("/api/trips/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: origin.trim(),
          destination: destination.trim(),
          duration_days: Number(duration),
          travelers: Number(travelers),
          budget_inr: budgetInr,
          start_date: selectedDate
            ? `${selectedDate.getFullYear()}-${String(
                selectedDate.getMonth() + 1,
              ).padStart(2, "0")}-${String(selectedDate.getDate()).padStart(
                2,
                "0",
              )}`
            : null,
          preferences,
        }),
      });
      setTripPlan(result);
    } catch (error) {
      setTripError(
        error instanceof Error
          ? error.message
          : "Could not generate an itinerary. Please try again.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function swapLocations() {
    setOrigin(destination);
    setDestination(origin);
  }

  return (
    <main className="ambient-background min-h-screen overflow-hidden">
      <header className="sticky top-0 z-40 border-b border-white/60 bg-white/80 shadow-[0_8px_30px_rgba(36,39,79,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <a
            href="#home"
            className="flex items-center gap-2.5"
            aria-label="Travelmate AI home"
          >
            <span className="flex size-10 items-center justify-center rounded-[14px] bg-linear-to-br from-[#54765f] to-[#355e4d] text-white shadow-[0_8px_18px_rgba(53,94,77,0.24)]">
              <Compass size={21} strokeWidth={2.2} />
            </span>
            <span className="text-[16px] font-extrabold tracking-[-0.06em] text-[#26352c]">
              TRAVELMATE<span className="text-[#54765f]"> AI</span>
            </span>
          </a>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            <a className="nav-link nav-link-active" href="#home">
              Home
            </a>
            <a className="nav-link" href="#explore">
              Explore
            </a>
            <a className="nav-link" href="#my-trips">
              My Trips
            </a>
            <a className="nav-link" href="#ai-assistant">
              AI Assistant
            </a>
          </nav>

          <div className="hidden items-center gap-4 sm:flex">
            <span className="hidden text-[12px] font-medium text-[#777f76] lg:block">
              A little room for your next escape
            </span>
            <a
              href="#planner"
              className="rounded-full bg-[#355e4d] px-4 py-2.5 text-[11px] font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#294b3d]"
            >
              Start planning
            </a>
          </div>
          <Button
            className="size-10 rounded-xl md:hidden"
            variant="ghost"
            size="icon"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </Button>
        </div>
        {mobileMenuOpen && (
          <nav className="grid gap-1 border-t border-[#ececf3] bg-white px-5 py-3 md:hidden">
            {[
              ["Home", "#home"],
              ["Explore", "#explore"],
              ["My Trips", "#my-trips"],
              ["AI Assistant", "#ai-assistant"],
            ].map(([label, href]) => (
              <a
                key={label}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-[#565970] hover:bg-[#f5f4ff]"
                href={href}
                onClick={() => setMobileMenuOpen(false)}
              >
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <div className="mx-auto max-w-[1320px] px-5 pb-20 sm:px-8 lg:px-10">
        <section
          id="home"
          className="hero-photo relative mt-7 min-h-[348px] overflow-hidden rounded-[30px] px-7 py-9 text-white shadow-[0_22px_55px_rgba(38,60,46,0.18)] sm:px-10 sm:py-11 lg:mt-9 lg:min-h-[368px] lg:px-14"
        >
          <motion.div
            aria-hidden="true"
            className="hero-backdrop absolute inset-0"
            initial={
              shouldReduceMotion ? { scale: 1, y: 0 } : { scale: 1.06, y: 8 }
            }
            animate={{ scale: 1, y: 0 }}
            transition={{ duration: 1.15, ease: "easeOut" }}
          />
          <div className="absolute -right-12 -top-20 size-72 rounded-full border border-white/10" />
          <div className="absolute -right-1 top-5 size-52 rounded-full border border-white/10" />
          <motion.div
            className="relative z-10 max-w-[580px]"
            initial="hidden"
            animate="visible"
            variants={heroContainerVariants}
          >
            <motion.div variants={heroItemVariants}>
            <Badge className="mb-5 gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] text-white backdrop-blur-md hover:bg-white/10">
              <Sparkles size={12} />
              TRAVEL, AT YOUR OWN PACE
            </Badge>
            </motion.div>
            <motion.div variants={heroItemVariants}>
            <h1 className="max-w-[550px] text-[38px] leading-[1.08] font-semibold tracking-[-0.055em] sm:text-[48px] lg:text-[54px]">
              The world is big.
              <br />
              <span className="text-[#d7e3cf]">Your plans can be simple.</span>
            </h1>
            </motion.div>
            <motion.div variants={heroItemVariants}>
            <p className="mt-4 max-w-[420px] text-[14px] leading-6 text-white/75 sm:text-[15px]">
              Tell us what feels like you. We’ll take care of the little details
              that make a trip unforgettable.
            </p>
            </motion.div>
            <motion.div variants={heroItemVariants}>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#planner"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-[13px] font-bold text-[#355e4d] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#f1f5ed]"
              >
                Plan a trip <ArrowRight size={16} />
              </a>
              <span className="inline-flex items-center gap-2 text-[12px] font-medium text-white/70">
                <Compass size={14} className="text-white/75" />
                Thoughtful plans, with room to wander
              </span>
            </div>
            </motion.div>
          </motion.div>
          <div className="absolute bottom-7 right-8 hidden rounded-2xl border border-white/20 bg-white/10 px-4 py-3 shadow-xl backdrop-blur-lg lg:block">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-white/15">
                <Compass size={18} className="text-[#d7e3cf]" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-white/65">Take the scenic route</p>
                <p className="mt-0.5 text-[13px] font-semibold">Make room to wander</p>
              </div>
            </div>
          </div>
        </section>

        <section id="planner" className="relative z-20 -mt-7 px-0 sm:px-5 lg:px-10">
          <FadeIn>
          <Card className="glass-surface overflow-visible rounded-[24px] border bg-white/80">
            <CardHeader className="flex flex-row items-start justify-between gap-4 px-5 pb-1 pt-6 sm:px-8 sm:pt-7">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#edf2e9] text-[#52715b]">
                    <Sparkles size={16} />
                  </span>
                  <CardTitle className="text-[18px] font-bold tracking-[-0.035em] text-[#28352f] sm:text-[20px]">
                    Where to next?
                  </CardTitle>
                </div>
                <CardDescription className="ml-10 mt-1 text-[12px]">
                  Your trip, your way. We’ll figure out the rest.
                </CardDescription>
              </div>
              <Badge className="hidden rounded-full border border-[#dfe8dc] bg-[#f5f8f2] px-3 py-1.5 text-[10px] font-semibold text-[#59765f] sm:inline-flex">
                <Sparkles size={12} className="mr-1" /> Thoughtfully planned
              </Badge>
            </CardHeader>
            <CardContent className="px-5 pb-6 pt-5 sm:px-8 sm:pb-7">
              <form onSubmit={handleGenerate}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.25fr_1.25fr_1fr_0.85fr_1fr]">
                  <div className="planner-field">
                    <label htmlFor="origin" className="planner-label">
                      <span className="field-icon text-[#5b7863]">
                        <MapPin size={14} />
                      </span>
                      FROM
                    </label>
                    <Input
                      id="origin"
                      value={origin}
                      onChange={(event) => setOrigin(event.target.value)}
                      className="h-10 border-0 bg-transparent px-1 text-[13px] font-semibold text-[#292b44] shadow-none focus-visible:ring-0"
                      placeholder="Starting location"
                      required
                    />
                    <button
                      type="button"
                      onClick={swapLocations}
                      aria-label="Swap starting location and destination"
                      className="absolute -right-[22px] top-[35px] z-10 hidden size-8 items-center justify-center rounded-full border border-[#ececf3] bg-white text-[#777a91] shadow-sm transition hover:border-[#cbc7ff] hover:text-[#5c50de] lg:flex"
                    >
                      <ArrowDownUp size={14} />
                    </button>
                  </div>
                  <div className="planner-field">
                    <label htmlFor="destination" className="planner-label">
                      <span className="field-icon text-[#ee8c78]">
                        <MapPin size={14} />
                      </span>
                      TO
                    </label>
                    <Input
                      id="destination"
                      value={destination}
                      onChange={(event) => setDestination(event.target.value)}
                      className="h-10 border-0 bg-transparent px-1 text-[13px] font-semibold text-[#292b44] shadow-none focus-visible:ring-0"
                      placeholder="Where do you want to go?"
                      required
                    />
                  </div>
                  <div className="planner-field">
                    <label className="planner-label" htmlFor="duration">
                      <span className="field-icon text-[#e5a84f]">
                        <CalendarDays size={14} />
                      </span>
                      DURATION
                    </label>
                    <Select value={duration} onValueChange={(value) => value && setDuration(value)}>
                      <SelectTrigger
                        id="duration"
                        className="h-10 w-full border-0 bg-transparent px-1 text-[13px] font-semibold shadow-none focus-visible:ring-0"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5, 7, 10, 14].map((days) => (
                          <SelectItem key={days} value={String(days)}>
                            {days} {days === 1 ? "day" : "days"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="planner-field">
                    <label className="planner-label" htmlFor="travelers">
                      <span className="field-icon text-[#60a78d]">
                        <Users size={14} />
                      </span>
                      TRAVELERS
                    </label>
                    <Select value={travelers} onValueChange={(value) => value && setTravelers(value)}>
                      <SelectTrigger
                        id="travelers"
                        className="h-10 w-full border-0 bg-transparent px-1 text-[13px] font-semibold shadow-none focus-visible:ring-0"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5, 6, 8].map((count) => (
                          <SelectItem key={count} value={String(count)}>
                            {count} {count === 1 ? "traveler" : "travelers"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="planner-field">
                    <label htmlFor="budget" className="planner-label">
                      <span className="field-icon text-[#5b7863]">
                        <Wallet size={14} />
                      </span>
                      TOTAL BUDGET
                    </label>
                    <div className="flex h-10 items-center gap-1">
                      <span className="pl-1 text-[13px] font-bold text-[#888ba0]">₹</span>
                      <Input
                        id="budget"
                        inputMode="numeric"
                        value={budget}
                        onChange={(event) =>
                          setBudget(event.target.value.replace(/[^\d,]/g, ""))
                        }
                        className="h-10 border-0 bg-transparent px-1 text-[13px] font-semibold text-[#292b44] shadow-none focus-visible:ring-0"
                        placeholder="35,000"
                        aria-label="Total budget in Indian rupees"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-4 border-t border-[#f0f0f5] pt-5 lg:flex-row lg:items-end lg:justify-between">
                  <div className="min-w-0">
                    <p className="mb-2.5 text-[10px] font-bold tracking-[0.14em] text-[#9295a8]">
                      WHAT ARE YOU IN THE MOOD FOR?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {tripPreferences.map((preference) => {
                        const selected = preferences.includes(preference);
                        return (
                          <button
                            key={preference}
                            type="button"
                            onClick={() => togglePreference(preference)}
                            aria-pressed={selected}
                            className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(67,96,72,0.12)] ${
                              selected
                              ? "border-[#cbd9c7] bg-[#eff4eb] text-[#42614a]"
                              : "border-[#e8e5dc] bg-white text-[#777b76] hover:border-[#cbd9c7] hover:text-[#42614a]"
                            }`}
                          >
                            {selected && <Check size={11} className="mr-1 inline" />}
                            {preference}
                          </button>
                        );
                      })}
                      <Dialog open={calendarOpen} onOpenChange={setCalendarOpen}>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setCalendarOpen(true)}
                          className="h-[30px] rounded-full border-dashed border-[#dcdde8] px-3 text-[11px] font-medium text-[#777b90]"
                        >
                          <CalendarDays size={13} />
                          {formattedDate}
                        </Button>
                        <DialogContent className="w-auto max-w-[calc(100%-2rem)] rounded-2xl p-4 sm:max-w-[380px]">
                          <DialogHeader>
                            <DialogTitle>When would you like to go?</DialogTitle>
                            <DialogDescription>
                              Pick a start date for your trip.
                            </DialogDescription>
                          </DialogHeader>
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={(date) => {
                              setSelectedDate(date);
                              if (date) setCalendarOpen(false);
                            }}
                            className="mx-auto"
                          />
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                  <Button
                    type="submit"
                  disabled={isGenerating}
                  className="h-12 shrink-0 rounded-xl bg-[#355e4d] px-6 text-[13px] font-bold text-white shadow-[0_9px_20px_rgba(53,94,77,0.20)] transition hover:-translate-y-0.5 hover:bg-[#294b3d] hover:shadow-[0_12px_24px_rgba(53,94,77,0.27)] disabled:cursor-wait disabled:opacity-70"
                  >
                  {isGenerating ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Sparkles size={16} />
                  )}
                  {isGenerating ? "Planning your trip…" : "Generate my itinerary"}
                    <ArrowRight size={15} />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
          </FadeIn>
        </section>

        <section className="mt-14 sm:mt-[72px]" aria-labelledby="features-heading">
          <div className="mb-6 flex items-end justify-between gap-3">
            <div>
              <p className="section-eyebrow">A BETTER WAY TO GET AWAY</p>
              <h2 id="features-heading" className="section-title mt-2">
                Thoughtful travel, made easy
              </h2>
            </div>
            <span className="hidden items-center gap-1.5 pb-1 text-[11px] font-semibold text-[#777a90] sm:flex">
              Made for your kind of trip <Sparkles size={13} className="text-[#7569e8]" />
            </span>
          </div>
          <StaggerContainer className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {features.map(({ title, description, icon: Icon, tone }) => (
              <StaggerItem key={title} className="h-full">
                <Card className="group h-full rounded-[18px] border-[#e9e6de] bg-white/90 transition duration-300 hover:-translate-y-1.5 hover:border-[#c4d3bf] hover:shadow-[0_16px_36px_rgba(67,96,72,0.12)]">
                  <CardContent className="p-5">
                    <span className={`feature-icon feature-${tone}`}>
                      <Icon size={19} strokeWidth={1.9} />
                    </span>
                    <h3 className="mt-4 text-[13px] font-bold tracking-[-0.02em] text-[#2c2d45]">
                      {title}
                    </h3>
                    <p className="section-subtitle mt-1.5 text-[11px] text-[#85889b]">
                      {description}
                    </p>
                  </CardContent>
                </Card>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>

        <section id="my-trips" className="mt-14 scroll-mt-24 sm:mt-[72px]">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="section-eyebrow">A LITTLE INSPIRATION</p>
              <h2 className="section-title mt-2">Your next trip, taking shape</h2>
              <p className="section-subtitle mt-1.5 text-[12px] text-[#878a9e]">
                A sample route and budget for inspiration—not live availability or prices.
              </p>
            </div>
              <Badge className="w-fit rounded-full border border-[#dfe8dc] bg-white px-3 py-1.5 text-[10px] font-semibold text-[#59765f]">
                UDAIPUR · 3 DAYS
            </Badge>
          </div>
          <FadeIn>
          <Card className="overflow-hidden rounded-[24px] border-[#eeeff5] bg-white/90 shadow-[0_8px_28px_rgba(37,39,73,0.04)]">
            <div className="grid lg:grid-cols-[0.82fr_1.18fr]">
              <FadeIn direction="left" className="relative min-h-[230px] overflow-hidden lg:min-h-full">
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: imageForTrip
                      ? `url("${imageForTrip}")`
                      : undefined,
                  }}
                  role="img"
                  aria-label="A view of Udaipur's historic city and lake"
                />
                <div className="absolute inset-0 bg-linear-to-t from-[#18251f]/85 via-[#18251f]/10 to-transparent" />
                <Badge className="absolute left-5 top-5 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-md hover:bg-white/15">
                  <Sparkles size={12} className="mr-1" /> CURATED FOR YOU
                </Badge>
                <div className="absolute bottom-5 left-5 right-5 text-white sm:bottom-7 sm:left-7">
                  <div className="mb-2 flex items-center gap-2 text-[11px] font-medium text-white/75">
                    <MapPin size={13} /> 3 days · 2 travelers · Culture & food
                  </div>
                  <h3 className="text-[28px] font-semibold tracking-[-0.04em] sm:text-[32px]">
                    Udaipur, unhurried
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
                      Sample itinerary
                    </span>
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
                      Example budget · ₹32,500
                    </span>
                  </div>
                </div>
              </FadeIn>
              <FadeIn direction="right" className="p-5 sm:p-7 lg:p-8">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.14em] text-[#9093a5]">
                      YOUR TRIP, AT A GLANCE
                    </p>
                    <p className="mt-1 text-[13px] font-semibold text-[#2e3047]">
                      A good mix of seeing things & just being there.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    className="h-9 w-fit rounded-xl border-[#e5e2d9] px-3 text-[11px] font-semibold text-[#555f58] hover:border-[#cbd9c7] hover:bg-[#f5f8f2] hover:text-[#42614a]"
                    onClick={() => document.getElementById("planner")?.scrollIntoView({ behavior: "smooth" })}
                  >
                    <ArrowUpRight size={14} /> Make it yours
                  </Button>
                </div>
                <Separator className="my-5 bg-[#f0f0f5]" />
                <Tabs defaultValue="itinerary" className="gap-5">
                  <TabsList className="grid h-10 w-full grid-cols-4 rounded-xl bg-[#f5f5f9] p-1">
                    <TabsTrigger className="rounded-lg text-[11px]" value="itinerary">
                      Itinerary
                    </TabsTrigger>
                    <TabsTrigger className="rounded-lg text-[11px]" value="map">
                      Map
                    </TabsTrigger>
                    <TabsTrigger className="rounded-lg text-[11px]" value="budget">
                      Budget
                    </TabsTrigger>
                    <TabsTrigger className="rounded-lg text-[11px]" value="weather">
                      Weather
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="itinerary" className="mt-0">
                    <StaggerContainer className="space-y-0.5">
                      {sampleDays.map((day, index) => {
                        const Icon = day.icon;
                        return (
                          <StaggerItem key={day.day} className="relative flex gap-3 pb-4 last:pb-0">
                            {index < sampleDays.length - 1 && (
                              <span className="absolute left-[17px] top-10 h-[calc(100%-30px)] w-px bg-[#e9e9f2]" />
                            )}
                            <span className={`day-icon day-${day.color}`}>
                              <Icon size={15} />
                            </span>
                            <div className="min-w-0 flex-1 pt-0.5">
                              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                <span className="text-[9px] font-bold tracking-[0.13em] text-[#85889b]">
                                  {day.day}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#9698a9]">
                                  <Clock3 size={11} /> {day.time}
                                </span>
                              </div>
                              <h4 className="mt-1 text-[12px] font-bold text-[#303149]">
                                {day.title}
                              </h4>
                              <p className="mt-0.5 text-[10px] text-[#85889b]">
                                {day.place} <span className="mx-1">·</span> {day.detail}
                              </p>
                            </div>
                          </StaggerItem>
                        );
                      })}
                    </StaggerContainer>
                  </TabsContent>
                  <TabsContent value="map" className="mt-0">
                    <div className="map-panel relative flex min-h-[245px] overflow-hidden rounded-[18px] border border-[#ececf2]">
                      <div className="map-grid absolute inset-0" />
                      <svg
                        className="absolute inset-0 h-full w-full"
                        viewBox="0 0 600 260"
                        preserveAspectRatio="none"
                        aria-label="Illustrated route through Udaipur's old city and lakeside"
                      >
                        <path
                          d="M92 68 C170 88 164 150 280 137 S425 94 505 185"
                          fill="none"
                          stroke="#829b7c"
                          strokeDasharray="5 7"
                          strokeLinecap="round"
                          strokeWidth="3"
                        />
                        {[
                          [92, 68, "Old City"],
                          [280, 137, "City Palace"],
                          [505, 185, "Fateh Sagar"],
                        ].map(([x, y, name]) => (
                          <g key={name}>
                            <circle cx={x} cy={y} r="11" fill="#829b7c" opacity=".16" />
                            <circle cx={x} cy={y} r="5" fill="#56745d" stroke="white" strokeWidth="2" />
                            <text x={Number(x) + 10} y={Number(y) - 12} fill="#55566c" fontSize="11" fontWeight="600">
                              {name}
                            </text>
                          </g>
                        ))}
                      </svg>
                      <span className="absolute bottom-3 left-3 rounded-lg bg-white/90 px-2.5 py-1.5 text-[10px] font-semibold text-[#696b80] shadow-sm backdrop-blur">
                        <MapPin size={11} className="mr-1 inline text-[#56745d]" /> Illustrative route · Udaipur
                      </span>
                    </div>
                  </TabsContent>
                  <TabsContent value="budget" className="mt-0">
                    <div className="rounded-[18px] border border-[#f0eff7] bg-[#fbfaff] p-4 sm:p-5">
                      <p className="mb-4 text-[9px] font-medium leading-4 text-[#85889b]">
                        Planning example only. These amounts aren’t live quotes and may not
                        reflect current fares, stays, or your final spend.
                      </p>
                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-semibold text-[#85889b]">ILLUSTRATIVE SAMPLE TOTAL</p>
                          <p className="mt-1 text-[25px] font-bold tracking-[-0.05em] text-[#2f3048]">₹32,500</p>
                        </div>
                        <Badge className="rounded-full border-0 bg-[#e9f8f1] text-[10px] font-semibold text-[#328766]">
                          ₹2,500 under sample budget
                        </Badge>
                      </div>
                      <div className="mt-5 space-y-3">
                        {budgetBreakdown.map(({ label, amount, percent, color }) => (
                          <div key={label}>
                            <div className="mb-1.5 flex justify-between text-[10px]">
                              <span className="font-medium text-[#606277]">{label}</span>
                              <span className="font-semibold text-[#36384e]">{amount}</span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-[#ececf3]">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${percent}%`, backgroundColor: color }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="weather" className="mt-0">
                    <div className="rounded-[18px] border border-[#e7e8df] bg-[#f7f8f2] p-5 sm:p-6">
                      <div className="flex items-start gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#718a68]">
                          <Sun size={19} />
                        </span>
                        <div>
                          <p className="text-[10px] font-semibold tracking-[0.08em] text-[#73816e]">
                            WEATHER CHECK
                          </p>
                          <p className="mt-1 text-[14px] font-semibold text-[#343d35]">
                            Live forecasts aren’t connected yet.
                          </p>
                          <p className="mt-2 text-[11px] leading-5 text-[#747d72]">
                            Check a current forecast a few days before leaving, then keep
                            one indoor option and some flexible time in your plan.
                          </p>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </FadeIn>
            </div>
          </Card>
          </FadeIn>
        </section>

        <section id="explore" className="mt-14 scroll-mt-24 sm:mt-[72px]">
          <div className="mb-6 flex items-end justify-between gap-3">
            <div>
              <p className="section-eyebrow">GO ON, GET INSPIRED</p>
              <h2 className="section-title mt-2">Places you might fall for</h2>
            </div>
            <a
              href="#planner"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6258df] transition hover:gap-2"
            >
              Explore all <ArrowRight size={14} />
            </a>
          </div>
          <LocationSearch />
          <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {destinations.map((place) => {
              const isSaved = savedDestinations.includes(place.name);
              return (
                <StaggerItem key={place.name} className="h-full">
                <Card className="destination-card group h-full overflow-hidden rounded-[20px] border-[#eeeff5] bg-white transition duration-300 hover:-translate-y-1 hover:border-[#d8d4ff] hover:shadow-[0_16px_36px_rgba(35,38,72,0.10)]">
                  <div className="relative h-[190px] overflow-hidden sm:h-[210px]">
                    <div
                      className="destination-photo absolute inset-0"
                      style={{ backgroundImage: `url("${place.image}")` }}
                      role="img"
                      aria-label={`Scenic view of ${place.name}`}
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/65 via-black/5 to-black/10" />
                    <Badge className="absolute left-4 top-4 rounded-full border border-white/25 bg-white/20 px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] text-white backdrop-blur-md hover:bg-white/20">
                      {place.tag}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => toggleSaved(place.name)}
                      aria-label={isSaved ? `Unsave ${place.name}` : `Save ${place.name}`}
                      aria-pressed={isSaved}
                      className={`absolute right-4 top-4 flex size-9 items-center justify-center rounded-full backdrop-blur-md transition duration-300 hover:scale-110 ${
                        isSaved
                          ? "bg-[#fff] text-[#e27383]"
                          : "border border-white/30 bg-white/20 text-white hover:bg-white/35"
                      }`}
                    >
                      <Heart size={16} fill={isSaved ? "currentColor" : "none"} />
                    </button>
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                      <div>
                        <p className="text-[10px] font-medium text-white/80">{place.country}</p>
                        <Link
                          href={`/locations/${destinationSlug(place.name)}`}
                          className="mt-0.5 block text-[24px] font-semibold tracking-[-0.04em] transition-colors hover:text-[#dbe7d2]"
                        >
                          {place.name}
                        </Link>
                      </div>
                    </div>
                  </div>
                  <CardContent className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <p className="text-[11px] leading-5 text-[#777a8f]">{place.description}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setDestination(place.name);
                        document.getElementById("planner")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      aria-label={`Plan a trip to ${place.name}`}
                      className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#e9e6de] text-[#56745d] transition duration-300 hover:scale-110 hover:border-[#cbd9c7] hover:bg-[#f0f4eb]"
                    >
                      <ArrowUpRight size={15} />
                    </button>
                  </CardContent>
                </Card>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </section>

        <section
          id="ai-assistant"
          className="relative mt-14 overflow-hidden rounded-[24px] bg-[#2f493c] px-6 py-7 text-white sm:mt-[72px] sm:px-9 sm:py-8"
        >
          <div className="absolute -right-8 -top-24 size-64 rounded-full border border-white/10" />
          <div className="absolute -right-4 -top-16 size-44 rounded-full border border-white/10" />
          <FadeIn
            direction="scale"
            className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#e3eadc] backdrop-blur">
                <Bot size={23} />
              </span>
              <div>
                <p className="text-[10px] font-bold tracking-[0.15em] text-white/60">A LOCAL PLAN, WITH A LITTLE HELP</p>
                <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.04em] sm:text-[23px]">
                  Got a question? Just ask.
                </h2>
                <p className="mt-1.5 max-w-[460px] text-[12px] leading-5 text-white/70">
                  Ask about nearby stays, getting around, or making room for a slower day.
                </p>
              </div>
            </div>
            <Link
              href={assistantHref}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-[12px] font-bold text-[#355e4d] transition hover:-translate-y-0.5 hover:bg-[#f1f5ed] hover:shadow-[0_8px_20px_rgba(0,0,0,0.12)]"
            >
              <Bot size={15} /> Chat with the assistant <ArrowRight size={14} />
            </Link>
          </FadeIn>
        </section>

        <footer className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#e9eaf1] pt-6 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-2 text-[11px] font-bold tracking-[-0.04em] text-[#5c5b73]">
            <Compass size={15} className="text-[#695fe5]" /> TRAVELMATE AI
            <span className="font-normal tracking-normal text-[#9a9cac]">· Made for the way you wander.</span>
          </div>
          <p className="text-[10px] text-[#9a9cac]">
            Thoughtful trips start with a little curiosity.
          </p>
        </footer>
      </div>

      <Dialog open={tripDialogOpen} onOpenChange={setTripDialogOpen}>
        <DialogContent className="flex max-h-[90dvh] max-w-[calc(100%-1rem)] flex-col overflow-hidden rounded-[24px] border-0 p-0 sm:max-w-[760px]">
          <div className="shrink-0 bg-[#f2f5ee] px-5 pb-5 pt-6 sm:px-7">
            <DialogHeader>
              <span className="mb-4 flex size-11 items-center justify-center rounded-2xl bg-white text-[#52715b] shadow-sm">
                <Sparkles size={21} />
              </span>
              <DialogTitle className="text-[22px] font-bold tracking-[-0.045em] text-[#28352f]">
                {tripPlan?.itinerary.title ?? "Your trip is taking shape"}
              </DialogTitle>
              <DialogDescription className="mt-1 text-[12px] leading-5 text-[#737d72]">
                A first draft shaped around your route, timing, budget, and travel style.
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
            <div className="flex items-center justify-between rounded-2xl border border-[#eeeef4] bg-white p-3.5">
              <div>
                <p className="text-[9px] font-bold tracking-[0.14em] text-[#999bad]">YOUR ROUTE</p>
                <p className="mt-1.5 flex items-center gap-2 text-[13px] font-semibold text-[#34364c]">
                  {origin} <Plane size={13} className="text-[#718a68]" /> {destination}
                </p>
              </div>
              <MapPin size={17} className="text-[#718a68]" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {tripSummary.map(({ icon: SummaryIcon, value }) => {
                return (
                  <div key={value} className="rounded-xl bg-[#f6f6f1] px-3 py-3">
                    <SummaryIcon size={14} className="text-[#718a68]" />
                    <p className="mt-2 text-[11px] font-semibold text-[#484f49]">{value}</p>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] leading-5 text-[#777f76]">
              {preferences.length
                ? `Interests: ${preferences.join(", ")}`
                : "No specific interests selected"}
              {selectedDate ? ` · Starting ${formattedDate}.` : "."}
            </p>
            {isGenerating && (
              <div
                className="flex items-center gap-3 rounded-2xl border border-[#e5e9df] bg-[#f8faf6] p-4 text-[12px] text-[#5d6e5e]"
                role="status"
                aria-live="polite"
              >
                <LoaderCircle size={18} className="shrink-0 animate-spin text-[#56745d]" />
                <span>Qwen is arranging the days around your preferences. This can take a little while.</span>
              </div>
            )}
            {tripError && (
              <div
                className="rounded-2xl border border-[#ecd8d2] bg-[#fff9f6] p-4"
                role="alert"
              >
                <p className="text-[12px] leading-5 text-[#9a5147]">{tripError}</p>
                <Button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => void generateTripPlan()}
                  className="mt-3 h-9 rounded-lg bg-[#355e4d] px-3 text-[11px] font-semibold text-white hover:bg-[#294b3d]"
                >
                  Try again <ArrowRight size={13} />
                </Button>
              </div>
            )}
            {tripPlan && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[15px] font-bold tracking-[-0.02em] text-[#303b32]">
                    Your day-by-day plan
                  </h3>
                  <Badge className="rounded-full border border-[#dfe8dc] bg-[#f5f8f2] text-[9px] font-semibold text-[#59765f]">
                    Ollama · {tripPlan.model}
                  </Badge>
                </div>
                <p className="text-[12px] leading-5 text-[#6f786f]">
                  {tripPlan.itinerary.overview}
                </p>
                <div className="space-y-3">
                  {tripPlan.itinerary.days.map((day) => (
                    <section
                      key={day.day}
                      className="rounded-2xl border border-[#e9e7df] bg-white p-4 sm:p-5"
                      aria-labelledby={`itinerary-day-${day.day}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#edf2e9] text-[11px] font-bold text-[#52715b]">
                          {String(day.day).padStart(2, "0")}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h4
                            id={`itinerary-day-${day.day}`}
                            className="text-[13px] font-bold text-[#303b32]"
                          >
                            {day.title}
                          </h4>
                          <p className="mt-1 text-[11px] leading-5 text-[#7b8179]">
                            {day.overview}
                          </p>
                        </div>
                      </div>
                      <ol className="mt-4 space-y-3 border-l border-[#dfe5dc] pl-4">
                        {day.activities.map((activity, index) => (
                          <li
                            key={`${day.day}-${activity.time_of_day}-${index}`}
                            className="relative"
                          >
                            <span className="absolute -left-[20px] top-1.5 size-2 rounded-full border-2 border-white bg-[#718a68] ring-1 ring-[#dfe5dc]" />
                            <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#718a68]">
                              {activity.time_of_day} · {activity.area}
                            </p>
                            <p className="mt-1 text-[12px] font-semibold text-[#3d463f]">
                              {activity.name}
                            </p>
                            <p className="mt-1 text-[11px] leading-5 text-[#737b72]">
                              {activity.description}
                            </p>
                            <p className="mt-1 text-[10px] leading-4 text-[#899087]">
                              {activity.why_it_fits}
                            </p>
                          </li>
                        ))}
                      </ol>
                    </section>
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <section className="rounded-2xl border border-[#e9e7df] bg-[#f8f8f3] p-4">
                    <h4 className="text-[11px] font-bold text-[#3d463f]">Budget guidance</h4>
                    <p className="mt-2 text-[11px] leading-5 text-[#737b72]">
                      {tripPlan.itinerary.budget_guidance}
                    </p>
                  </section>
                  <section className="rounded-2xl border border-[#e9e7df] bg-[#f8f8f3] p-4">
                    <h4 className="text-[11px] font-bold text-[#3d463f]">Before you go</h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-5 text-[#737b72]">
                      {tripPlan.itinerary.practical_tips.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  </section>
                </div>
                <p className="rounded-xl bg-[#f4f4ef] px-4 py-3 text-[10px] leading-5 text-[#777f76]">
                  {tripPlan.itinerary.verification_note}
                </p>
              </div>
            )}
          </div>
          <DialogFooter className="shrink-0 border-t border-[#ecebe4] bg-white px-5 py-4 sm:px-7">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTripDialogOpen(false)}
              className="h-10 rounded-xl border-[#e5e2d9] text-[12px] font-semibold text-[#596158]"
            >
              {tripPlan ? "Done" : "Keep exploring"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </main>
  );
}
