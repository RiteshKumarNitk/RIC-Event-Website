"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEvents } from "@/app/admin/events/events-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft, Check, Crown, Info, LogIn, Users, Calendar, Clock, MapPin, IndianRupee, UserPlus } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CheckoutDialog } from "@/components/checkout/checkout-dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useMemberAuth } from "@/hooks/use-member-auth";
import { checkEventCapacity } from "@/app/actions/booking-actions";
import { Skeleton } from "@/components/ui/skeleton";
import type { Seat, SeatSection } from "@/lib/types";
import Link from "next/link";

type RegistrationStep = "form" | "summary";

interface RegistrationEntry {
  id: number;
  type: "MEMBER" | "FAMILY_MEMBER" | "GUEST";
  name: string;
  phone: string;
  email: string;
  price: number;
  isMember: boolean;
  memberId?: string;
  memberIdVerified?: boolean;
}

export default function RegisterPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = params.id as string;
  const { events, loading } = useEvents();
  const { user } = useAuth();
  const { member: loggedInMember, loading: memberLoading } = useMemberAuth();
  const { toast } = useToast();

  const [step, setStep] = useState<RegistrationStep>("form");
  const [slots, setSlots] = useState(1);
  const [registrations, setRegistrations] = useState<RegistrationEntry[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [capacityInfo, setCapacityInfo] = useState<{
    hasCapacity: boolean;
    remaining: number | null;
    totalCapacity: number | null;
  } | null>(null);

  const event = events.find((e) => e.id === id);

  // Determine member pricing
  const memberPricing = useMemo(() => {
    const mp = (event as any)?.memberPricing;
    if (mp) {
      return {
        memberPrice: mp.memberPrice ?? 0,
        familyMemberPrice: mp.familyMemberPrice ?? 0,
        guestPrice: mp.guestPrice ?? 0,
      };
    }
    // Default pricing if not configured
    return {
      memberPrice: 0,
      familyMemberPrice: 0,
      guestPrice: 1000,
    };
  }, [event]);

  const isFreeRegistration = useMemo(() => {
    return memberPricing.memberPrice === 0 && memberPricing.familyMemberPrice === 0 && memberPricing.guestPrice === 0;
  }, [memberPricing]);

  // Move getPriceForType before the useEffect that uses it
  function getPriceForType(type: "MEMBER" | "FAMILY_MEMBER" | "GUEST"): number {
    switch (type) {
      case "MEMBER": return memberPricing.memberPrice;
      case "FAMILY_MEMBER": return memberPricing.familyMemberPrice;
      case "GUEST": return memberPricing.guestPrice;
      default: return 0;
    }
  }

  // Check capacity on mount
  useEffect(() => {
    if (!id) return;
    checkEventCapacity(id).then((res) => {
      if (res.success) {
        setCapacityInfo({
          hasCapacity: res.hasCapacity ?? true,
          remaining: res.remaining ?? null,
          totalCapacity: res.totalCapacity ?? null,
        });
      }
    });
  }, [id]);

  // Initialize registrations based on slots
  useEffect(() => {
    const initialSlots = Math.min(6, Math.max(1, parseInt(searchParams.get("slots") || "1", 10) || 1));
    setSlots(initialSlots);
    setRegistrations(
      Array.from({ length: initialSlots }, (_, i) => ({
        id: i + 1,
        type: i === 0 ? "MEMBER" : "GUEST" as "MEMBER" | "FAMILY_MEMBER" | "GUEST",
        name: user?.name || user?.displayName || "",
        phone: "",
        email: user?.email || "",
        price: getPriceForType(i === 0 ? "MEMBER" : "GUEST"),
        isMember: i === 0 && (!!loggedInMember || !!(user as any)?.uid),
        memberId: loggedInMember ? String(loggedInMember.memberId) : undefined,
        memberIdVerified: !!loggedInMember,
      }))
    );
  }, [slots, user, loggedInMember]);

  const updateRegistration = (id: number, updates: Partial<RegistrationEntry>) => {
    setRegistrations((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const updated = { ...r, ...updates };
          // Recalculate price based on type
          updated.price = getPriceForType(updated.type);
          return updated;
        }
        return r;
      })
    );
  };

  const totalPrice = useMemo(() => {
    return registrations.reduce((sum, r) => sum + r.price, 0);
  }, [registrations]);

  const handleProceedToCheckout = () => {
    // Validate names
    const invalidNames = registrations.filter((r) => !r.name.trim());
    if (invalidNames.length > 0) {
      toast({ variant: "destructive", title: "Names Required", description: "Please fill in names for all registrations." });
      return;
    }

    if (!user && !loggedInMember) {
      toast({ variant: "destructive", title: "Login Required", description: "Please log in to continue with your registration." });
      router.push(`/login?redirect=/events/${id}/register`);
      return;
    }

    // Check capacity
    if (capacityInfo && !capacityInfo.hasCapacity) {
      toast({ variant: "destructive", title: "Event Full", description: "Sorry, no registrations remaining for this event." });
      return;
    }

    setCheckoutOpen(true);
  };

  // Convert registrations to seat-like format for checkout dialog
  // This reuses the existing CheckoutDialog by creating virtual "seats"
  const convertedSeats = useMemo(() => {
    return registrations.map((r) => ({
      seat: {
        id: `reg-${r.id}`,
        row: "",
        col: r.id,
        isBooked: false,
      } as Seat,
      section: {
        sectionName: r.type === "MEMBER" ? "Member" : r.type === "FAMILY_MEMBER" ? "Family Member" : "Guest",
        price: r.price,
        rows: [],
        className: "",
      } as SeatSection,
    }));
  }, [registrations]);

  const memberInfo = loggedInMember
    ? { name: loggedInMember.name, memberId: loggedInMember.memberId, categoryAcronym: loggedInMember.categoryAcronym || "" }
    : null;

  if (loading || !event) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
      </div>
    );
  }

  const eventMode = (event as any).eventMode || "SEAT_BASED";
  if (eventMode !== "REGISTRATION_BASED") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <h1 className="text-2xl font-bold">Not a Registration Event</h1>
        <p className="text-muted-foreground">This event requires seat selection.</p>
        <Button asChild><Link href={`/events/${id}/seats`}>Go to Seat Selection</Link></Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="bg-[#333545] text-white py-3 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" onClick={() => router.back()}>
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <div>
              <h1 className="text-lg font-bold leading-tight">{event.name}</h1>
              <p className="text-xs text-gray-400">{event.venue} | {format(new Date(event.date), "EEE, d MMM, yyyy")}</p>
            </div>
          </div>
          {loggedInMember && (
            <div className="flex items-center gap-1.5 bg-amber-500/20 border border-amber-500/40 rounded-full px-3 py-1">
              <Crown className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-xs font-bold text-amber-300">{loggedInMember.name}</span>
            </div>
          )}
        </div>
      </header>

      {/* Capacity Banner */}
      {capacityInfo && (
        <div className={cn(
          "py-2 px-4 text-center text-sm font-medium",
          capacityInfo.remaining !== null && capacityInfo.remaining <= 10
            ? "bg-red-50 text-red-700 border-b border-red-200"
            : "bg-green-50 text-green-700 border-b border-green-200"
        )}>
          {capacityInfo.remaining !== null
            ? `${capacityInfo.remaining} of ${capacityInfo.totalCapacity} registrations remaining`
            : "Unlimited registrations"}
        </div>
      )}

      <main className="flex-1 max-w-3xl mx-auto w-full py-8 px-4 pb-32">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              Registration Form
            </CardTitle>
            <CardDescription>
              Fill in the details for each attendee. 
              {!isFreeRegistration && " Pricing is based on registration type."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Pricing Info */}
            {!isFreeRegistration && (
              <div className="bg-muted/30 rounded-lg p-4 space-y-2">
                <h4 className="font-medium text-sm">Registration Pricing</h4>
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div className="text-center p-2 bg-white rounded border">
                    <p className="text-xs text-muted-foreground">Member</p>
                    <p className="font-bold text-green-600">{memberPricing.memberPrice === 0 ? "Free" : `₹${memberPricing.memberPrice}`}</p>
                  </div>
                  <div className="text-center p-2 bg-white rounded border">
                    <p className="text-xs text-muted-foreground">Family Member</p>
                    <p className="font-bold text-green-600">{memberPricing.familyMemberPrice === 0 ? "Free" : `₹${memberPricing.familyMemberPrice}`}</p>
                  </div>
                  <div className="text-center p-2 bg-white rounded border">
                    <p className="text-xs text-muted-foreground">Guest</p>
                    <p className="font-bold">{memberPricing.guestPrice === 0 ? "Free" : `₹${memberPricing.guestPrice}`}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Registration Entries */}
            {registrations.map((reg, index) => (
              <div key={reg.id} className="border rounded-lg p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    Attendee {index + 1}
                  </h4>
                  <div className="flex items-center gap-2">
                    {/* Registration Type Selector */}
                    <select
                      className={cn(
                        "text-xs font-medium rounded-full px-3 py-1 border",
                        reg.type === "MEMBER" ? "bg-amber-50 text-amber-700 border-amber-200" :
                        reg.type === "FAMILY_MEMBER" ? "bg-blue-50 text-blue-700 border-blue-200" :
                        "bg-gray-50 text-gray-700 border-gray-200"
                      )}
                      value={reg.type}
                      onChange={(e) => updateRegistration(reg.id, { type: e.target.value as any })}
                    >
                      <option value="MEMBER">Member</option>
                      <option value="FAMILY_MEMBER">Family Member</option>
                      <option value="GUEST">Guest</option>
                    </select>
                    <span className="text-sm font-semibold">
                      {reg.price === 0 ? "Free" : `₹${reg.price}`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Full Name *</label>
                    <Input
                      placeholder="Attendee name"
                      value={reg.name}
                      onChange={(e) => updateRegistration(reg.id, { name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Phone</label>
                    <Input
                      placeholder="Phone number"
                      value={reg.phone}
                      onChange={(e) => updateRegistration(reg.id, { phone: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </main>

      {/* Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 shadow-[0_-4px_10px_rgba(0,0,0,0.05)] z-50">
        <div className="max-w-3xl mx-auto flex justify-between items-center px-4">
          <div>
            <div className="text-2xl font-black text-gray-800">
              {totalPrice === 0 ? "Free" : `₹${totalPrice}`}
            </div>
            <div className="text-sm font-bold text-gray-500 uppercase tracking-tighter">
              {registrations.length} Registration{registrations.length !== 1 ? "s" : ""}
            </div>
          </div>
          <Button
            className={cn(
              "px-12 py-7 rounded-xl text-lg font-bold shadow-lg text-white",
              totalPrice === 0 ? "bg-green-600 hover:bg-green-700" : "bg-[#F84464] hover:bg-[#F84464]/90"
            )}
            onClick={handleProceedToCheckout}
          >
            {totalPrice === 0 ? "CONFIRM REGISTRATION" : "PROCEED TO PAY"}
          </Button>
        </div>
      </div>

      {/* Checkout Dialog */}
      <CheckoutDialog
        isOpen={checkoutOpen}
        onOpenChange={(open) => {
          if (!open) {
            router.push(`/member/dashboard`);
          }
          setCheckoutOpen(open);
        }}
        event={event}
        selectedSeats={convertedSeats}
        memberInfo={memberInfo}
      />
    </div>
  );
}
