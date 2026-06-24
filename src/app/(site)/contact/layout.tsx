import type { Metadata } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://ricjaipur.org";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with Rajasthan International Centre (RIC) Jaipur. Contact our team for event inquiries, venue bookings, partnerships, and general information.",
  openGraph: {
    title: "Contact Rajasthan International Centre | RIC Jaipur",
    description: "Reach out to RIC Jaipur for event inquiries, venue bookings, and partnerships.",
    images: [{ url: "https://picsum.photos/seed/contact-hero/1200/600", width: 1200, height: 600, alt: "Contact RIC" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact RIC Jaipur",
    description: "Get in touch with Rajasthan International Centre.",
  },
  alternates: { canonical: `${BASE_URL}/contact` },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
