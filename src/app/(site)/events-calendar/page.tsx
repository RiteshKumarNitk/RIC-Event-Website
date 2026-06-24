"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useEvents } from "@/app/admin/events/events-provider";
import {
  ChevronLeft, ChevronRight, CalendarDays, MapPin, Clock,
  Ticket, Sparkles, ArrowRight, Filter
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameDay, isToday } from "date-fns";

export default function EventsCalendarPage() {
  const { events, loading } = useEvents();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = getDay(monthStart);

  const categories = useMemo(() => {
    const cats = new Set(events.map((e) => e.category).filter(Boolean));
    return Array.from(cats);
  }, [events]);

  // Events mapped by date for the calendar
  const eventsByDate = useMemo(() => {
    const map = new Map<string, typeof events>();
    const filtered = selectedCategory === "all"
      ? events
      : events.filter((e) => e.category === selectedCategory);

    for (const event of filtered) {
      const dateKey = format(new Date(event.date), "yyyy-MM-dd");
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey)!.push(event);
    }
    return map;
  }, [events, selectedCategory]);

  // Events for the selected date
  const selectedDateEvents = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = format(selectedDate, "yyyy-MM-dd");
    return eventsByDate.get(dateKey) || [];
  }, [eventsByDate, selectedDate]);

  const prevMonth = () => setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));

  // Default to today if no date selected
  const displayDate = selectedDate || new Date();

  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="relative h-[30vh] min-h-[240px] bg-black overflow-hidden">
        <Image
          src="https://picsum.photos/seed/calendar-hero/1800/600"
          alt="Events Calendar"
          fill
          className="object-cover opacity-50"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="container relative h-full flex flex-col items-center justify-center text-center px-4">
          <Badge variant="secondary" className="mb-4 bg-white/10 backdrop-blur-md border-white/20 text-white">
            <CalendarDays className="h-3 w-3 mr-1.5" />
            Events Calendar
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-white">Event Calendar</h1>
          <p className="mt-3 text-lg text-white/70 max-w-xl">
            Browse our upcoming events by date
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12">
        {/* Category Filter */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <Filter className="h-4 w-4 text-muted-foreground mr-1" />
          <Button
            variant={selectedCategory === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory("all")}
            className="rounded-full"
          >
            All Events
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              className="rounded-full"
            >
              {cat}
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Calendar Grid */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl">
                      {format(currentDate, "MMMM yyyy")}
                    </CardTitle>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={prevMonth}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => setCurrentDate(new Date())}
                    >
                      Today
                    </Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={nextMonth}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* Day headers */}
                <div className="grid grid-cols-7 mb-2">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                    <div key={day} className="text-center text-xs font-semibold text-muted-foreground py-2">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar days */}
                <div className="grid grid-cols-7 gap-1">
                  {/* Empty cells for days before the 1st */}
                  {Array.from({ length: startDayOfWeek }).map((_, i) => (
                    <div key={`empty-${i}`} className="min-h-[80px] rounded-lg bg-muted/20" />
                  ))}

                  {daysInMonth.map((day) => {
                    const dateKey = format(day, "yyyy-MM-dd");
                    const dayEvents = eventsByDate.get(dateKey) || [];
                    const isSelected = selectedDate && isSameDay(day, selectedDate);
                    const isCurrentDay = isToday(day);

                    return (
                      <button
                        key={dateKey}
                        onClick={() => setSelectedDate(day)}
                        className={cn(
                          "min-h-[80px] p-1.5 rounded-lg border text-left transition-all hover:bg-accent/50 relative group",
                          isSelected && "border-primary bg-primary/5 ring-1 ring-primary",
                          isCurrentDay && !isSelected && "border-primary/30 bg-primary/[0.03]",
                          !isSelected && !isCurrentDay && "border-border/50"
                        )}
                      >
                        <span className={cn(
                          "text-xs font-medium mb-1 inline-flex h-5 w-5 items-center justify-center rounded-full",
                          isCurrentDay && "bg-primary text-primary-foreground"
                        )}>
                          {format(day, "d")}
                        </span>
                        {dayEvents.length > 0 && (
                          <div className="space-y-0.5">
                            {dayEvents.slice(0, 2).map((event) => (
                              <div
                                key={event.id}
                                className="h-1.5 w-full rounded-full bg-primary/60"
                                title={event.name}
                              />
                            ))}
                            {dayEvents.length > 2 && (
                              <span className="text-[10px] text-muted-foreground font-medium">
                                +{dayEvents.length - 2} more
                              </span>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Selected Date Events */}
          <div>
            <Card className="sticky top-24">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">
                  {selectedDate ? format(displayDate, "EEEE, MMMM d") : "Select a date"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedDateEvents.length > 0 ? (
                  <div className="space-y-4">
                    {selectedDateEvents.map((event) => (
                      <Link
                        key={event.id}
                        href={`/events/${event.id}`}
                        className="block p-4 rounded-xl border hover:bg-accent/50 transition-colors group"
                      >
                        <Badge variant="secondary" className="text-xs mb-2">
                          {event.category}
                        </Badge>
                        <p className="font-semibold text-sm group-hover:text-primary transition-colors">
                          {event.name}
                        </p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {event.showtimes?.[0] || "TBD"}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {event.venue}
                          </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-xs font-medium text-primary">
                            {event.ticketTypes?.[0]?.price === 0
                              ? "Free Entry"
                              : `From ₹${event.ticketTypes?.[0]?.price || 0}`}
                          </span>
                          <span className="text-xs text-muted-foreground flex items-center gap-1 group-hover:text-primary transition-colors">
                            Details <ArrowRight className="h-3 w-3" />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : selectedDate ? (
                  <div className="text-center py-12">
                    <CalendarDays className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="font-medium text-muted-foreground">No events on this date</p>
                    <p className="text-sm text-muted-foreground/60 mt-1">
                      Try selecting a different date or category
                    </p>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <CalendarDays className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">
                      Click on a date to see events
                    </p>
                  </div>
                )}

                {/* Legend */}
                <div className="mt-6 pt-4 border-t">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Legend</p>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="h-2 w-2 rounded-full bg-primary" />
                      Events scheduled
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="h-5 w-5 rounded-full bg-primary text-primary-foreground inline-flex items-center justify-center text-[10px] font-bold">14</span>
                      Today's date
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="h-2 w-2 rounded-full bg-muted-foreground/30" />
                      No events
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
