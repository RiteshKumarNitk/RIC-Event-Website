import type { Metadata } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://ricjaipur.org";

export const metadata: Metadata = {
  title: "Book a Venue",
  description: "Reserve a venue at Rajasthan International Centre (RIC) Jaipur. Submit an inquiry for the Main Auditorium, Convention Hall, Exhibition Hall, Conference Rooms, or VIP Lounges.",
  openGraph: {
    title: "Book a Venue | Rajasthan International Centre",
    description: "Submit a venue booking inquiry at RIC Jaipur for world-class event spaces.",
    images: [{ url: "https://picsum.photos/seed/venue-booking-hero/1200/600", width: 1200, height: 600, alt: "Book a Venue at RIC" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Book a Venue at RIC Jaipur",
    description: "Reserve world-class event spaces at Rajasthan International Centre.",
  },
  alternates: { canonical: `${BASE_URL}/venue-booking` },
};

export default function VenueBookingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
