import type { LucideIcon } from "lucide-react";
import {
  Bot,
  CloudSun,
  Compass,
  Map,
  WalletCards,
} from "lucide-react";

export type TripDay = {
  day: string;
  title: string;
  place: string;
  time: string;
  detail: string;
  icon: LucideIcon;
  color: string;
};

export type Destination = {
  name: string;
  country: string;
  description: string;
  rating: string;
  image: string;
  tag: string;
};

export const features = [
  {
    title: "AI trip planning",
    description: "An itinerary shaped around the way you love to travel.",
    icon: Bot,
    tone: "violet",
  },
  {
    title: "Smart budget optimizer",
    description: "Make every rupee go further, without missing the good bits.",
    icon: WalletCards,
    tone: "blue",
  },
  {
    title: "Weather-adaptive plans",
    description: "Flexible recommendations that move with the forecast.",
    icon: CloudSun,
    tone: "amber",
  },
  {
    title: "Interactive maps",
    description: "See your route, stops and travel time at a glance.",
    icon: Map,
    tone: "green",
  },
  {
    title: "Your AI travel buddy",
    description: "Ask anything, from local finds to a last-minute plan B.",
    icon: Compass,
    tone: "rose",
  },
] as const;

export const sampleDays: TripDay[] = [
  {
    day: "DAY 01",
    title: "Settle in & find your bearings",
    place: "Bandra · Mumbai",
    time: "09:30 AM",
    detail: "Coffee at Subko, then a slow walk along Bandstand.",
    icon: Compass,
    color: "lavender",
  },
  {
    day: "DAY 02",
    title: "Old Bombay, new favourites",
    place: "Fort · Colaba",
    time: "08:00 AM",
    detail: "Breakfast at Kala Ghoda, Gateway views & a ferry ride.",
    icon: Map,
    color: "blue",
  },
  {
    day: "DAY 03",
    title: "A little art, a lot of sunset",
    place: "Worli · Mumbai",
    time: "10:00 AM",
    detail: "Explore the galleries, then catch golden hour at the sea link.",
    icon: CloudSun,
    color: "peach",
  },
];

export const destinations: Destination[] = [
  {
    name: "Udaipur",
    country: "Rajasthan, India",
    description: "Lakeside mornings & royal-city evenings.",
    rating: "4.9",
    image:
      "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=900&q=85",
    tag: "CULTURE",
  },
  {
    name: "Bali",
    country: "Indonesia",
    description: "A slower rhythm, tucked between sea & jungle.",
    rating: "4.8",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=85",
    tag: "BEACH",
  },
  {
    name: "Manali",
    country: "Himachal Pradesh, India",
    description: "Mountain air and a reason to take the long way.",
    rating: "4.9",
    image:
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=85",
    tag: "MOUNTAINS",
  },
];

export function destinationSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function getDestinationBySlug(slug: string) {
  return destinations.find((destination) => destinationSlug(destination.name) === slug);
}

export const tripPreferences = [
  "Nature",
  "Foodie",
  "Culture",
  "Adventure",
  "Relaxation",
  "Nightlife",
];
