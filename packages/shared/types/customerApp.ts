// Customer app (Features 17–19, events from docs/07): Sparkr businesses as a customer sees
// them, and everything the customer owns (memberships, vouchers, gift cards, bookings,
// tickets, memories). Business-side records (with sales and analytics) live in the other
// type files; these are the public, customer-facing shapes.

import type { BusinessCategory, MenuSection, OpeningHours, SpecialDay } from "./business";
import type { DealKind, SocialPlatform } from "./marketing";
import type { GeoPoint } from "./influencer";

/** A Sparkr business's public profile (Feature 18). */
export type Place = {
  id: string;
  name: string;
  category: BusinessCategory;
  /** Line under the name, e.g. "Japanese · Sushi". */
  tagline: string;
  /** "$" to "$$$$". */
  priceRange: string;
  description: string;
  address: string;
  neighborhood: string;
  city: string;
  location: GeoPoint;
  /** IANA zone its booking times are in; New York when not set. */
  timeZone?: string;
  phone: string;
  email: string;
  website: string;
  hours: OpeningHours[];
  /** Holiday closures and one-off hours that override the weekly schedule on that date. */
  specialHours?: SpecialDay[];
  /** Profile handles, linked out to each platform. */
  socials: Partial<Record<SocialPlatform, string>>;
  /** Square logo mark, shown on its own (Your businesses) and over the cover on the profile. */
  logo: string;
  /** Cover photo, then the gallery. */
  cover: string;
  photos: string[];
  followers: number;
  /** All-time check-ins, shown on the profile. */
  checkIns: number;
  /** Check-ins over the last 30 days: what the Top Visited leaderboard ranks. */
  checkIns30d: number;
  /** Coins back on every bill, as a percent (1 coin = $1 at this business). */
  coinRatePct: number;
  /** The business lets members top up a wallet here (opt-in, Feature 17). */
  topUpEnabled: boolean;
  reservations: boolean;
  waitlist: boolean;
  /** Deposit rule, when the business takes deposits on bigger bookings. */
  deposit?: { fromParty: number; mode: "per_person" | "per_booking"; amount: number; cancelHours: number };
  /** $0.25-per-guest "special reservation" offered (Feature 16). */
  specialReservations?: boolean;
  /** The colour of this business's member card. */
  cardColor: "teal" | "coral" | "green" | "ink";
  /** Gift card amounts on sale; empty when the business doesn't sell them. */
  giftCardAmounts: number[];
  menu: MenuSection[];
  /** Holds a paid top spot in discovery right now. */
  sponsored?: boolean;
};

/** A happy hour or deal as customers see it (Feature 7): nothing to buy in advance. Seen by
 *  everyone, redeemed by members of the business, like every offer. */
export type PlaceDeal = {
  id: string;
  placeId: string;
  kind: DealKind;
  title: string;
  /** Big headline on the card ("$5 ROLLS"). */
  highlight: string;
  offer: string;
  schedule: string;
  image: string;
  /** Running at this moment. */
  liveNow: boolean;
  /** On at some point this week (the map's "this week's specials" filter). */
  thisWeek: boolean;
  minSpend?: number;
  limit?: string;
  /** Last day the deal can be used ("YYYY-MM-DD"), for its terms & conditions. */
  validUntil?: string;
  /** The business's own conditions, one per line, on top of the ones derived from the fields above. */
  terms?: string[];
  /**
   * Flash deals and secret menu items only: hidden behind a scratch-to-reveal card that pops
   * up every time the customer opens the business's profile.
   */
  scratch?: boolean;
};

/** A member offer (Feature 13): seen by everyone, used only by members. */
export type PlaceOffer = {
  id: string;
  placeId: string;
  title: string;
  detail: string;
  schedule: string;
  /** Photo for the promotion's tile (hosted sample photos until uploads come with the backend). */
  image?: string;
};

/** A voucher on sale (Feature 6): paid ("$125 for $100") or free. Anyone can buy one; members redeem. */
export type PlaceVoucher = {
  id: string;
  placeId: string;
  title: string;
  kind: "paid" | "free";
  price?: number;
  value: number;
  validity: string;
  /** Days it stays valid after purchase, when the voucher is duration-based. */
  validDays?: number;
  /** Fixed expiry date (ISO), when the voucher expires on a calendar date instead. */
  validUntil?: string;
  conditions?: string;
  /** Photo for the coupon card; without one the card uses the business's own photos. */
  image?: string;
};

/** A business post in the discovery feed (Feature 8). */
export type PlacePost = {
  id: string;
  placeId: string;
  /** A photo post, or a video (shown as a reel). */
  kind: "photo" | "video";
  caption: string;
  /** The photo; for a video, its cover. */
  image: string;
  /** A video's clip (hosted URL). */
  video?: string;
  time: string;
  likes: number;
  reposts: number;
  /** Links straight to one of the business's vouchers. */
  voucherId?: string;
  sponsored?: boolean;
};

export type EventKind = "food" | "music" | "wellness" | "class" | "party";

/** A published event (docs/07), as listed in Events & Tickets. */
export type PlaceEvent = {
  id: string;
  placeId: string;
  title: string;
  description: string;
  kind: EventKind;
  /** "YYYY-MM-DD". */
  date: string;
  /** "HH:MM", 24-hour. */
  startTime: string;
  endTime?: string;
  venue: string;
  address: string;
  price: number;
  ticketsLeft: number;
  ticketsTotal: number;
  cover: string;
};

/** A code typed at checkout: a business promo (discount) or an influencer's referral code. */
export type EventPromo = {
  code: string;
  eventId: string;
  type: "percent" | "fixed" | "referral";
  amount: number;
  /** Referral codes credit this influencer. */
  influencer?: string;
};

/** One movement on a membership: coins, or money for wallet top-ups. Newest first. */
export type MemberMovement = {
  id: string;
  kind: "earn" | "redeem" | "expire" | "bonus" | "topup" | "wallet_spend";
  coins?: number;
  /** Dollars, for top-ups and wallet spends. */
  amount?: number;
  bill?: number;
  /** Display date, e.g. "Dec 3". */
  date: string;
  note?: string;
};

/** The customer's membership at one business (Features 12, 14). */
export type Membership = {
  placeId: string;
  memberNo: string;
  /** "Mar 2025". */
  since: string;
  coins: number;
  /** Coins that lapse soon, if any. */
  expiring?: { coins: number; on: string };
  /** Top-up wallet balance at this business (dollars). */
  wallet: number;
  history: MemberMovement[];
};

export type OwnedVoucher = {
  id: string;
  voucherId: string;
  placeId: string;
  title: string;
  value: number;
  paid: number;
  /** Shown as a QR at the counter. */
  code: string;
  status: "active" | "redeemed" | "expired";
  bought: string;
  validUntil: string;
  conditions?: string;
};

export type GiftCard = {
  id: string;
  placeId: string;
  amount: number;
  code: string;
  direction: "sent" | "received";
  /** Who it went to, or who it came from. */
  person: string;
  /** Where a sent card's link went. */
  contact?: string;
  message?: string;
  date: string;
  /** pending: not yet accepted. claimed: accepted, in the wallet, still spendable.
   *  redeemed: scanned at the counter and spent. */
  status: "pending" | "claimed" | "redeemed";
};

/** A table or appointment (Feature 16). */
export type Booking = {
  id: string;
  placeId: string;
  /** "YYYY-MM-DD". */
  date: string;
  /** "HH:MM", 24-hour. */
  time: string;
  party: number;
  status: "upcoming" | "completed" | "cancelled";
  /** An upcoming booking the business hasn't confirmed yet. */
  pending?: boolean;
  deposit?: number;
  special?: boolean;
  request?: string;
  confirmation: string;
};

/** One message between a customer and a business (the profile's Chat). */
export type ChatMessage = {
  id: string;
  from: "me" | "business";
  text: string;
  /** "Today 6:12 PM", as shown under the bubble. */
  at: string;
};

export type WaitlistSpot = {
  id: string;
  placeId: string;
  party: number;
  position: number;
  quoteMins: number;
  joinedAt: string;
};

/** A ticket purchase: one QR per ticket, each single-use. */
export type OwnedTicket = {
  id: string;
  eventId: string;
  qty: number;
  /** Total paid. */
  paid: number;
  promoCode?: string;
  discount?: number;
  codes: string[];
  status: "valid" | "used";
  bought: string;
  email: string;
};

/** A photo on a business's Memories wall. */
export type Memory = {
  id: string;
  placeId: string;
  uri: string;
  by: string;
  mine?: boolean;
  date: string;
};

export type CustomerLanguage = "en" | "zh" | "vi" | "es" | "ko" | "ja" | "fr" | "it" | "hi" | "th";

/** The one Sparkr account (Feature 17); reused for every one-tap membership. */
export type CustomerProfile = {
  name: string;
  email: string;
  phone: string;
  /** "YYYY-MM-DD". */
  birthday: string;
  city: string;
  language: CustomerLanguage;
  photoUri?: string;
};

export type CustomerNotification = {
  id: string;
  kind: "deal" | "coins" | "ticket" | "booking" | "event" | "gift" | "offer";
  title: string;
  detail: string;
  time: string;
  placeId?: string;
  eventId?: string;
  read: boolean;
};
