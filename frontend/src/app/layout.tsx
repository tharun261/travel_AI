import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { ScrollProgress } from "@/components/scroll-motion";
import { AppProviders } from "@/components/app-providers";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TRAVELMATE AI | Your personal travel planner",
  description:
    "Plan memorable trips with a little help from your AI travel companion.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AppProviders>
          <ScrollProgress />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
