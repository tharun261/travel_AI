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
  ChevronDown,
  Clock3,
  Compass,
  Heart,
  MapPin,
  Menu,
  Plane,
  Sparkles,
  Star,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  FadeIn,
  StaggerContainer,
  StaggerItem,
} from "@/components/scroll-motion";
import { LocationSearch } from "@/components/location-search";

const imageForTrip =
  "https://images.unsplash.com/photo-1530789253388-582c481c54b0?auto=format&fit=crop&w=1800&q=85";

const budgetBreakdown: {
  label: string;
  amount: string;
  percent: number;
  color: string;
}[] = [
  { label: "Stay", amount: "₹13,000", percent: 40, color: "#7065e8" },
  { label: "Getting around", amount: "₹6,500", percent: 20, color: "#79b8a2" },
  { label: "Food & coffee", amount: "₹8,000", percent: 25, color: "#efad68" },
  { label: "Experiences", amount: "₹5,000", percent: 15, color: "#ed8f85" },
];

export function TravelMateDashboard() {
  const shouldReduceMotion = useReducedMotion();
  const [origin, setOrigin] = useState("New Delhi");
  const [destination, setDestination] = useState("Mumbai");
  const [duration, setDuration] = useState("3");
  const [travelers, setTravelers] = useState("2");
  const [budget, setBudget] = useState("35,000");
  const [preferences, setPreferences] = useState<string[]>([
    "Foodie",
    "Culture",
  ]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date(2027, 0, 18),
  );
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [tripDialogOpen, setTripDialogOpen] = useState(false);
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
    setTripDialogOpen(true);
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
            <span className="flex size-10 items-center justify-center rounded-[14px] bg-linear-to-br from-[#786cf1] to-[#5146d7] text-white shadow-[0_8px_18px_rgba(93,81,224,0.28)]">
              <Compass size={21} strokeWidth={2.2} />
            </span>
            <span className="text-[16px] font-extrabold tracking-[-0.06em] text-[#24243c]">
              TRAVELMATE<span className="text-[#6860e9]"> AI</span>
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

          <div className="hidden items-center gap-3 sm:flex">
            <span className="hidden text-[13px] font-medium text-[#787c91] lg:block">
              Your next adventure awaits
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger className="flex size-10 items-center justify-center rounded-full border border-[#ececf3] bg-white text-[#484a60] transition hover:border-[#d8d5fb] hover:bg-[#f7f6ff]">
                <span className="flex size-8 items-center justify-center rounded-full bg-[#f2f0ff] text-[12px] font-bold text-[#5b50d7]">
                  AK
                </span>
                <ChevronDown size={13} className="ml-1 text-[#9295a5]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Hey, Aanya 👋</DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem>My profile</DropdownMenuItem>
                <DropdownMenuItem>Saved destinations</DropdownMenuItem>
                <DropdownMenuItem>Travel preferences</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
          className="hero-photo relative mt-7 min-h-[348px] overflow-hidden rounded-[30px] px-7 py-9 text-white shadow-[0_22px_55px_rgba(48,43,117,0.18)] sm:px-10 sm:py-11 lg:mt-9 lg:min-h-[368px] lg:px-14"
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
              YOUR PERSONAL TRAVEL COPILOT
            </Badge>
            </motion.div>
            <motion.div variants={heroItemVariants}>
            <h1 className="max-w-[550px] text-[38px] leading-[1.08] font-semibold tracking-[-0.055em] sm:text-[48px] lg:text-[54px]">
              The world is big.
              <br />
              <span className="text-[#c9c4ff]">Your plans can be simple.</span>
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
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-[13px] font-bold text-[#5148c8] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#f6f5ff]"
              >
                Plan a trip <ArrowRight size={16} />
              </a>
              <span className="inline-flex items-center gap-2 text-[12px] font-medium text-white/70">
                <span className="flex -space-x-2">
                  {["A", "S", "R"].map((letter, index) => (
                    <span
                      key={letter}
                      className={`flex size-7 items-center justify-center rounded-full border-2 border-[#37336e] text-[9px] font-bold text-white ${
                        index === 0
                          ? "bg-[#ec9d91]"
                          : index === 1
                            ? "bg-[#7dc3ae]"
                            : "bg-[#e6b778]"
                      }`}
                    >
                      {letter}
                    </span>
                  ))}
                </span>
                Made for curious people
              </span>
            </div>
            </motion.div>
          </motion.div>
          <div className="absolute bottom-7 right-8 hidden rounded-2xl border border-white/20 bg-white/10 px-4 py-3 shadow-xl backdrop-blur-lg lg:block">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-white/15">
                <Sun size={18} className="text-[#ffe49c]" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-white/65">A good day to go</p>
                <p className="mt-0.5 text-[13px] font-semibold">Somewhere new</p>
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
                  <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#f0efff] text-[#6459e8]">
                    <Sparkles size={16} />
                  </span>
                  <CardTitle className="text-[18px] font-bold tracking-[-0.035em] text-[#25263f] sm:text-[20px]">
                    Where to next?
                  </CardTitle>
                </div>
                <CardDescription className="ml-10 mt-1 text-[12px]">
                  Your trip, your way. We’ll figure out the rest.
                </CardDescription>
              </div>
              <Badge className="hidden rounded-full border-0 bg-[#f4f2ff] px-3 py-1.5 text-[10px] font-semibold text-[#6459d7] sm:inline-flex">
                <Sparkles size={12} className="mr-1" /> AI powered
              </Badge>
            </CardHeader>
            <CardContent className="px-5 pb-6 pt-5 sm:px-8 sm:pb-7">
              <form onSubmit={handleGenerate}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.25fr_1.25fr_1fr_0.85fr_1fr]">
                  <div className="planner-field">
                    <label htmlFor="origin" className="planner-label">
                      <span className="field-icon text-[#6560e8]">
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
                      <span className="field-icon text-[#6258e8]">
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
                            className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(99,91,220,0.12)] ${
                              selected
                                ? "border-[#d7d2ff] bg-[#f3f1ff] text-[#5c51db]"
                                : "border-[#ececf2] bg-white text-[#777b90] hover:border-[#d7d2ff] hover:text-[#5c51db]"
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
                    className="h-12 shrink-0 rounded-xl bg-linear-to-r from-[#7166ed] to-[#564bd6] px-6 text-[13px] font-bold text-white shadow-[0_9px_20px_rgba(96,83,225,0.25)] transition hover:-translate-y-0.5 hover:from-[#6257e2] hover:to-[#4a3ec7] hover:shadow-[0_12px_24px_rgba(96,83,225,0.32)]"
                  >
                    <Sparkles size={16} />
                    Generate my itinerary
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
                <Card className="group h-full rounded-[18px] border-[#eeeff5] bg-white/90 transition duration-300 hover:-translate-y-1.5 hover:border-[#c9c4ff] hover:shadow-[0_16px_36px_rgba(99,91,220,0.12)]">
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
                A sample plan to show you what a thoughtful getaway can look like.
              </p>
            </div>
            <Badge className="w-fit rounded-full border border-[#e5e2ff] bg-white px-3 py-1.5 text-[10px] font-semibold text-[#665cdc]">
              <Sparkles size={12} className="mr-1" /> Aanya’s 3-day city escape
            </Badge>
          </div>
          <FadeIn>
          <Card className="overflow-hidden rounded-[24px] border-[#eeeff5] bg-white/90 shadow-[0_8px_28px_rgba(37,39,73,0.04)]">
            <div className="grid lg:grid-cols-[0.82fr_1.18fr]">
              <FadeIn direction="left" className="relative min-h-[230px] overflow-hidden lg:min-h-full">
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{ backgroundImage: `url("${imageForTrip}")` }}
                  role="img"
                  aria-label="A scenic mountain lake in the Himalayas"
                />
                <div className="absolute inset-0 bg-linear-to-t from-[#171b36]/85 via-[#171b36]/10 to-transparent" />
                <Badge className="absolute left-5 top-5 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-md hover:bg-white/15">
                  <Sparkles size={12} className="mr-1" /> CURATED FOR YOU
                </Badge>
                <div className="absolute bottom-5 left-5 right-5 text-white sm:bottom-7 sm:left-7">
                  <div className="mb-2 flex items-center gap-2 text-[11px] font-medium text-white/75">
                    <MapPin size={13} /> 3 days · 2 travelers · Culture & food
                  </div>
                  <h3 className="text-[28px] font-semibold tracking-[-0.04em] sm:text-[32px]">
                    Mumbai, unhurried
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
                      18–20 Jan, 2027
                    </span>
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
                      Est. ₹32,500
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
                    className="h-9 w-fit rounded-xl border-[#e8e8f0] px-3 text-[11px] font-semibold text-[#55576d] hover:border-[#d8d4ff] hover:bg-[#f8f7ff] hover:text-[#5c51db]"
                    onClick={() => setTripDialogOpen(true)}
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
                        aria-label="Illustrated route from Bandra to Colaba to Worli"
                      >
                        <path
                          d="M92 68 C170 88 164 150 280 137 S425 94 505 185"
                          fill="none"
                          stroke="#887dff"
                          strokeDasharray="5 7"
                          strokeLinecap="round"
                          strokeWidth="3"
                        />
                        {[
                          [92, 68, "Bandra"],
                          [280, 137, "Colaba"],
                          [505, 185, "Worli"],
                        ].map(([x, y, name]) => (
                          <g key={name}>
                            <circle cx={x} cy={y} r="11" fill="#6d62e8" opacity=".14" />
                            <circle cx={x} cy={y} r="5" fill="#6258e8" stroke="white" strokeWidth="2" />
                            <text x={Number(x) + 10} y={Number(y) - 12} fill="#55566c" fontSize="11" fontWeight="600">
                              {name}
                            </text>
                          </g>
                        ))}
                      </svg>
                      <span className="absolute bottom-3 left-3 rounded-lg bg-white/90 px-2.5 py-1.5 text-[10px] font-semibold text-[#696b80] shadow-sm backdrop-blur">
                        <MapPin size={11} className="mr-1 inline text-[#655be6]" /> Mumbai, India
                      </span>
                    </div>
                  </TabsContent>
                  <TabsContent value="budget" className="mt-0">
                    <div className="rounded-[18px] border border-[#f0eff7] bg-[#fbfaff] p-4 sm:p-5">
                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-semibold text-[#85889b]">ESTIMATED TOTAL</p>
                          <p className="mt-1 text-[25px] font-bold tracking-[-0.05em] text-[#2f3048]">₹32,500</p>
                        </div>
                        <Badge className="rounded-full border-0 bg-[#e9f8f1] text-[10px] font-semibold text-[#328766]">
                          ₹2,500 under budget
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
                    <div className="rounded-[18px] border border-[#f0eff7] bg-linear-to-br from-[#fbfaff] to-[#f2f6ff] p-4 sm:p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-semibold text-[#85889b]">MUMBAI · JANUARY</p>
                          <p className="mt-1 text-[12px] font-semibold text-[#36384e]">Lovely weather for exploring</p>
                        </div>
                        <Sun size={25} className="text-[#edae56]" />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          ["MON 18", "☀", "29°", "Clear skies"],
                          ["TUE 19", "⛅", "28°", "A few clouds"],
                          ["WED 20", "☀", "30°", "Sunny & warm"],
                        ].map(([day, symbol, temp, condition]) => (
                          <div key={day} className="rounded-xl border border-white bg-white/80 p-3 text-center">
                            <p className="text-[9px] font-bold tracking-wider text-[#9698a8]">{day}</p>
                            <p className="my-1.5 text-[20px]" aria-hidden="true">{symbol}</p>
                            <p className="text-[14px] font-bold text-[#34364d]">{temp}</p>
                            <p className="mt-1 text-[9px] text-[#85889b]">{condition}</p>
                          </div>
                        ))}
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
                          className="mt-0.5 block text-[24px] font-semibold tracking-[-0.04em] transition-colors hover:text-[#dedbff]"
                        >
                          {place.name}
                        </Link>
                      </div>
                      <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-sm">
                        <Star size={12} fill="#ffd46a" className="text-[#ffd46a]" /> {place.rating}
                      </span>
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
                      className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#eeeef5] text-[#6661d9] transition duration-300 hover:scale-110 hover:border-[#d7d3ff] hover:bg-[#f4f2ff]"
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
          className="relative mt-14 overflow-hidden rounded-[24px] bg-linear-to-r from-[#302e70] via-[#4540a2] to-[#665ce0] px-6 py-7 text-white sm:mt-[72px] sm:px-9 sm:py-8"
        >
          <div className="absolute -right-8 -top-24 size-64 rounded-full border border-white/10" />
          <div className="absolute -right-4 -top-16 size-44 rounded-full border border-white/10" />
          <FadeIn
            direction="scale"
            className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#e1ddff] backdrop-blur">
                <Bot size={23} />
              </span>
              <div>
                <p className="text-[10px] font-bold tracking-[0.15em] text-white/60">YOUR TRAVEL BUDDY</p>
                <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.04em] sm:text-[23px]">
                  Got a question? Just ask.
                </h2>
                <p className="mt-1.5 max-w-[460px] text-[12px] leading-5 text-white/70">
                  “Find me a quiet café near the beach” or “What if it rains on day two?”
                </p>
              </div>
            </div>
            <Button
              type="button"
              onClick={() => setTripDialogOpen(true)}
              className="h-11 shrink-0 rounded-xl bg-white px-5 text-[12px] font-bold text-[#4f47bf] hover:bg-[#f3f1ff]"
            >
              <Bot size={15} /> Chat with AI <ArrowRight size={14} />
            </Button>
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
        <DialogContent className="max-w-[calc(100%-2rem)] overflow-hidden rounded-[24px] border-0 p-0 sm:max-w-[460px]">
          <div className="bg-linear-to-br from-[#f5f3ff] to-[#f2f7ff] px-6 pb-5 pt-7">
            <DialogHeader>
              <span className="mb-4 flex size-11 items-center justify-center rounded-2xl bg-white text-[#6358df] shadow-sm">
                <Sparkles size={21} />
              </span>
              <DialogTitle className="text-[22px] font-bold tracking-[-0.045em] text-[#282943]">
                Your trip is taking shape
              </DialogTitle>
              <DialogDescription className="mt-1 text-[12px] leading-5 text-[#777a90]">
                Here’s what we’ve got so far. Your AI travel buddy is ready to turn it into a plan.
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="space-y-4 px-6 py-5">
            <div className="flex items-center justify-between rounded-2xl border border-[#eeeef4] bg-white p-3.5">
              <div>
                <p className="text-[9px] font-bold tracking-[0.14em] text-[#999bad]">YOUR ROUTE</p>
                <p className="mt-1.5 flex items-center gap-2 text-[13px] font-semibold text-[#34364c]">
                  {origin || "Your city"} <Plane size={13} className="text-[#7167e5]" />{" "}
                  {destination || "Your destination"}
                </p>
              </div>
              <MapPin size={17} className="text-[#7b71e6]" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {tripSummary.map(({ icon: SummaryIcon, value }) => {
                return (
                  <div key={value} className="rounded-xl bg-[#f7f7fb] px-3 py-3">
                    <SummaryIcon size={14} className="text-[#7770dc]" />
                    <p className="mt-2 text-[11px] font-semibold text-[#484a60]">{value}</p>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] leading-5 text-[#85889b]">
              {preferences.length
                ? `We’ll weave in ${preferences.join(", ").toLowerCase()} experiences`
                : "We’ll keep your itinerary open to all kinds of experiences"}
              {selectedDate ? `, starting ${formattedDate}.` : "."}
            </p>
          </div>
          <DialogFooter className="border-t border-[#f0f0f5] bg-white px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTripDialogOpen(false)}
              className="h-10 rounded-xl border-[#e8e8f0] text-[12px] font-semibold"
            >
              Keep exploring
            </Button>
            <Button
              type="button"
              onClick={() => {
                setTripDialogOpen(false);
                document.getElementById("my-trips")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="h-10 rounded-xl bg-[#6359df] px-4 text-[12px] font-bold text-white hover:bg-[#554bcf]"
            >
              Show my sample plan <ArrowRight size={14} />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </main>
  );
}
