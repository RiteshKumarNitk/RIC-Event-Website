import type { Metadata } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://ricjaipur.org";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Browse the RIC Jaipur gallery showcasing conferences, government events, exhibitions, cultural programs, and corporate events hosted at Rajasthan International Centre.",
  openGraph: {
    title: "Gallery | Rajasthan International Centre",
    description: "A visual journey through events, conferences, and memorable moments at RIC Jaipur.",
    images: [{ url: "https://picsum.photos/seed/gallery-hero/1200/600", width: 1200, height: 600, alt: "RIC Gallery" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "RIC Jaipur Gallery",
    description: "A visual journey through events at Rajasthan International Centre.",
  },
  alternates: { canonical: `${BASE_URL}/gallery` },
};

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
