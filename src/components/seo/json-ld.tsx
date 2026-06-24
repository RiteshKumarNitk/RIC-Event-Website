/**
 * Schema.org JSON-LD Structured Data Components.
 * Inject these into page layouts to improve AI-search visibility and rich results.
 */

// ─── Organization Schema ───

export function OrganizationJsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": "https://ricjaipur.org/#organization",
    name: "Rajasthan International Centre",
    alternateName: "RIC Jaipur",
    url: "https://ricjaipur.org",
    logo: "https://ricjaipur.org/ric-logo.png",
    description:
      "A premier cultural institution in Jaipur, Rajasthan — hosting world-class events, conferences, exhibitions, and performances.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Jhalana Institutional Area, Jhalana Doongri",
      addressLocality: "Jaipur",
      addressRegion: "Rajasthan",
      postalCode: "302004",
      addressCountry: "IN",
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+91-141-1234567",
      contactType: "customer service",
      email: "contact@ricjaipur.in",
      availableLanguage: ["English", "Hindi"],
    },
    sameAs: [],
    foundingDate: "2015",
    areaServed: { "@type": "City", name: "Jaipur" },
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

// ─── Event Schema ───

export function EventJsonLd({
  name,
  description,
  startDate,
  endDate,
  location,
  image,
  organizerName = "Rajasthan International Centre",
  eventStatus = "EventScheduled",
  offers,
}: {
  name: string;
  description: string;
  startDate: string;
  endDate?: string;
  location: { name: string; address: string };
  image?: string;
  organizerName?: string;
  eventStatus?: string;
  offers?: { price: number; currency?: string; availability?: string; url?: string };
}) {
  const schema: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "Event",
    name,
    description,
    startDate,
    endDate: endDate || startDate,
    eventStatus: `https://schema.org/${eventStatus}`,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: location.name,
      address: {
        "@type": "PostalAddress",
        streetAddress: location.address,
        addressLocality: "Jaipur",
        addressRegion: "Rajasthan",
        addressCountry: "IN",
      },
    },
    organizer: {
      "@type": "Organization",
      name: organizerName,
      url: "https://ricjaipur.org",
    },
  };

  if (image) {
    schema.image = image;
  }

  if (offers) {
    schema.offers = {
      "@type": "Offer",
      price: offers.price,
      priceCurrency: offers.currency || "INR",
      availability: `https://schema.org/${offers.availability || "InStock"}`,
      url: offers.url || "https://ricjaipur.org/events",
    };
  }

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

// ─── Place / Venue Schema ───

export function PlaceJsonLd({
  name,
  description,
  image,
  capacity,
  features = [],
}: {
  name: string;
  description: string;
  image?: string;
  capacity?: string;
  features?: string[];
}) {
  const schema: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "Place",
    name,
    description,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Jhalana Institutional Area, Jhalana Doongri",
      addressLocality: "Jaipur",
      addressRegion: "Rajasthan",
      postalCode: "302004",
      addressCountry: "IN",
    },
    containedInPlace: {
      "@type": "Place",
      name: "Rajasthan International Centre",
      url: "https://ricjaipur.org",
    },
  };

  if (image) schema.image = image;
  if (capacity) schema.maximumAttendeeCapacity = parseInt(capacity.replace(/[^0-9]/g, ""), 10) || undefined;
  if (features.length > 0) schema.amenityFeature = features.map((f) => ({ "@type": "LocationFeatureSpecification", name: f }));

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

// ─── FAQ Schema ───

export function FaqJsonLd(questions: { question: string; answer: string }[]) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map((q) => ({
      "@type": "Question",
      name: q.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: q.answer,
      },
    })),
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

// ─── BreadcrumbList Schema ───

export function BreadcrumbJsonLd(items: { name: string; url: string }[]) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}
