export type Destination = {
  name: string;
  country: string;
  description: string;
  rating: string;
  image: string;
  tag: string;
};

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
