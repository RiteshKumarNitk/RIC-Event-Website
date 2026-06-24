import type { Metadata } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://ricjaipur.org";

export const metadata: Metadata = {
  title: "Events",
  description: "Discover world-class events at Rajasthan International Centre (RIC) Jaipur — concerts, conferences, exhibitions, cultural performances, and corporate events.",
  openGraph: {
    title: "Events at Rajasthan International Centre | RIC Jaipur",
    description: "Browse upcoming events including concerts, conferences, exhibitions, and cultural performances at RIC Jaipur.",
    images: [{ url: "https://picsum.photos/seed/events-hero/1200/600", width: 1200, height: 600, alt: "RIC Events" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Events at RIC Jaipur",
    description: "Discover world-class events at Rajasthan International Centre.",
  },
  alternates: { canonical: `${BASE_URL}/events` },
};

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
