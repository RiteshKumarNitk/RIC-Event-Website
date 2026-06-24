"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { submitVenueInquiry, checkVenueAvailability, getVenueList } from "@/app/actions/venue-actions";
import {
  Building2, Calendar, Users, IndianRupee, CheckCircle2,
  Loader2, ArrowRight, MapPin, Sparkles, Search, Clock
} from "lucide-react";

const inquirySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().min(10, "Phone must be at least 10 digits."),
  organization: z.string().optional(),
  venueType: z.enum(["auditorium", "convention-hall", "exhibition-hall", "conference-rooms", "vip-lounges", "other"]),
  eventType: z.enum(["conference", "exhibition", "cultural", "corporate", "government", "wedding", "other"]),
  expectedAudience: z.coerce.number().min(1, "At least 1 attendee expected.").optional(),
  preferredDate: z.string().optional(),
  budget: z.string().optional(),
  message: z.string().min(10, "Please provide at least 10 characters describing your requirements."),
});

type InquiryForm = z.infer<typeof inquirySchema>;

const venueOptions = [
  { value: "auditorium", label: "Main Auditorium", capacity: "1,200 seats" },
  { value: "convention-hall", label: "Convention Hall", capacity: "800 guests" },
  { value: "exhibition-hall", label: "Exhibition Hall", capacity: "1,000+ visitors" },
  { value: "conference-rooms", label: "Conference Rooms", capacity: "10-100 pax" },
  { value: "vip-lounges", label: "VIP Lounges", capacity: "20-60 guests" },
  { value: "other", label: "Other Space", capacity: "Custom" },
];

const eventTypeOptions = [
  { value: "conference", label: "Conference / Seminar" },
  { value: "exhibition", label: "Exhibition / Trade Show" },
  { value: "cultural", label: "Cultural Program" },
  { value: "corporate", label: "Corporate Event" },
  { value: "government", label: "Government Event" },
  { value: "wedding", label: "Wedding / Social" },
  { value: "other", label: "Other" },
];

export default function VenueBookingPage() {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  // Availability check state
  const [availVenue, setAvailVenue] = useState("");
  const [availDate, setAvailDate] = useState("");
  const [availResult, setAvailResult] = useState<{
    available: boolean;
    reason?: string;
    venueName?: string;
    maxCapacity?: number;
  } | null>(null);
  const [checkingAvail, setCheckingAvail] = useState(false);

  const form = useForm<InquiryForm>({
    resolver: zodResolver(inquirySchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      organization: "",
      venueType: undefined,
      eventType: undefined,
      expectedAudience: undefined,
      preferredDate: "",
      budget: "",
      message: "",
    },
  });

  async function onSubmit(values: InquiryForm) {
    setSubmitting(true);
    const res = await submitVenueInquiry(values);
    setSubmitting(false);

    if (res.success) {
      setSubmitted(true);
      setSubmittedId(res.inquiryId || null);
      toast({
        title: "Inquiry Submitted!",
        description: "Our team will review your request and get back to you within 24-48 hours.",
      });
    } else {
      toast({
        variant: "destructive",
        title: "Error",
        description: res.error || "Failed to submit inquiry.",
      });
    }
  }

  async function handleCheckAvailability() {
    if (!availVenue || !availDate) return;
    setCheckingAvail(true);
    setAvailResult(null);
    const res = await checkVenueAvailability(availVenue, availDate);
    setCheckingAvail(false);

    if (res.success && res.availability) {
      setAvailResult({
        available: res.availability.available,
        reason: res.availability.reason,
        venueName: res.availability.venueName,
        maxCapacity: res.availability.maxCapacity,
      });
    } else {
      toast({
        variant: "destructive",
        title: "Error",
        description: res.error || "Failed to check availability.",
      });
    }
  }

  if (submitted) {
    return (
      <div className="bg-background">
        <div className="container mx-auto max-w-2xl px-4 py-20 text-center">
          <div className="mx-auto h-20 w-20 rounded-full bg-green-100 flex items-center justify-center mb-6">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold mb-3">Inquiry Submitted!</h1>
          <p className="text-lg text-muted-foreground mb-2">
            Thank you for your interest in RIC venues.
          </p>
          <p className="text-muted-foreground mb-6">
            Our team will review your request and contact you within 24-48 hours.
          </p>
          {submittedId && (
            <p className="text-sm text-muted-foreground mb-8 font-mono">
              Reference ID: {submittedId}
            </p>
          )}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button asChild>
              <Link href="/">Return Home</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/events">Browse Events</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="relative h-[30vh] min-h-[240px] bg-black overflow-hidden">
        <Image
          src="https://picsum.photos/seed/venue-booking-hero/1800/600"
          alt="Book a Venue"
          fill
          className="object-cover opacity-50"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="container relative h-full flex flex-col items-center justify-center text-center px-4">
          <Badge variant="secondary" className="mb-4 bg-white/10 backdrop-blur-md border-white/20 text-white">
            <Building2 className="h-3 w-3 mr-1.5" />
            Book a Venue
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-white">Reserve Your Space</h1>
          <p className="mt-3 text-lg text-white/70 max-w-xl">
            Submit an inquiry and our team will help you find the perfect venue
          </p>
        </div>
      </section>

      <div className="container mx-auto max-w-5xl px-4 py-12">
        <Tabs defaultValue="inquiry" className="w-full">
          <TabsList className="w-full max-w-md mx-auto grid grid-cols-2 mb-8">
            <TabsTrigger value="inquiry" className="gap-2">
              <Building2 className="h-4 w-4" /> New Inquiry
            </TabsTrigger>
            <TabsTrigger value="availability" className="gap-2">
              <Search className="h-4 w-4" /> Check Availability
            </TabsTrigger>
          </TabsList>

          {/* Inquiry Form Tab */}
          <TabsContent value="inquiry">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
              {/* Form */}
              <div className="lg:col-span-3">
                <Card>
                  <CardHeader>
                    <CardTitle>Venue Inquiry Form</CardTitle>
                    <CardDescription>
                      Tell us about your event and we&apos;ll create a custom proposal
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem><FormLabel>Full Name *</FormLabel><FormControl><Input {...field} placeholder="John Doe" /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="organization" render={({ field }) => (
                            <FormItem><FormLabel>Organization</FormLabel><FormControl><Input {...field} placeholder="Company or Institution" /></FormControl><FormMessage /></FormItem>
                          )} />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField control={form.control} name="email" render={({ field }) => (
                            <FormItem><FormLabel>Email *</FormLabel><FormControl><Input {...field} type="email" placeholder="you@example.com" /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="phone" render={({ field }) => (
                            <FormItem><FormLabel>Phone *</FormLabel><FormControl><Input {...field} placeholder="+91 98765 43210" /></FormControl><FormMessage /></FormItem>
                          )} />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField control={form.control} name="venueType" render={({ field }) => (
                            <FormItem><FormLabel>Venue *</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Select venue" /></SelectTrigger></FormControl>
                                <SelectContent>
                                  {venueOptions.map((v) => (
                                    <SelectItem key={v.value} value={v.value}>
                                      {v.label} — {v.capacity}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={form.control} name="eventType" render={({ field }) => (
                            <FormItem><FormLabel>Event Type *</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                                <SelectContent>
                                  {eventTypeOptions.map((e) => (
                                    <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )} />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <FormField control={form.control} name="expectedAudience" render={({ field }) => (
                            <FormItem><FormLabel>Expected Audience</FormLabel>
                              <FormControl><Input {...field} type="number" min={1} placeholder="e.g. 200" onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={form.control} name="preferredDate" render={({ field }) => (
                            <FormItem><FormLabel>Preferred Date</FormLabel>
                              <FormControl><Input {...field} type="date" /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={form.control} name="budget" render={({ field }) => (
                            <FormItem><FormLabel>Budget Range</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Select range" /></SelectTrigger></FormControl>
                                <SelectContent>
                                  {["Under ₹25,000", "₹25k - ₹50k", "₹50k - ₹1L", "₹1L - ₹2L", "₹2L - ₹5L", "₹5L+", "Not sure"].map((b) => (
                                    <SelectItem key={b} value={b}>{b}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )} />
                        </div>

                        <FormField control={form.control} name="message" render={({ field }) => (
                          <FormItem><FormLabel>Requirements *</FormLabel>
                            <FormControl><Textarea {...field} rows={5} placeholder="Describe your event requirements, setup needs, catering, AV equipment, etc." /></FormControl>
                            <FormDescription>Include any special requirements or questions</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )} />

                        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                          {submitting ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...</>
                          ) : (
                            <><Building2 className="mr-2 h-4 w-4" /> Submit Inquiry</>
                          )}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </div>

              {/* Sidebar Info */}
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader><CardTitle className="text-lg">Why Book with RIC?</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    {[
                      { icon: Building2, label: "World-Class Venues", desc: "State-of-the-art facilities for every occasion" },
                      { icon: Users, label: "Expert Support", desc: "Dedicated event coordination team" },
                      { icon: Calendar, label: "Flexible Scheduling", desc: "We work around your timeline" },
                      { icon: IndianRupee, label: "Competitive Pricing", desc: "Transparent pricing with no hidden costs" },
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                          <item.icon className="h-4.5 w-4.5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{item.label}</p>
                          <p className="text-xs text-muted-foreground">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-lg">What Happens Next?</CardTitle></CardHeader>
                  <CardContent>
                    <ol className="space-y-4">
                      {[
                        { step: "1", title: "Submit Inquiry", desc: "Fill out the form with your event details" },
                        { step: "2", title: "Review & Quote", desc: "Our team reviews and provides a custom quote within 24-48 hours" },
                        { step: "3", title: "Confirm Booking", desc: "Accept the quote and confirm your reservation" },
                        { step: "4", title: "Event Day!", desc: "We handle logistics — you enjoy a seamless event" },
                      ].map((item, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <span className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold shrink-0">
                            {item.step}
                          </span>
                          <div>
                            <p className="font-medium text-sm">{item.title}</p>
                            <p className="text-xs text-muted-foreground">{item.desc}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Availability Check Tab */}
          <TabsContent value="availability">
            <Card className="max-w-2xl mx-auto">
              <CardHeader>
                <CardTitle>Check Venue Availability</CardTitle>
                <CardDescription>
                  Check if a venue is available on your preferred date
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <FormLabel>Venue *</FormLabel>
                    <Select value={availVenue} onValueChange={setAvailVenue}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select venue" />
                      </SelectTrigger>
                      <SelectContent>
                        {venueOptions.slice(0, -1).map((v) => (
                          <SelectItem key={v.value} value={v.value}>
                            {v.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <FormLabel>Date *</FormLabel>
                    <Input
                      type="date"
                      value={availDate}
                      onChange={(e) => setAvailDate(e.target.value)}
                      min={new Date().toISOString().split("T")[0]}
                    />
                  </div>
                </div>

                <Button
                  onClick={handleCheckAvailability}
                  disabled={!availVenue || !availDate || checkingAvail}
                  className="w-full"
                >
                  {checkingAvail ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Checking...</>
                  ) : (
                    <><Search className="mr-2 h-4 w-4" /> Check Availability</>
                  )}
                </Button>

                {availResult && (
                  <div className={`p-4 rounded-lg border ${availResult.available ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
                    <div className="flex items-start gap-3">
                      {availResult.available ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                      ) : (
                        <Calendar className="h-5 w-5 text-amber-600 mt-0.5" />
                      )}
                      <div>
                        <p className={`font-semibold ${availResult.available ? 'text-green-800' : 'text-amber-800'}`}>
                          {availResult.available ? "Venue Available!" : "Not Available"}
                        </p>
                        <p className={`text-sm mt-1 ${availResult.available ? 'text-green-700' : 'text-amber-700'}`}>
                          {availResult.venueName} — {availResult.available
                            ? `This venue is available on this date. Max capacity: ${availResult.maxCapacity?.toLocaleString()}`
                            : availResult.reason || "Please select a different date or venue."}
                        </p>
                        {availResult.available && (
                          <Button asChild size="sm" className="mt-3">
                            <Link href="/venue-booking">
                              Book This Venue <ArrowRight className="ml-1 h-3 w-3" />
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
