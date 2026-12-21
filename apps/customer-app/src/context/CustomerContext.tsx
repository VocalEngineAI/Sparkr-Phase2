import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  mockBookings,
  mockChats,
  mockCustomerNotifications,
  mockCustomerProfile,
  mockEventPromos,
  mockFollowing,
  mockGiftCardsOwned,
  mockMemberships,
  mockMemories,
  mockMyCheckIns,
  mockOwnedTickets,
  mockOwnedVouchers,
  mockPlaceDeals,
  mockPlaceEvents,
  mockPlaceOffers,
  mockPlacePosts,
  mockPlaces,
  mockPlaceVouchers,
  mockSavedDeals,
  mockSavedPosts,
  type Booking,
  type ChatMessage,
  type CustomerNotification,
  type CustomerProfile,
  type EventPromo,
  type GiftCard,
  type Membership,
  type Memory,
  type OwnedTicket,
  type OwnedVoucher,
  type Place,
  type PlaceDeal,
  type PlaceEvent,
  type PlaceOffer,
  type PlacePost,
  type PlaceVoucher,
  type WaitlistSpot,
} from "@sparkr/shared";
import { useAuth } from "./AuthContext";
import { AREAS, setArea, setUnits, type Area, type Units } from "../lib/places";
import { longDate, longDateFromNow, makeCode, todayIso, todayShort } from "../lib/format";

// Everything the customer sees and owns, in one store round the signed-in app (every tab reads
// it: a membership joined on a business profile shows up as a card on Me, a ticket bought from
// Discover under Activity). Starts from the mock data in @sparkr/shared; nothing is saved yet.
// Payments are mocked: by the time an action here runs, the checkout sheet has "charged".

/** The app's own preferences (Settings). The phone's own settings — permissions, device
 * language — aren't mirrored here; Settings links out to them instead. */
export type Prefs = {
  /** Miles or kilometres in every distance label. */
  units: Units;
};

type Ctx = {
  profile: CustomerProfile;
  updateProfile: (patch: Partial<CustomerProfile>) => void;

  /** Where distances are measured from: the (mocked) current location or a picked area. */
  area: Area;
  chooseArea: (key: string) => void;

  prefs: Prefs;
  setPref: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void;

  places: Place[];
  placeOf: (id: string) => Place;
  deals: PlaceDeal[];
  offers: PlaceOffer[];
  vouchersOnSale: PlaceVoucher[];
  posts: PlacePost[];
  events: PlaceEvent[];
  eventOf: (id: string) => PlaceEvent | undefined;

  following: string[];
  isFollowing: (placeId: string) => boolean;
  toggleFollow: (placeId: string) => boolean;
  followersOf: (placeId: string) => number;

  savedPosts: string[];
  savedDeals: string[];
  /** Member promotions the customer saved (offer ids). */
  savedOffers: string[];
  /** Vouchers on sale the customer saved for later (voucher ids), not ones they own. */
  savedVouchers: string[];
  likedPosts: string[];
  toggleSavePost: (id: string) => boolean;
  toggleSaveDeal: (id: string) => boolean;
  toggleSaveOffer: (id: string) => boolean;
  toggleSaveVoucher: (id: string) => boolean;
  toggleLike: (id: string) => void;

  memberships: Membership[];
  membershipOf: (placeId: string) => Membership | undefined;
  join: (placeId: string) => Membership;
  topUp: (placeId: string, pay: number, bonus: number) => void;

  ownedVouchers: OwnedVoucher[];
  buyVoucher: (v: PlaceVoucher) => string;

  giftCards: GiftCard[];
  sendGiftCard: (g: { placeId: string; amount: number; person: string; contact: string; message?: string }) => string;
  claimGiftCard: (id: string) => void;

  bookings: Booking[];
  reserve: (b: Omit<Booking, "id" | "status" | "confirmation">) => string;
  cancelBooking: (id: string) => void;
  waitlist: WaitlistSpot[];
  /** Chats with businesses, by place id. */
  chatWith: (placeId: string) => ChatMessage[];
  /** Sends a message; the business answers a moment later (mocked until the backend). */
  sendChat: (placeId: string, text: string) => void;
  joinWaitlist: (placeId: string, party: number) => WaitlistSpot;
  leaveWaitlist: (id: string) => void;

  tickets: OwnedTicket[];
  findPromo: (eventId: string, code: string) => EventPromo | undefined;
  buyTickets: (eventId: string, qty: number, paid: number, promo?: EventPromo, discount?: number) => string;

  myCheckIns: Record<string, number>;
  checkedInToday: (placeId: string) => boolean;
  checkIn: (placeId: string) => boolean;
  checkInsOf: (placeId: string) => { all: number; month: number };

  memories: Memory[];
  addMemory: (placeId: string, uri: string) => void;
  removeMemory: (id: string) => void;

  notifications: CustomerNotification[];
  unread: number;
  markAllRead: () => void;
  markRead: (id: string) => void;
};

const CustomerContext = createContext<Ctx | null>(null);

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export function CustomerProvider({ children }: { children: React.ReactNode }) {
  const { account } = useAuth();
  // A new sign-up starts with a clean slate under their own name; logging in is the demo customer.
  const fresh = !!account?.name;
  const [profile, setProfile] = useState<CustomerProfile>({ ...mockCustomerProfile, ...(account ?? {}) });
  // A fresh sign-in starts back at the current location.
  const [area, setAreaState] = useState<Area>(() => {
    setArea(AREAS[0]);
    return AREAS[0];
  });
  const [prefs, setPrefs] = useState<Prefs>({ units: "mi" });
  const [events, setEvents] = useState(mockPlaceEvents);
  const [following, setFollowing] = useState<string[]>(fresh ? [] : mockFollowing);
  const [savedPosts, setSavedPosts] = useState<string[]>(fresh ? [] : mockSavedPosts);
  const [savedDeals, setSavedDeals] = useState<string[]>(fresh ? [] : mockSavedDeals);
  const [savedOffers, setSavedOffers] = useState<string[]>([]);
  const [savedVouchers, setSavedVouchers] = useState<string[]>([]);
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>(fresh ? [] : mockMemberships);
  const [ownedVouchers, setOwnedVouchers] = useState<OwnedVoucher[]>(fresh ? [] : mockOwnedVouchers);
  const [giftCards, setGiftCards] = useState<GiftCard[]>(fresh ? [] : mockGiftCardsOwned);
  const [bookings, setBookings] = useState<Booking[]>(fresh ? [] : mockBookings);
  const [waitlist, setWaitlist] = useState<WaitlistSpot[]>([]);
  const [chats, setChats] = useState<Record<string, ChatMessage[]>>(fresh ? {} : mockChats);
  const [tickets, setTickets] = useState<OwnedTicket[]>(fresh ? [] : mockOwnedTickets);
  const [myCheckIns, setMyCheckIns] = useState<Record<string, number>>(fresh ? {} : mockMyCheckIns);
  const [checkInDays, setCheckInDays] = useState<Record<string, string>>({});
  const [memories, setMemories] = useState<Memory[]>(fresh ? mockMemories.filter((m) => !m.mine) : mockMemories);
  const [notifications, setNotifications] = useState<CustomerNotification[]>(fresh ? [] : mockCustomerNotifications);

  const placeOf = useCallback((id: string) => mockPlaces.find((p) => p.id === id) ?? mockPlaces[0], []);
  const eventOf = useCallback((id: string) => events.find((e) => e.id === id), [events]);

  const value = useMemo<Ctx>(() => {
    const membershipOf = (placeId: string) => memberships.find((m) => m.placeId === placeId);
    const notify = (n: Omit<CustomerNotification, "id" | "time" | "read">) =>
      setNotifications((list) => [{ ...n, id: makeCode("n"), time: "Just now", read: false }, ...list]);

    return {
      profile,
      updateProfile: (patch) => setProfile((p) => ({ ...p, ...patch })),

      area,
      chooseArea: (key) => {
        const next = AREAS.find((a) => a.key === key) ?? AREAS[0];
        setArea(next); // before the re-render, so every distance is measured from it
        setAreaState(next);
      },

      prefs,
      setPref: (key, value) => {
        if (key === "units") setUnits(value as Units); // before the re-render, so every label switches
        setPrefs((p) => ({ ...p, [key]: value }));
      },

      places: mockPlaces,
      placeOf,
      deals: mockPlaceDeals,
      offers: mockPlaceOffers,
      vouchersOnSale: mockPlaceVouchers,
      posts: mockPlacePosts,
      events,
      eventOf,

      following,
      isFollowing: (id) => following.includes(id),
      toggleFollow: (id) => {
        const on = !following.includes(id);
        setFollowing((l) => toggle(l, id));
        return on;
      },
      // The mock follower counts already include the demo customer's follows.
      followersOf: (id) => {
        const base = placeOf(id).followers;
        const was = !fresh && mockFollowing.includes(id);
        const now = following.includes(id);
        return base + (now && !was ? 1 : !now && was ? -1 : 0);
      },

      savedPosts,
      savedDeals,
      savedOffers,
      savedVouchers,
      likedPosts,
      toggleSavePost: (id) => {
        const on = !savedPosts.includes(id);
        setSavedPosts((l) => toggle(l, id));
        return on;
      },
      toggleSaveDeal: (id) => {
        const on = !savedDeals.includes(id);
        setSavedDeals((l) => toggle(l, id));
        return on;
      },
      toggleSaveOffer: (id) => {
        const on = !savedOffers.includes(id);
        setSavedOffers((l) => toggle(l, id));
        return on;
      },
      toggleSaveVoucher: (id) => {
        const on = !savedVouchers.includes(id);
        setSavedVouchers((l) => toggle(l, id));
        return on;
      },
      toggleLike: (id) => setLikedPosts((l) => toggle(l, id)),

      memberships,
      membershipOf,
      join: (placeId) => {
        const existing = membershipOf(placeId);
        if (existing) return existing;
        const place = placeOf(placeId);
        const initials = place.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
        const m: Membership = {
          placeId,
          memberNo: `${initials}-${String(Math.floor(100000 + Math.random() * 899999))}`,
          since: new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }),
          coins: 0,
          wallet: 0,
          history: [],
        };
        setMemberships((l) => [m, ...l]);
        setFollowing((l) => (l.includes(placeId) ? l : [...l, placeId]));
        notify({ kind: "offer", title: `Welcome to ${place.name}`, detail: "Your member card is under Me", placeId });
        return m;
      },
      topUp: (placeId, pay, bonus) =>
        setMemberships((l) =>
          l.map((m) =>
            m.placeId === placeId
              ? {
                  ...m,
                  // 1 coin = $1 at this business: a top-up (and its bonus) arrives as coins, not a cash balance.
                  coins: m.coins + pay + bonus,
                  history: [{ id: makeCode("mm"), kind: "topup", amount: pay + bonus, date: todayShort(), note: `Paid $${pay}${bonus ? ` · +${bonus} bonus coins` : ""}` }, ...m.history],
                }
              : m
          )
        ),

      ownedVouchers,
      buyVoucher: (v) => {
        const id = makeCode("ov");
        const initials = placeOf(v.placeId).name.slice(0, 2).toUpperCase();
        setOwnedVouchers((l) => [
          {
            id,
            voucherId: v.id,
            placeId: v.placeId,
            title: v.title,
            value: v.value,
            paid: v.price ?? 0,
            code: makeCode(`SPK-V-${initials}`),
            status: "active",
            bought: todayShort(),
            validUntil: v.validUntil ? longDate(v.validUntil) : longDateFromNow(v.validDays ?? 90),
            conditions: v.conditions,
          },
          ...l,
        ]);
        return id;
      },

      giftCards,
      sendGiftCard: (g) => {
        const id = makeCode("gc");
        const prefix = placeOf(g.placeId).name.split(" ")[0].toUpperCase().replace(/[^A-Z]/g, "");
        setGiftCards((l) => [{ id, placeId: g.placeId, amount: g.amount, code: makeCode(`${prefix}-GIFT`), direction: "sent", person: g.person, contact: g.contact, message: g.message, date: todayShort(), status: "pending" }, ...l]);
        return id;
      },
      claimGiftCard: (id) => setGiftCards((l) => l.map((g) => (g.id === id ? { ...g, status: "claimed" } : g))),

      bookings,
      reserve: (b) => {
        const id = makeCode("bk");
        const prefix = placeOf(b.placeId).name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
        setBookings((l) => [{ ...b, id, status: "upcoming", confirmation: makeCode(`${prefix}-R`) }, ...l]);
        notify({ kind: "booking", title: "Booking confirmed", detail: `${placeOf(b.placeId).name} · ${b.party} ${b.party === 1 ? "guest" : "guests"}`, placeId: b.placeId });
        return id;
      },
      cancelBooking: (id) => setBookings((l) => l.map((b) => (b.id === id ? { ...b, status: "cancelled" } : b))),
      waitlist,
      chatWith: (placeId) => chats[placeId] ?? [],
      sendChat: (placeId, text) => {
        const add = (m: Omit<ChatMessage, "id" | "at">) =>
          setChats((all) => ({ ...all, [placeId]: [...(all[placeId] ?? []), { ...m, id: makeCode("cm"), at: `Today ${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` }] }));
        add({ from: "me", text });
        // A stand-in reply from the business, so the thread reads like a conversation.
        setTimeout(() => add({ from: "business", text: `Thanks for your message! Someone from ${placeOf(placeId).name} will reply shortly.` }), 1500);
      },
      joinWaitlist: (placeId, party) => {
        const spot: WaitlistSpot = { id: makeCode("wl"), placeId, party, position: 2 + Math.floor(Math.random() * 4), quoteMins: 15 + party * 5, joinedAt: new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) };
        setWaitlist((l) => [spot, ...l.filter((w) => w.placeId !== placeId)]);
        return spot;
      },
      leaveWaitlist: (id) => setWaitlist((l) => l.filter((w) => w.id !== id)),

      tickets,
      findPromo: (eventId, code) => mockEventPromos.find((p) => p.eventId === eventId && p.code.toUpperCase() === code.trim().toUpperCase()),
      buyTickets: (eventId, qty, paid, promo, discount) => {
        const id = makeCode("ot");
        setTickets((l) => [
          {
            id,
            eventId,
            qty,
            paid,
            promoCode: promo?.code,
            discount,
            codes: Array.from({ length: qty }, () => makeCode("SPK-T")),
            status: "valid",
            bought: todayShort(),
            email: profile.email,
          },
          ...l,
        ]);
        setEvents((l) => l.map((e) => (e.id === eventId ? { ...e, ticketsLeft: Math.max(0, e.ticketsLeft - qty) } : e)));
        return id;
      },

      myCheckIns,
      checkedInToday: (id) => checkInDays[id] === todayIso(),
      checkIn: (id) => {
        if (checkInDays[id] === todayIso()) return false;
        setCheckInDays((d) => ({ ...d, [id]: todayIso() }));
        setMyCheckIns((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));
        return true;
      },
      checkInsOf: (id) => {
        const p = placeOf(id);
        const today = checkInDays[id] === todayIso() ? 1 : 0;
        return { all: p.checkIns + today, month: p.checkIns30d + today };
      },

      memories,
      addMemory: (placeId, uri) => setMemories((l) => [{ id: makeCode("me"), placeId, uri, by: profile.name, mine: true, date: todayShort() }, ...l]),
      removeMemory: (id) => setMemories((l) => l.filter((m) => m.id !== id)),

      notifications,
      unread: notifications.filter((n) => !n.read).length,
      markAllRead: () => setNotifications((l) => l.map((n) => ({ ...n, read: true }))),
      markRead: (id) => setNotifications((l) => l.map((n) => (n.id === id ? { ...n, read: true } : n))),
    };
  }, [profile, area, prefs, events, following, savedPosts, savedDeals, savedOffers, savedVouchers, likedPosts, memberships, ownedVouchers, giftCards, bookings, waitlist, chats, tickets, myCheckIns, checkInDays, memories, notifications, placeOf, eventOf, fresh]);

  return <CustomerContext.Provider value={value}>{children}</CustomerContext.Provider>;
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) throw new Error("useCustomer must be used inside CustomerProvider");
  return ctx;
}
