"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getEvents as serverGetEvents, addEvent as serverAddEvent, updateEvent as serverUpdateEvent, deleteEvent as serverDeleteEvent } from "@/app/actions/event-actions";
import type { Event } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";

const EVENTS_KEY = ["events"] as const;

function formatEvent(e: any): Event {
  return { ...e, date: new Date(e.date).toISOString() };
}

/**
 * React Query hook for fetching events.
 * Replaces useEvents() context for components that want caching + auto-refetch.
 * Benefits: automatic caching, background refetch, deduplication, stale management.
 */
export function useEventsQuery() {
  return useQuery({
    queryKey: EVENTS_KEY,
    queryFn: async () => {
      const data = await serverGetEvents();
      return data.map(formatEvent) as Event[];
    },
    staleTime: 60_000, // 1 minute before refetch
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

/**
 * React Query mutation for creating an event.
 * Automatically invalidates the events cache on success.
 */
export function useCreateEvent() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (event: Omit<Event, "id">) => {
      const res = await serverAddEvent({ ...event, date: new Date(event.date) } as any);
      if (!res.success) throw new Error(res.error || "Failed to create event");
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EVENTS_KEY });
      toast({ title: "Success", description: "Event created successfully." });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });
}

/**
 * React Query mutation for updating an event.
 */
export function useUpdateEvent() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Event> }) => {
      const toUpdate = { ...data } as any;
      if (data.date) toUpdate.date = new Date(data.date);
      const res = await serverUpdateEvent(id, toUpdate);
      if (!res.success) throw new Error(res.error || "Failed to update event");
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EVENTS_KEY });
      toast({ title: "Success", description: "Event updated successfully." });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });
}

/**
 * React Query mutation for deleting an event.
 */
export function useDeleteEvent() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await serverDeleteEvent(id);
      if (!res.success) throw new Error(res.error || "Failed to delete event");
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EVENTS_KEY });
      toast({ title: "Success", description: "Event deleted successfully." });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });
}
