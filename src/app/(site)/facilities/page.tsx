"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  CheckCircle2, Users, Monitor, Lightbulb, Wifi,
  Mic, Video, ArmchairIcon, Accessibility, Car, Utensils,
  ArrowRight, Building2, Sparkles
} from "lucide-react";

const facilities = [
  {
    id: "auditorium",
    name: "Main Auditorium",
    tagline: "State-of-the-art performance venue",
    description: "Our flagship auditorium features world-class acoustics, professional lighting systems, and comfortable seating for 1,200 guests. Perfect for concerts, theater productions, film screenings, and large-scale presentations.",
    capacity: "1,200 seats",
    size: "15,000 sq ft",
    image: "https://picsum.photos/seed/auditorium-main/1200/600",
    features: [
      "World-class acoustic design",
      "Professional stage lighting (LED + moving heads)",
      "Dolby Atmos surround sound",
      "Retractable seating configuration",
      "Green room with vanity suites",
      "Backstage loading area",
      "4K projection system with 30ft screen",
      "Simultaneous interpretation booth",
    ],
    amenities: [
      { icon: Users, label: "1,200 Seats" },
      { icon: Mic, label: "Professional Audio" },
      { icon: Monitor, label: "4K Projection" },
      { icon: Lightbulb, label: "Stage Lighting" },
    ],
  },
  {
    id: "convention-hall",
    name: "Convention Hall",
    tagline: "Flexible space for conferences & exhibitions",
    description: "A versatile convention center designed to host conferences, trade shows, exhibitions, and corporate events. The modular space can be configured to suit events of all sizes and formats.",
    capacity: "500-800 guests",
    size: "10,000 sq ft",
    image: "https://picsum.photos/seed/convention-hall/1200/600",
    features: [
      "Modular partition walls for flexible layouts",
      "Built-in exhibition-grade flooring",
      "High-speed WiFi (1 Gbps dedicated)",
      "Multiple breakout room configurations",
      "Dedicated registration & reception area",
      "Loading bay with freight elevator",
      "Advanced HVAC system for large gatherings",
      "Pre-function networking lounge",
    ],
    amenities: [
      { icon: Users, label: "800 Capacity" },
      { icon: Wifi, label: "1 Gbps WiFi" },
      { icon: Video, label: "Video Conferencing" },
      { icon: Car, label: "Valet Parking" },
    ],
  },
  {
    id: "exhibition-hall",
    name: "Exhibition Hall",
    tagline: "Expansive space for trade shows & expos",
    description: "A sprawling exhibition space ideal for trade shows, product launches, art exhibitions, and cultural showcases. The column-free design provides maximum flexibility for booth layouts and displays.",
    capacity: "1,000+ visitors",
    size: "20,000 sq ft",
    image: "https://picsum.photos/seed/exhibition-hall/1200/600",
    features: [
      "Column-free open floor plan",
      "Floor load capacity: 5 kN/m²",
      "Modular booth infrastructure",
      "Integrated power & data floor boxes",
      "Drive-in access for large exhibits",
      "Climate-controlled environment",
      "Overhead rigging points (500kg capacity)",
      "Adjacent storage & prep areas",
    ],
    amenities: [
      { icon: Building2, label: "20,000 sq ft" },
      { icon: Lightbulb, label: "Adjustable Lighting" },
      { icon: Wifi, label: "Dedicated Bandwidth" },
      { icon: Utensils, label: "Catering Ready" },
    ],
  },
  {
    id: "conference-rooms",
    name: "Conference Rooms",
    tagline: "Purpose-built meeting spaces",
    description: "A variety of fully-equipped conference rooms suitable for board meetings, workshops, seminars, and training sessions. Each room is outfitted with the latest audio-visual technology.",
    capacity: "10-100 guests",
    size: "Various (300-1,500 sq ft)",
    image: "https://picsum.photos/seed/conference-room/1200/600",
    features: [
      "Multiple room sizes (10, 30, 50, 100 pax)",
      "75\" 4K interactive touch displays",
      "Wireless presentation system (AirPlay, Miracast)",
      "Video conferencing (Zoom, Teams, Google Meet)",
      "Whiteboard & flip chart stations",
      "Soundproof acoustic walls",
      "Individual climate control",
      "Dedicated concierge service",
    ],
    amenities: [
      { icon: Monitor, label: "75\" 4K Displays" },
      { icon: Video, label: "Video Conferencing" },
      { icon: Wifi, label: "High-Speed WiFi" },
      { icon: Mic, label: "Conference Mic System" },
    ],
  },
  {
    id: "vip-lounges",
    name: "VIP Lounges",
    tagline: "Exclusive spaces for distinguished guests",
    description: "Premium lounges designed for VIP receptions, private meetings, and exclusive gatherings. Offering the highest level of comfort, privacy, and personalized service.",
    capacity: "20-60 guests",
    size: "500-1,200 sq ft",
    image: "https://picsum.photos/seed/vip-lounge/1200/600",
    features: [
      "Private entrance & dedicated security",
      "Personalized butler service",
      "Curated catering & bar service",
      "Luxury furnishings & decor",
      "Private restroom facilities",
      "Dedicated high-speed internet line",
      "Panoramic city views",
      "Secure storage for valuables",
    ],
    amenities: [
      { icon: ArmchairIcon, label: "Luxury Seating" },
      { icon: Utensils, label: "Curated Catering" },
      { icon: Wifi, label: "Private WiFi" },
      { icon: Accessibility, label: "Wheelchair Access" },
    ],
  },
  {
    id: "parking",
    name: "Parking Facilities",
    tagline: "Secure & convenient parking",
    description: "Ample parking facilities with dedicated spaces for VIPs, disabled guests, and event staff. Our multi-level parking structure ensures convenient access to all venues.",
    capacity: "500+ vehicles",
    size: "Multi-level structure",
    image: "https://picsum.photos/seed/parking-facility/1200/600",
    features: [
      "500+ car parking capacity",
      "Dedicated VIP parking zone",
      "EV charging stations (10 points)",
      "Covered parking for all vehicles",
      "24/7 security with CCTV surveillance",
      "Shuttle service within campus",
      "Bicycle parking & sharing station",
      "Valet parking available on request",
    ],
    amenities: [
      { icon: Car, label: "500+ Spots" },
      { icon: Accessibility, label: "Disabled Access" },
      { icon: Monitor, label: "CCTV Security" },
      { icon: Lightbulb, label: "EV Charging" },
    ],
  },
];

export default function FacilitiesPage() {
  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="relative h-[45vh] min-h-[320px] bg-black overflow-hidden">
        <Image
          src="https://picsum.photos/seed/facilities-hero/1800/600"
          alt="RIC Facilities"
          fill
          className="object-cover opacity-60"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="container relative h-full flex flex-col items-center justify-center text-center px-4">
          <Badge variant="secondary" className="mb-4 bg-white/10 backdrop-blur-md border-white/20 text-white">
            <Building2 className="h-3 w-3 mr-1.5" />
            World-Class Infrastructure
          </Badge>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white">
            Our Facilities
          </h1>
          <p className="mt-3 text-lg text-white/70 max-w-2xl">
            State-of-the-art venues designed to host world-class events, conferences, and performances
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-16">
        {/* Quick Overview Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-16">
          {facilities.map((f) => (
            <Link
              key={f.id}
              href={`#${f.id}`}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border bg-card hover:bg-accent/50 hover:border-primary/30 transition-all group"
            >
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Building2 className="h-5 w-5 text-primary" />
              </div>
              <span className="text-xs font-medium text-center leading-tight">{f.name}</span>
            </Link>
          ))}
        </div>

        {/* Facilities Detail */}
        <div className="space-y-24">
          {facilities.map((facility, index) => (
            <section key={facility.id} id={facility.id} className="scroll-mt-24">
              <div className={`flex flex-col lg:flex-row gap-8 lg:gap-12 items-center ${index % 2 === 1 ? 'lg:flex-row-reverse' : ''}`}>
                {/* Image */}
                <div className={`relative h-[350px] lg:h-[450px] rounded-2xl overflow-hidden shadow-xl ${index % 2 === 1 ? 'lg:order-last' : ''}`}>
                  <Image
                    src={facility.image}
                    alt={facility.name}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                  <div className="absolute bottom-4 left-4">
                    <Badge className="bg-white/20 backdrop-blur-md text-white border-white/30">
                      {facility.size}
                    </Badge>
                  </div>
                </div>

                {/* Content */}
                <div className={index % 2 === 1 ? 'lg:order-first' : ''}>
                  <Badge variant="outline" className="mb-3">
                    <Sparkles className="h-3 w-3 mr-1.5" />
                    {facility.tagline}
                  </Badge>
                  <h2 className="text-3xl md:text-4xl font-bold mb-3">{facility.name}</h2>
                  <p className="text-lg text-muted-foreground leading-relaxed mb-6">
                    {facility.description}
                  </p>

                  {/* Amenity badges */}
                  <div className="flex flex-wrap gap-3 mb-6">
                    {facility.amenities.map((amenity, i) => (
                      <div key={i} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted text-sm">
                        <amenity.icon className="h-4 w-4 text-primary" />
                        <span className="font-medium">{amenity.label}</span>
                      </div>
                    ))}
                  </div>

                  {/* Features list */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {facility.features.map((feature, i) => (
                      <div key={i} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <span className="text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-8">
                    <Button asChild>
                      <Link href="/contact">
                        Inquire About This Venue
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </section>
          ))}
        </div>

        {/* CTA */}
        <section className="mt-24">
          <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border-primary/20 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-80 h-80 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
            <CardContent className="p-12 text-center relative">
              <h2 className="text-3xl md:text-4xl font-bold mb-3">Book a Facility</h2>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-8">
                Ready to host your event at RIC? Contact our team for personalized assistance and availability.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button asChild size="lg">
                  <Link href="/contact">
                    Submit Inquiry
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/events">
                    Browse Events
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
