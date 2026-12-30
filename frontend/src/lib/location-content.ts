import { destinations, destinationSlug, type Destination } from "@/lib/travel-data";

export type NearbyPlace = {
  id?: string;
  name: string;
  category: string;
  distance: string;
  note: string;
  mapUri?: string;
  rating?: number | null;
  userRatingCount?: number | null;
  priceLevel?: string | null;
  phone?: string | null;
  website?: string | null;
  openingHours?: string | null;
  diningFeatures?: string[];
};

export type MenuItem = {
  name: string;
  description: string;
  price: string;
};

export type Hotel = {
  slug: string;
  name: string;
  rating: string;
  reviewCount: string;
  price: string;
  address: string;
  description: string;
  amenities: string[];
  menu: MenuItem[];
  phone?: string;
  website?: string;
  openingHours?: string;
  mapUri?: string;
  distance?: string;
  diningFeatures?: string[];
};

export type LocationContent = {
  destination: Destination;
  overview: string;
  transport: NearbyPlace[];
  restStops: NearbyPlace[];
  hotels: Hotel[];
};

const locationContent: Record<string, Omit<LocationContent, "destination">> = {
  udaipur: {
    overview:
      "A lakeside city of palaces, old lanes, rooftop dining, and unhurried evenings by the water.",
    transport: [
      {
        name: "Udaipur City Bus Stand · Udiapole",
        category: "Intercity bus",
        distance: "About 2 km · preview",
        note: "A useful starting point for regional and intercity bus services.",
      },
      {
        name: "Udaipur City Railway Station",
        category: "Rail",
        distance: "About 2 km · preview",
        note: "Rail connections serving Udaipur and nearby Rajasthan destinations.",
      },
    ],
    restStops: [
      {
        name: "Fateh Sagar Lake promenade",
        category: "Rest stop",
        distance: "About 4 km · preview",
        note: "A relaxed lakeside pause with cafés and walking paths nearby.",
      },
      {
        name: "Saheliyon-ki-Bari gardens",
        category: "Garden break",
        distance: "About 5 km · preview",
        note: "A shaded garden visit that works well between city attractions.",
      },
    ],
    hotels: [
      {
        slug: "the-leela-palace-udaipur",
        name: "The Leela Palace Udaipur",
        rating: "4.8",
        reviewCount: "Sample rating",
        price: "Luxury · sample estimate",
        address: "Lake Pichola, Udaipur, Rajasthan",
        description:
          "A heritage-inspired lakeside stay with views across Lake Pichola.",
        amenities: ["Lake views", "Restaurant", "Spa", "Pool"],
        menu: [
          { name: "Rajasthani thali", description: "Regional vegetarian selection", price: "Sample menu" },
          { name: "Laal maas", description: "Traditional slow-cooked lamb curry", price: "Sample menu" },
          { name: "Masala chai", description: "House-spiced tea with local sweets", price: "Sample menu" },
        ],
      },
      {
        slug: "trident-udaipur",
        name: "Trident Udaipur",
        rating: "4.6",
        reviewCount: "Sample rating",
        price: "Upscale · sample estimate",
        address: "Malla Talai, Udaipur, Rajasthan",
        description:
          "A peaceful base near Lake Pichola with gardens and on-site dining.",
        amenities: ["Garden", "Restaurant", "Pool", "Family rooms"],
        menu: [
          { name: "Dal baati churma", description: "A Rajasthani regional classic", price: "Sample menu" },
          { name: "Paneer tikka", description: "Tandoor-grilled paneer with spices", price: "Sample menu" },
          { name: "Seasonal thali", description: "Rotating regional dishes", price: "Sample menu" },
        ],
      },
    ],
  },
  bali: {
    overview:
      "An island escape of temple visits, beach sunsets, rice terraces, and welcoming local cafés.",
    transport: [
      {
        name: "I Gusti Ngurah Rai International Airport",
        category: "Airport",
        distance: "South Bali · preview",
        note: "Bali's main airport, with taxi and transfer options around the island.",
      },
      {
        name: "Ubung Bus Terminal",
        category: "Bus terminal",
        distance: "Denpasar · preview",
        note: "A regional bus terminal serving Denpasar and parts of Bali.",
      },
    ],
    restStops: [
      {
        name: "Sanur beachfront promenade",
        category: "Rest stop",
        distance: "South-east Bali · preview",
        note: "A calm waterfront walk with places to pause for a drink or meal.",
      },
      {
        name: "Tegallalang rice terrace viewpoints",
        category: "Scenic stop",
        distance: "Central Bali · preview",
        note: "A scenic break among the island's well-known rice terraces.",
      },
    ],
    hotels: [
      {
        slug: "the-apurva-kempinski-bali",
        name: "The Apurva Kempinski Bali",
        rating: "4.8",
        reviewCount: "Sample rating",
        price: "Luxury · sample estimate",
        address: "Nusa Dua, Bali, Indonesia",
        description:
          "A resort stay in Nusa Dua with ocean views and several dining options.",
        amenities: ["Beach access", "Restaurants", "Pool", "Spa"],
        menu: [
          { name: "Nasi goreng", description: "Indonesian-style fried rice", price: "Sample menu" },
          { name: "Sate ayam", description: "Chicken skewers with peanut sauce", price: "Sample menu" },
          { name: "Tropical fruit plate", description: "A selection of seasonal fruit", price: "Sample menu" },
        ],
      },
      {
        slug: "the-kayon-jungle-resort",
        name: "The Kayon Jungle Resort",
        rating: "4.7",
        reviewCount: "Sample rating",
        price: "Upscale · sample estimate",
        address: "Tegallalang, Bali, Indonesia",
        description:
          "A jungle-side retreat near Ubud, surrounded by tropical greenery.",
        amenities: ["Jungle views", "Restaurant", "Pool", "Wellness"],
        menu: [
          { name: "Gado-gado", description: "Vegetables with peanut dressing", price: "Sample menu" },
          { name: "Mie goreng", description: "Indonesian stir-fried noodles", price: "Sample menu" },
          { name: "Coconut pancakes", description: "A sweet breakfast-style plate", price: "Sample menu" },
        ],
      },
    ],
  },
  manali: {
    overview:
      "A Himalayan mountain town for pine-scented walks, riverside cafés, and high-altitude day trips.",
    transport: [
      {
        name: "Manali Bus Stand",
        category: "Local & intercity bus",
        distance: "Central Manali · preview",
        note: "A convenient reference point for local and regional bus services.",
      },
      {
        name: "Private Volvo Bus Point",
        category: "Coach stop",
        distance: "Town area · preview",
        note: "Many long-distance coaches use operator-specific pickup points.",
      },
    ],
    restStops: [
      {
        name: "Old Manali riverside",
        category: "Rest stop",
        distance: "About 3 km · preview",
        note: "A slower riverside area with cafés and short walking routes.",
      },
      {
        name: "Vashisht village",
        category: "Village break",
        distance: "About 4 km · preview",
        note: "A hillside stop known for village lanes and mountain views.",
      },
    ],
    hotels: [
      {
        slug: "the-himalayan-manali",
        name: "The Himalayan",
        rating: "4.6",
        reviewCount: "Sample rating",
        price: "Upscale · sample estimate",
        address: "Hadimba Road, Manali, Himachal Pradesh",
        description:
          "A castle-inspired stay close to Manali's cedar forest and town sights.",
        amenities: ["Mountain views", "Restaurant", "Pool", "Garden"],
        menu: [
          { name: "Siddu", description: "Himachali steamed bread with filling", price: "Sample menu" },
          { name: "Dham thali", description: "A traditional Himachali meal selection", price: "Sample menu" },
          { name: "Apple crumble", description: "A warm dessert inspired by local orchards", price: "Sample menu" },
        ],
      },
      {
        slug: "manuallaya-resort",
        name: "ManuAllaya Resort",
        rating: "4.5",
        reviewCount: "Sample rating",
        price: "Upscale · sample estimate",
        address: "Log Huts Area, Manali, Himachal Pradesh",
        description:
          "A mountain resort with views of the surrounding valley and peaks.",
        amenities: ["Valley views", "Restaurant", "Spa", "Indoor pool"],
        menu: [
          { name: "Thukpa", description: "A warming Himalayan noodle soup", price: "Sample menu" },
          { name: "Grilled trout", description: "A regional-style fish entrée", price: "Sample menu" },
          { name: "Herbal tea", description: "A soothing mountain herb infusion", price: "Sample menu" },
        ],
      },
    ],
  },
};

export function getLocationContent(slug: string): LocationContent | undefined {
  const destination = destinations.find((item) => destinationSlug(item.name) === slug);
  const content = locationContent[slug];

  if (!destination || !content) return undefined;
  return { destination, ...content };
}

export function getLocationContentForRoute(
  slug: string,
  searchQuery?: string,
): LocationContent {
  const existing = getLocationContent(slug);
  if (existing) return existing;

  const query = searchQuery?.trim();
  const parts = (query || slug.replace(/-/g, " "))
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const name = (parts[0] || slug.replace(/-/g, " "))
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
  const country = parts.length > 1 ? parts.slice(1).join(", ") : "India";

  return {
    destination: {
      name,
      country,
      description: `Explore transport, stays, and local spots around ${name}.`,
      rating: "",
      image:
        "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1800&q=85",
      tag: "DISCOVER",
    },
    overview: `Find nearby transport, places to pause, and hotel options around ${name}.`,
    transport: [],
    restStops: [],
    hotels: [],
  };
}

export function getHotelContent(
  locationSlug: string,
  hotelSlug: string,
) {
  const location = getLocationContent(locationSlug);
  const hotel = location?.hotels.find((item) => item.slug === hotelSlug);
  return location && hotel ? { location, hotel } : undefined;
}
