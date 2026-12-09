import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  mockEventInfluencers,
  mockEvents,
  mockPromoCodes,
  mockReservationMessages,
  mockReservations,
  mockReservationSettings,
  mockTickets,
  mockWaitlist,
  type BusinessEvent,
  type EventInfluencer,
  type PromoCode,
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
  /** Drop a draft (and its codes). Published events are cancelled, not removed. */
  removeEvent: (id: string) => void;
  /** Promo codes across events (slide 49): percent or fixed off, a use limit and an expiry. */
  promoCodes: PromoCode[];
  addPromoCode: (code: Omit<PromoCode, "id" | "uses">) => PromoCode;
  updatePromoCode: (id: string, patch: Partial<PromoCode>) => void;
  removePromoCode: (id: string) => void;
  /** Influencers promoting (or asking to promote) events (slide 50). */
  eventInfluencers: EventInfluencer[];
  /** Approve gives the influencer their unique code; decline removes the request. */
  respondToInfluencer: (id: string, decision: "approve" | "decline") => void;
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
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>(mockPromoCodes);
  const [eventInfluencers, setEventInfluencers] = useState<EventInfluencer[]>(mockEventInfluencers);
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

  const removeEvent = useCallback((id: string) => {
    setEvents((list) => list.filter((e) => e.id !== id));
    setPromoCodes((list) => list.filter((p) => p.eventId !== id));
    setEventInfluencers((list) => list.filter((i) => i.eventId !== id));
  }, []);

  const addPromoCode = useCallback((code: Omit<PromoCode, "id" | "uses">) => {
    const created = { ...code, id: newId("pc"), uses: 0 };
    setPromoCodes((list) => [...list, created]);
    return created;
  }, []);

  const updatePromoCode = useCallback((id: string, patch: Partial<PromoCode>) => {
    setPromoCodes((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const removePromoCode = useCallback((id: string) => {
    setPromoCodes((list) => list.filter((p) => p.id !== id));
  }, []);

  const respondToInfluencer = useCallback((id: string, decision: "approve" | "decline") => {
    setEventInfluencers((list) =>
      decision === "decline"
        ? list.filter((i) => i.id !== id)
        : list.map((i) => {
            if (i.id !== id) return i;
            // The unique code: the handle's first letters + the event's, e.g. TAST-OMK.
            const who = i.handle.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase();
            const event = events.find((e) => e.id === i.eventId);
            const what = (event?.title ?? "EVT").replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase();
            return { ...i, status: "approved", code: `${who}-${what}` };
          })
    );
  }, [events]);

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
      removeEvent,
      promoCodes,
      addPromoCode,
      updatePromoCode,
      removePromoCode,
      eventInfluencers,
      respondToInfluencer,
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
    [events, addEvent, updateEvent, removeEvent, promoCodes, addPromoCode, updatePromoCode, removePromoCode, eventInfluencers, respondToInfluencer, tickets, admitTicket, messages, sendMessage, reservations, addReservation, updateReservation, waitlist, addToWaitlist, removeFromWaitlist, settings, updateSettings]
  );
  return <BookingsContext.Provider value={value}>{children}</BookingsContext.Provider>;
}

export function useBookings() {
  const store = useContext(BookingsContext);
  if (!store) throw new Error("useBookings must be used inside BookingsProvider");
  return store;
}
