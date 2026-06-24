import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/hooks/use-auth";
import { QueryProvider } from "@/components/query-provider";
import { EventsProvider } from "@/app/admin/events/events-provider";
import { MemberAuthProvider } from "@/hooks/use-member-auth";
import { ErrorBoundary } from "@/components/error-boundary";
import { ScrollToTop } from "@/components/scroll-to-top";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://ricjaipur.org";
const siteName = "Rajasthan International Centre";
const siteDescription = "A premier cultural institution in Jaipur, Rajasthan — hosting world-class events, conferences, exhibitions, and performances at state-of-the-art venues.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteName,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  keywords: ["Rajasthan International Centre", "RIC Jaipur", "Jaipur events", "conference venue Jaipur", "cultural centre Rajasthan", "Jaipur auditorium", "event booking Jaipur", "exhibition hall Jaipur"],
  authors: [{ name: "Rajasthan International Centre" }],
  creator: "Rajasthan International Centre",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName,
    title: siteName,
    description: siteDescription,
    images: [{ url: "/ric-logo.png", width: 512, height: 512, alt: "RIC Logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteName,
    description: siteDescription,
    images: ["/ric-logo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION || undefined,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={cn(
          "min-h-screen bg-background font-sans antialiased",
          inter.variable
        )}
      >
        <QueryProvider>
          <ThemeProvider
              attribute="class"
              defaultTheme="light"
              enableSystem
              disableTransitionOnChange
          >
            <AuthProvider>
              <ErrorBoundary fallbackTitle="Events Unavailable" fallbackDescription="Could not load events. Please try again later.">
                <EventsProvider>
                  <MemberAuthProvider>
                    <ScrollToTop />
                    {children}
                    <Toaster />
                  </MemberAuthProvider>
                </EventsProvider>
              </ErrorBoundary>
            </AuthProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
