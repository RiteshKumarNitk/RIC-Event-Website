import type { Metadata } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://ricjaipur.org";

export const metadata: Metadata = {
  title: "Events Calendar",
  description: "Browse the RIC Jaipur events calendar to find upcoming concerts, conferences, exhibitions, cultural performances, and corporate events by date.",
  openGraph: {
    title: "Events Calendar | Rajasthan International Centre",
    description: "Browse upcoming events at RIC Jaipur by date.",
    images: [{ url: "https://picsum.photos/seed/calendar-hero/1200/600", width: 1200, height: 600, alt: "RIC Events Calendar" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "RIC Jaipur Events Calendar",
    description: "Browse upcoming events at Rajasthan International Centre by date.",
  },
  alternates: { canonical: `${BASE_URL}/events-calendar` },
};

export default function EventsCalendarLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
