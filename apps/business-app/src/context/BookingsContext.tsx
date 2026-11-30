import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { mockEvents, mockReservationMessages, type BusinessEvent, type ReservationMessage } from "@sparkr/shared";

// Mock in-memory store for the Bookings tab, seeded from @sparkr/shared: the event list
// (so a newly created event shows up in the list and opens in its detail screen) and the
// guest chat threads (so messages survive leaving and reopening a chat). Mounted around the
// Bookings stack; it resets when the app reloads. Replaced by API calls once the backend exists.

type BookingsStore = {
  events: BusinessEvent[];
  addEvent: (event: Omit<BusinessEvent, "id">) => BusinessEvent;
  updateEvent: (id: string, patch: Partial<BusinessEvent>) => void;
  messages: ReservationMessage[];
  sendMessage: (reservationId: string, text: string, from?: ReservationMessage["from"]) => void;
};

const BookingsContext = createContext<BookingsStore | null>(null);

let nextId = 1;
const newId = (prefix: string) => `${prefix}_new_${nextId++}`;

export function nowLabel() {
  return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function BookingsProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<BusinessEvent[]>(mockEvents);
  const [messages, setMessages] = useState<ReservationMessage[]>(mockReservationMessages);

  const addEvent = useCallback((event: Omit<BusinessEvent, "id">) => {
    const created = { ...event, id: newId("evt") };
    setEvents((list) => [created, ...list]);
    return created;
  }, []);

  const updateEvent = useCallback((id: string, patch: Partial<BusinessEvent>) => {
    setEvents((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }, []);

  const sendMessage = useCallback((reservationId: string, text: string, from: ReservationMessage["from"] = "business") => {
    setMessages((list) => [...list, { id: newId("rm"), reservationId, from, text, at: nowLabel() }]);
  }, []);

  const value = useMemo(
    () => ({ events, addEvent, updateEvent, messages, sendMessage }),
    [events, addEvent, updateEvent, messages, sendMessage]
  );
  return <BookingsContext.Provider value={value}>{children}</BookingsContext.Provider>;
}

export function useBookings() {
  const store = useContext(BookingsContext);
  if (!store) throw new Error("useBookings must be used inside BookingsProvider");
  return store;
}
