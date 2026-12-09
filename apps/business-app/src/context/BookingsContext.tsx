import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  mockEvents,
  mockReservationMessages,
  mockReservations,
  mockReservationSettings,
  mockTickets,
  mockWaitlist,
  type BusinessEvent,
  type Reservation,
  type ReservationMessage,
  type ReservationSettings,
  type Ticket,
  type WaitlistEntry,
} from "@sparkr/shared";

// Mock in-memory store for the Bookings tab, seeded from @sparkr/shared: the event list
// (so a newly created event shows up in the list and opens in its detail screen), the sold
// tickets (so a ticket admitted at the door shows as checked in on the event's guest list), the guest
// chat threads (so messages survive leaving and reopening a chat), and reservations /
// waitlist / booking settings (so a phone booking, a modify, or a settings change all stay
// in sync across the Reservations and Settings screens instead of resetting per-screen).
// Mounted around the Bookings stack; it resets when the app reloads. Replaced by API calls
// once the backend exists.

type BookingsStore = {
  events: BusinessEvent[];
  addEvent: (event: Omit<BusinessEvent, "id">) => BusinessEvent;
  updateEvent: (id: string, patch: Partial<BusinessEvent>) => void;
  tickets: Ticket[];
  /** Door entry: mark the ticket used now and count the check-in on its event. */
  admitTicket: (code: string) => void;
  messages: ReservationMessage[];
  sendMessage: (reservationId: string, text: string, from?: ReservationMessage["from"]) => void;
  reservations: Reservation[];
  addReservation: (reservation: Omit<Reservation, "id">) => Reservation;
  updateReservation: (id: string, patch: Partial<Reservation>) => void;
  waitlist: WaitlistEntry[];
  addToWaitlist: (entry: Omit<WaitlistEntry, "id">) => WaitlistEntry;
  removeFromWaitlist: (id: string) => void;
  settings: ReservationSettings;
  updateSettings: (patch: Partial<ReservationSettings>) => void;
};

const BookingsContext = createContext<BookingsStore | null>(null);

let nextId = 1;
const newId = (prefix: string) => `${prefix}_new_${nextId++}`;

export function nowLabel() {
  return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function BookingsProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<BusinessEvent[]>(mockEvents);
  const [tickets, setTickets] = useState<Ticket[]>(mockTickets);
  const [messages, setMessages] = useState<ReservationMessage[]>(mockReservationMessages);
  const [reservations, setReservations] = useState<Reservation[]>(mockReservations);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>(mockWaitlist);
  const [settings, setSettings] = useState<ReservationSettings>(mockReservationSettings);

  const addEvent = useCallback((event: Omit<BusinessEvent, "id">) => {
    const created = { ...event, id: newId("evt") };
    setEvents((list) => [created, ...list]);
    return created;
  }, []);

  const updateEvent = useCallback((id: string, patch: Partial<BusinessEvent>) => {
    setEvents((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }, []);

  const admitTicket = useCallback((code: string) => {
    const ticket = tickets.find((t) => t.code === code);
    if (!ticket || ticket.status === "used") return;
    setTickets((list) => list.map((t) => (t.code === code ? { ...t, status: "used", usedAt: nowLabel() } : t)));
    setEvents((list) => list.map((e) => (e.id === ticket.eventId ? { ...e, checkedIn: e.checkedIn + 1 } : e)));
  }, [tickets]);

  const sendMessage = useCallback((reservationId: string, text: string, from: ReservationMessage["from"] = "business") => {
    setMessages((list) => [...list, { id: newId("rm"), reservationId, from, text, at: nowLabel() }]);
  }, []);

  const addReservation = useCallback((reservation: Omit<Reservation, "id">) => {
    const created = { ...reservation, id: newId("res") };
    setReservations((list) => [...list, created]);
    return created;
  }, []);

  const updateReservation = useCallback((id: string, patch: Partial<Reservation>) => {
    setReservations((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }, []);

  const addToWaitlist = useCallback((entry: Omit<WaitlistEntry, "id">) => {
    const created = { ...entry, id: newId("wl") };
    setWaitlist((list) => [...list, created]);
    return created;
  }, []);

  const removeFromWaitlist = useCallback((id: string) => {
    setWaitlist((list) => list.filter((w) => w.id !== id));
  }, []);

  const updateSettings = useCallback((patch: Partial<ReservationSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  const value = useMemo(
    () => ({
      events,
      addEvent,
      updateEvent,
      tickets,
      admitTicket,
      messages,
      sendMessage,
      reservations,
      addReservation,
      updateReservation,
      waitlist,
      addToWaitlist,
      removeFromWaitlist,
      settings,
      updateSettings,
    }),
    [events, addEvent, updateEvent, tickets, admitTicket, messages, sendMessage, reservations, addReservation, updateReservation, waitlist, addToWaitlist, removeFromWaitlist, settings, updateSettings]
  );
  return <BookingsContext.Provider value={value}>{children}</BookingsContext.Provider>;
}

export function useBookings() {
  const store = useContext(BookingsContext);
  if (!store) throw new Error("useBookings must be used inside BookingsProvider");
  return store;
}
