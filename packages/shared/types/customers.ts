// Customers: Features 10–14 (database & segments, import, membership card, member promotions, coins).
// Customers have no tiers: every member gets the same card. Tiers belong to businesses (their
// Sparkr plan), which is not built yet.

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  birthday: string;
  coins: number;
  lastVisit: string;
  visits: number;
  joined: string;
  /** SMS consent, tracked per customer (Feature 10). */
  smsOptIn: boolean;
  source: "app" | "nfc" | "import" | "influencer";
  /** Spend over the last 12 months. */
  spend12m: number;
  /** Free text the business keeps on the member (allergies, preferences, how they heard). */
  note?: string;
};

export type CustomerSegment = {
  id: string;
  name: string;
  description: string;
  count: number;
};

export type CustomerImport = {
  id: string;
  fileName: string;
  date: string;
  rows: number;
  /** Rows already matched to a Sparkr account by email or phone. */
  matched: number;
  welcomeChannel: "sms" | "email";
  welcomeSent: number;
};

export type MemberPromotionKind = "daily" | "weekly" | "time_specific" | "holiday" | "birthday";

/** What a member gets. */
export type MemberOffer =
  | { type: "percent_off"; value: number }
  | { type: "amount_off"; value: number }
  | { type: "free_item"; item: string }
  | { type: "bonus_coins"; value: number }
  | { type: "coin_multiplier"; value: number };

/**
 * A member offer (Feature 13). Every member sees the same offers; there are no customer tiers.
 * The schedule fields used depend on the kind: daily (optional hours), weekly (days, optional
 * hours), time-specific (days + hours), holiday (dates), birthday (a window round each
 * member's birthday).
 */
export type MemberPromotion = {
  id: string;
  title: string;
  kind: MemberPromotionKind;
  /** Switched on by the business. Holiday offers also start and end on their dates. */
  active: boolean;
  offer: MemberOffer;
  /** Weekdays it runs, 0 = Sunday (weekly, time-specific). */
  days?: number[];
  /** Hours it runs, "HH:MM" 24-hour (required for time-specific, optional for daily / weekly). */
  startTime?: string;
  endTime?: string;
  /** "YYYY-MM-DD" (holiday). */
  startDate?: string;
  endDate?: string;
  birthdayWindow?: "day" | "week" | "month";
  minSpend?: number;
  /** Send members a push notification when it starts. */
  notify: boolean;
  /** Last 30 days: times used, and sales on the bills it was used on. */
  redemptions: number;
  revenue: number;
  /** Photo for the customer app's promotion tile (hosted sample or a local URI once picked). */
  image?: string;
};

export type CoinLedgerEntry = {
  id: string;
  customer: string;
  kind: "earn" | "redeem" | "expire";
  coins: number;
  bill?: number;
  /** The day, "YYYY-MM-DD". */
  date: string;
  /** Clock time that day, e.g. "1:42 PM". */
  time: string;
};

/**
 * One movement in a member's coin balance, for their history on the customer page. Newest
 * first; the running balance is worked out from the member's current `coins`.
 */
export type CustomerCoinEntry = {
  id: string;
  customerId: string;
  /** earn = on a bill · redeem = paid part of a bill · expire = unused for 12 months · bonus = welcome / birthday / member promotion. */
  kind: "earn" | "redeem" | "expire" | "bonus";
  coins: number;
  /** The bill the coins were earned on or paid towards. */
  bill?: number;
  /** Display date, e.g. "Nov 30". */
  date: string;
  /** Month group, e.g. "November 2026". */
  month: string;
  branch?: "Grand St" | "Williamsburg";
  /** Short reason, used for bonuses and expiries. */
  note?: string;
};

/** Customer wallet top-up package (opt-in per business, slide 36). */
export type TopUpPackage = {
  id: string;
  pay: number;
  bonus: number;
};

export type CustomerActivity = {
  id: string;
  customer: string;
  kind: "visit" | "coins_earned" | "redeemed" | "joined" | "voucher";
  detail: string;
  time: string;
};
