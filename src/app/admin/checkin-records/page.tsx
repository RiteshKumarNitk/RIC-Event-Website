"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CheckCircle2,
  Users,
  Calendar,
  MapPin,
  Search,
  Loader2,
  ClipboardCheck,
  TrendingUp,
  BarChart3,
  Filter,
  Download,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useEvents } from "../events/events-provider";
import {
  getCheckInRecords,
  getEventCheckInSummary,
  type CheckInRecord,
} from "@/app/actions/checkin-actions";

type EventSummary = {
  eventId: string;
  eventName: string;
  eventDate: string;
  eventVenue: string;
  eventCategory: string;
  checkedIn: number;
  totalAttendees: number;
  percentage: number;
};

export default function CheckInRecordsPage() {
  const { events } = useEvents();
  const [records, setRecords] = useState<CheckInRecord[]>([]);
  const [eventSummaries, setEventSummaries] = useState<EventSummary[]>([]);
  const [summary, setSummary] = useState<{
    totalCheckedIn: number;
    totalEvents: number;
    totalUniqueBookings: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [selectedEventId, setSelectedEventId] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [view, setView] = useState<"summary" | "records">("summary");

  useEffect(() => {
    fetchEventSummaries();
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [selectedEventId]);

  const fetchEventSummaries = async () => {
    setSummaryLoading(true);
    const res = await getEventCheckInSummary();
    if (res.success && res.events) {
      setEventSummaries(res.events);
    }
    setSummaryLoading(false);
  };

  const fetchRecords = async () => {
    setLoading(true);
    const res = await getCheckInRecords(selectedEventId);
    if (res.success) {
      setRecords(res.records || []);
      setSummary(res.summary || null);
    }
    setLoading(false);
  };

  // Filter records by search query
  const filteredRecords = records.filter(
    (r) =>
      r.attendeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.seatId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.eventName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.bookingUser?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.bookingEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.bookingId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleExportCSV = () => {
    const headers = ["Event", "Date", "Attendee Name", "Seat", "Booking User", "Email", "Booking ID", "Checked In At"];
    const rows = filteredRecords.map((r) => [
      r.eventName,
      r.eventDate ? format(new Date(r.eventDate), "yyyy-MM-dd") : "",
      r.attendeeName,
      r.seatId,
      r.bookingUser || "",
      r.bookingEmail || "",
      r.bookingId,
      r.checkedInAt ? format(new Date(r.checkedInAt), "yyyy-MM-dd HH:mm") : "",
    ]);
    const csv = [headers.join(","), ...rows.map((row) => row.map((c) => `"${c}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `checkin-records${selectedEventId !== "all" ? `-${selectedEventId}` : ""}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Check-In Records</h1>
          <p className="text-muted-foreground mt-1">
            View who checked in, seating details, and attendance across events
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={view === "summary" ? "default" : "outline"}
            size="sm"
            onClick={() => setView("summary")}
            className="gap-1.5"
          >
            <BarChart3 className="h-4 w-4" />
            Summary
          </Button>
          <Button
            variant={view === "records" ? "default" : "outline"}
            size="sm"
            onClick={() => setView("records")}
            className="gap-1.5"
          >
            <ClipboardCheck className="h-4 w-4" />
            All Records
          </Button>
        </div>
      </div>

      {/* Global Stats */}
      {summary && (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Checked In</p>
                <p className="text-2xl font-bold">{summary.totalCheckedIn}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
                <Calendar className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Events with Check-ins</p>
                <p className="text-2xl font-bold">{summary.totalEvents}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-xl bg-purple-100 flex items-center justify-center shrink-0">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Unique Bookings</p>
                <p className="text-2xl font-bold">{summary.totalUniqueBookings}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {view === "summary" ? (
        /* ─── Event-wise Summary View ─── */
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
              Event-wise Check-In Summary
            </CardTitle>
            <CardDescription>Attendance percentage and check-in counts per event</CardDescription>
          </CardHeader>
          <CardContent>
            {summaryLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : eventSummaries.length === 0 ? (
              <div className="text-center py-12">
                <ClipboardCheck className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="font-medium text-muted-foreground">No events found</p>
                <p className="text-sm text-muted-foreground/60">Create events to start tracking check-ins.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {eventSummaries.map((event) => (
                  <div
                    key={event.eventId}
                    className="border rounded-xl overflow-hidden transition-all hover:shadow-sm"
                  >
                    <div
                      className="flex items-center gap-4 p-4 hover:bg-accent/30 transition-colors"
                    >
                      {/* Date badge */}
                      <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 flex flex-col items-center justify-center shrink-0 border border-primary/10">
                        <span className="text-[9px] font-bold uppercase text-primary/70">
                          {format(new Date(event.eventDate), "MMM")}
                        </span>
                        <span className="text-base font-black leading-none text-primary">
                          {format(new Date(event.eventDate), "d")}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-sm truncate">{event.eventName}</p>
                          {event.eventCategory && (
                            <Badge variant="secondary" className="text-[10px]">
                              {event.eventCategory}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5">
                          {event.eventVenue && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="h-3 w-3" />
                              {event.eventVenue}
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(event.eventDate), "MMM d, yyyy")}
                          </span>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-right">
                          <p className="text-lg font-bold">
                            {event.checkedIn}/{event.totalAttendees}
                          </p>
                          <p className="text-[10px] text-muted-foreground">checked in</p>
                        </div>
                        <div className="w-20">
                          <div className="flex items-center justify-between text-[10px] mb-1">
                            <span className="text-muted-foreground">Progress</span>
                            <span className="font-semibold">{event.percentage}%</span>
                          </div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-500",
                                event.percentage >= 80
                                  ? "bg-emerald-500"
                                  : event.percentage >= 50
                                    ? "bg-amber-500"
                                    : "bg-blue-500"
                              )}
                              style={{ width: `${event.percentage}%` }}
                            />
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedEventId(event.eventId);
                            setView("records");
                          }}
                          className="text-xs gap-1"
                        >
                          View Records
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        /* ─── Detailed Records View ─── */
        <>
          {/* Filters */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Label className="shrink-0 text-sm">Event:</Label>
                <select
                  className="flex h-9 rounded-md border border-input bg-background px-3 py-1 text-sm"
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                >
                  <option value="all">All Events</option>
                  {events.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <Search className="h-4 w-4 text-muted-foreground shrink-0" />
                <Input
                  placeholder="Search by name, seat, booking ID, email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="max-w-sm"
                />
              </div>
              <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-1.5 shrink-0">
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </CardContent>
          </Card>

          {/* Records Table */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ClipboardCheck className="h-5 w-5 text-primary" />
                Check-In Records
                {selectedEventId !== "all" && (
                  <Badge variant="secondary" className="ml-2 text-xs">
                    {events.find((e) => e.id === selectedEventId)?.name}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {filteredRecords.length} record{filteredRecords.length !== 1 ? "s" : ""} found
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : filteredRecords.length === 0 ? (
                <div className="text-center py-12">
                  <ClipboardCheck className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="font-medium text-muted-foreground">No check-in records found</p>
                  <p className="text-sm text-muted-foreground/60 mt-1">
                    {searchQuery ? "Try a different search query" : "Check-ins will appear here once attendees are checked in"}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Event</TableHead>
                        <TableHead>Attendee</TableHead>
                        <TableHead>Seat</TableHead>
                        <TableHead>Booked By</TableHead>
                        <TableHead>Checked In</TableHead>
                        <TableHead>Booking ID</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRecords.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium text-sm truncate max-w-[200px]">
                                {record.eventName}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                {record.eventDate
                                  ? format(new Date(record.eventDate), "MMM d, yyyy")
                                  : ""}
                                {record.eventVenue ? ` · ${record.eventVenue}` : ""}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="h-7 w-7 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              </div>
                              <span className="text-sm font-medium">{record.attendeeName}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs font-mono">
                              {record.seatId || '—'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="text-sm">{record.bookingUser || "Guest"}</p>
                              {record.bookingEmail && (
                                <p className="text-[10px] text-muted-foreground truncate max-w-[150px]">
                                  {record.bookingEmail}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {record.checkedInAt
                                ? format(new Date(record.checkedInAt), "MMM d, h:mm a")
                                : "-"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-[10px] font-mono text-muted-foreground">
                              {record.bookingId.slice(0, 8)}...
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
