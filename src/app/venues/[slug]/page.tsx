import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PlaceJsonLd, FaqJsonLd, BreadcrumbJsonLd, OrganizationJsonLd } from "@/components/seo/json-ld";
import { CheckCircle2, ArrowRight, Building2, Users, Monitor, Wifi, Sparkles } from "lucide-react";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://ricjaipur.org";

// Venue data — single source of truth for SEO pages
const venues: Record<string, {
  name: string;
  tagline: string;
  description: string;
  longDescription: string;
  capacity: string;
  features: string[];
  amenities: string[];
  image: string;
  faqs: { question: string; answer: string }[];
}> = {
  "auditorium": {
    name: "Main Auditorium",
    tagline: "Jaipur's Premier Performance Venue",
    description: "State-of-the-art auditorium with world-class acoustics, professional lighting, and seating for 1,200 guests at the Rajasthan International Centre.",
    longDescription: "The Main Auditorium at RIC Jaipur is a world-class performance venue featuring cutting-edge acoustic design, professional-grade stage lighting, and comfortable seating for 1,200 guests. Ideal for concerts, theater productions, film screenings, conferences, and large-scale presentations. The auditorium includes a green room, backstage loading area, 4K projection system, and simultaneous interpretation booths.",
    capacity: "1,200 seats",
    features: ["World-class acoustics", "Professional stage lighting", "Dolby Atmos sound", "4K projection", "Green room", "Interpretation booth"],
    amenities: ["Air Conditioning", "Wheelchair Access", "Backstage Area", "VIP Lounge", "Parking"],
    image: "https://picsum.photos/seed/auditorium-seo/1200/600",
    faqs: [
      { question: "What is the capacity of the RIC Main Auditorium?", answer: "The Main Auditorium at Rajasthan International Centre seats 1,200 guests comfortably across multiple tiers." },
      { question: "What events can be hosted at the RIC Auditorium?", answer: "The auditorium is suitable for concerts, theater performances, film screenings, conferences, seminars, award ceremonies, and cultural events." },
      { question: "What technical equipment is available?", answer: "The auditorium features Dolby Atmos surround sound, professional LED stage lighting, a 4K projection system with a 30ft screen, and simultaneous interpretation booths." },
      { question: "Is the auditorium wheelchair accessible?", answer: "Yes, the auditorium is fully wheelchair accessible with designated seating areas and accessible entrances." },
      { question: "How can I book the auditorium?", answer: "You can submit a venue booking inquiry through our website or contact our events team at contact@ricjaipur.in." },
    ],
  },
  "convention-hall": {
    name: "Convention Hall",
    tagline: "Flexible Conference & Exhibition Space",
    description: "A versatile convention center in Jaipur designed for conferences, trade shows, exhibitions, and corporate events with modular space configurations.",
    longDescription: "The Convention Hall at RIC is a versatile 10,000 sq ft space designed for conferences, trade shows, exhibitions, and corporate events. Featuring modular partition walls, exhibition-grade flooring, dedicated high-speed WiFi (1 Gbps), and multiple breakout room configurations, it's the ideal venue for events of all sizes.",
    capacity: "500-800 guests",
    features: ["Modular partition walls", "Exhibition-grade flooring", "1 Gbps dedicated WiFi", "Video conferencing", "Breakout rooms", "Pre-function lounge"],
    amenities: ["Air Conditioning", "High-Speed WiFi", "Video Conferencing", "Catering Kitchen", "Valet Parking"],
    image: "https://picsum.photos/seed/convention-seo/1200/600",
    faqs: [
      { question: "What is the capacity of the Convention Hall?", answer: "The Convention Hall can accommodate 500-800 guests depending on the seating configuration." },
      { question: "Can the hall be divided into smaller sections?", answer: "Yes, the hall features modular partition walls that allow it to be divided into smaller sections for breakout sessions or parallel events." },
      { question: "What audio-visual equipment is included?", answer: "The hall includes video conferencing systems, wireless presentation technology, high-speed WiFi, and professional audio equipment." },
      { question: "Is catering available?", answer: "Yes, the Convention Hall has an adjacent catering kitchen and we work with partner vendors to provide catering services." },
    ],
  },
  "exhibition-hall": {
    name: "Exhibition Hall",
    tagline: "Expansive Trade Show & Expo Venue",
    description: "A column-free 20,000 sq ft exhibition space for trade shows, product launches, art exhibitions, and cultural showcases at RIC Jaipur.",
    longDescription: "The Exhibition Hall at RIC is a 20,000 sq ft column-free space ideal for trade shows, product launches, art exhibitions, and cultural showcases. With floor load capacity of 5 kN/m², modular booth infrastructure, and drive-in access for large exhibits, it offers maximum flexibility for event organizers.",
    capacity: "1,000+ visitors",
    features: ["Column-free design", "5 kN/m² floor load", "Modular booths", "Integrated power/data", "Drive-in access", "Climate controlled"],
    amenities: ["Air Conditioning", "Loading Bay", "Overhead Rigging", "Storage Areas", "Parking"],
    image: "https://picsum.photos/seed/exhibition-seo/1200/600",
    faqs: [
      { question: "How large is the Exhibition Hall?", answer: "The Exhibition Hall spans 20,000 sq ft of column-free space, providing maximum flexibility for booth layouts." },
      { question: "What is the floor load capacity?", answer: "The floor load capacity is 5 kN/m², suitable for heavy exhibits, machinery, and large displays." },
      { question: "Is there drive-in access for exhibits?", answer: "Yes, the hall has drive-in access for loading and unloading large exhibits and equipment." },
      { question: "What utilities are available for exhibitors?", answer: "Integrated power and data floor boxes are available throughout the hall, along with overhead rigging points rated for 500kg." },
    ],
  },
  "conference-rooms": {
    name: "Conference Rooms",
    tagline: "Purpose-Built Meeting Spaces",
    description: "Fully-equipped conference rooms in Jaipur for board meetings, workshops, seminars, and training sessions at the Rajasthan International Centre.",
    longDescription: "RIC Jaipur offers a variety of fully-equipped conference rooms for board meetings, workshops, seminars, and training sessions. Each room features 75-inch 4K interactive touch displays, wireless presentation systems, video conferencing capabilities (Zoom, Teams, Google Meet), and soundproof acoustic walls.",
    capacity: "10-100 guests",
    features: ["75\" 4K interactive displays", "Wireless presentation", "Video conferencing", "Soundproof walls", "Individual climate control", "Dedicated concierge"],
    amenities: ["Air Conditioning", "WiFi", "Video Conferencing", "Whiteboard", "Catering Service"],
    image: "https://picsum.photos/seed/conference-seo/1200/600",
    faqs: [
      { question: "What sizes are the conference rooms?", answer: "We offer multiple room sizes accommodating 10, 30, 50, and 100 guests." },
      { question: "What technology is in the rooms?", answer: "Each room has a 75-inch 4K interactive touch display, wireless presentation system (AirPlay, Miracast), and video conferencing capabilities." },
      { question: "Can I host a hybrid event?", answer: "Yes, our video conferencing systems support Zoom, Microsoft Teams, and Google Meet for hybrid events." },
    ],
  },
  "vip-lounges": {
    name: "VIP Lounges",
    tagline: "Exclusive Spaces for Distinguished Guests",
    description: "Premium VIP lounges at RIC Jaipur for private receptions, VIP gatherings, and exclusive events with personalized butler service.",
    longDescription: "Our VIP Lounges at RIC Jaipur offer the highest level of comfort and privacy for distinguished guests. Featuring private entrances, dedicated security, personalized butler service, curated catering, and panoramic city views, these lounges are perfect for exclusive gatherings and VIP receptions.",
    capacity: "20-60 guests",
    features: ["Private entrance", "Personalized butler service", "Curated catering", "Luxury furnishings", "Panoramic city views", "Dedicated WiFi"],
    amenities: ["Air Conditioning", "Private Restroom", "Secure Storage", "Bar Service", "Valet Parking"],
    image: "https://picsum.photos/seed/vip-seo/1200/600",
    faqs: [
      { question: "What is the capacity of the VIP Lounges?", answer: "The VIP Lounges can accommodate 20-60 guests depending on the specific lounge configuration." },
      { question: "What services are included?", answer: "Services include personalized butler service, curated catering and bar, dedicated high-speed internet, and private security." },
      { question: "Is the lounge accessible?", answer: "Yes, all VIP Lounges are fully wheelchair accessible with private elevator access." },
    ],
  },
};

export async function generateStaticParams() {
  return Object.keys(venues).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const venue = venues[params.slug];
  if (!venue) return { title: "Venue Not Found" };

  return {
    title: venue.name,
    description: venue.description,
    openGraph: {
      title: `${venue.name} | Rajasthan International Centre`,
      description: venue.description,
      images: [{ url: venue.image, width: 1200, height: 600, alt: venue.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: venue.name,
      description: venue.description,
      images: [venue.image],
    },
    alternates: { canonical: `${BASE_URL}/venues/${params.slug}` },
    keywords: [venue.name, "RIC Jaipur", "venue booking Jaipur", "conference venue", "event space Jaipur", params.slug.replace(/-/g, " ")],
  };
}

export default function VenuePage({ params }: { params: { slug: string } }) {
  const venue = venues[params.slug];
  if (!venue) return <div className="container py-20 text-center"><h1 className="text-3xl font-bold">Venue Not Found</h1></div>;

  return (
    <>
      <OrganizationJsonLd />
      <PlaceJsonLd name={venue.name} description={venue.description} image={venue.image} capacity={venue.capacity} features={venue.features} />
      <FaqJsonLd questions={venue.faqs} />
      <BreadcrumbJsonLd items={[
        { name: "Home", url: BASE_URL },
        { name: "Venues", url: `${BASE_URL}/facilities` },
        { name: venue.name, url: `${BASE_URL}/venues/${params.slug}` },
      ]} />

      <div className="bg-background">
        {/* Hero */}
        <section className="relative h-[40vh] min-h-[300px] bg-black overflow-hidden">
          <Image src={venue.image} alt={venue.name} fill className="object-cover opacity-60" priority />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
          <div className="container relative h-full flex flex-col items-center justify-center text-center px-4">
            <Badge variant="secondary" className="mb-4 bg-white/10 backdrop-blur-md border-white/20 text-white">
              <Building2 className="h-3 w-3 mr-1.5" /> {venue.tagline}
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white">{venue.name}</h1>
            <p className="mt-3 text-lg text-white/70 max-w-2xl">{venue.description}</p>
          </div>
        </section>

        <div className="container mx-auto px-4 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              <section>
                <h2 className="text-2xl font-bold mb-4">About This Venue</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">{venue.longDescription}</p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">Features & Amenities</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {venue.features.map((f, i) => (
                    <div key={i} className="flex items-center gap-2.5 p-3 rounded-lg bg-muted/50">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-sm">{f}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">Frequently Asked Questions</h2>
                <div className="space-y-3">
                  {venue.faqs.map((faq, i) => (
                    <details key={i} className="group rounded-xl border p-4 open:bg-accent/20 transition-colors">
                      <summary className="font-semibold text-sm cursor-pointer list-none flex items-center justify-between">
                        {faq.question}
                        <Sparkles className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                      </summary>
                      <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{faq.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              <Card>
                <CardContent className="p-6 text-center space-y-4">
                  <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                    <Users className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Capacity</p>
                    <p className="text-2xl font-bold">{venue.capacity}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {venue.amenities.map((a, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">{a}</Badge>
                    ))}
                  </div>
                  <Button asChild className="w-full" size="lg">
                    <Link href="/venue-booking">Book This Venue <ArrowRight className="ml-2 h-4 w-4" /></Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/facilities">View All Venues</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
