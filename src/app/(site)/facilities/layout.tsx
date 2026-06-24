import type { Metadata } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://ricjaipur.org";

export const metadata: Metadata = {
  title: "Facilities",
  description: "Explore world-class facilities at Rajasthan International Centre (RIC) Jaipur — Main Auditorium, Convention Hall, Exhibition Hall, Conference Rooms, VIP Lounges, and Parking.",
  openGraph: {
    title: "Facilities at Rajasthan International Centre | RIC Jaipur",
    description: "State-of-the-art venues including auditorium, convention hall, exhibition space, conference rooms, and VIP lounges at RIC Jaipur.",
    images: [{ url: "https://picsum.photos/seed/facilities-hero/1200/600", width: 1200, height: 600, alt: "RIC Facilities" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "RIC Jaipur Facilities",
    description: "Explore world-class event venues at Rajasthan International Centre.",
  },
  alternates: { canonical: `${BASE_URL}/facilities` },
};

export default function FacilitiesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
