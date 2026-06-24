export type EventCategory = "Music" | "Sports" | "Art" | "Theater" | "Seminar" | "Cultural" | "Talk" | "Comedy";

export type EventMode = "SEAT_BASED" | "REGISTRATION_BASED";
export type BookingSource = "MEMBER" | "PUBLIC" | "BOOKMYSHOW" | "ADMIN";

export type TicketType = {
  type: string;
  price: number;
  memberPrice?: number; // Price for verified members (0 = free, undefined = same as regular price)
};

export type MemberPricing = {
  memberPrice: number;
  familyMemberPrice: number;
  guestPrice: number;
};

export type Seat = {
  id: string; // e.g., "A1"
  row: string;
  col: number;
  isBooked: boolean;
};

export type SeatRow = {
    rowId: string;
    seats: number;
    offset?: number;
};

export type SeatSection = {
  sectionName: string;
  price: number;
  rows: SeatRow[];
  className: string;
}

export type SeatingChartTiers = {
    tierName: string;
    sections: SeatSection[];
}[];


export type SeatingChartData = {
  tiers?: SeatingChartTiers;
  rows?: number;
  cols?: number;
  totalSeats?: number;
  layout?: string;
};

export type Artist = {
  name: string;
  photo: string;
  category: string;
};

export type Event = {
  id: string;
  name: string;
  description: string;
  category: EventCategory;
  date: string;
  location: string;
  venue: string;
  image: string;
  showtimes: string[];
  artists?: Artist[];
  ageLimit?: string;
  duration?: number;
  languages?: string[];
  ticketTypes: TicketType[];
  hallId?: string;
  seatingChart?: SeatingChartData;
  // New fields
  eventMode?: EventMode;
  capacity?: number;
  registeredCount?: number;
  memberSeatQuota?: number;
  publicSeatQuota?: number;
  memberRegistrationQuota?: number;
  publicRegistrationQuota?: number;
  memberPricing?: MemberPricing;
};

export type Attendee = {
  seatId?: string; // Optional for registration-based events
  price: number;
  attendeeName: string;
  memberId?: string;
  isMember: boolean;
  memberIdVerified: boolean;
  guestPhone?: string;
  guestEmail?: string;
  // For registration-based events
  registrationType?: "MEMBER" | "FAMILY_MEMBER" | "GUEST";
};

export type Booking = {
  id: string;
  userId: string;
  eventId: string;
  eventName: string;
  eventDate: string;
  attendees: Attendee[];
  total: number;
  bookingDate: string;
  bookingSource?: BookingSource;
};

export interface ExternalMember {
    memberId: string;  // External member ID (e.g. "RIC12345")
    name: string;
    membershipType: string;
    email: string;
    phone: string;
    active: boolean;
};
