export type BusinessCategory = "restaurant" | "nail_salon" | "spa";

export type Business = {
  id: string;
  name: string;
  category: BusinessCategory;
  cuisine?: string;
  ownerName: string;
  /** Stripe Connect is linked, so voucher, gift card and ticket money can be paid out. */
  payoutsConnected: boolean;
  ownerFirstName: string;
  /** The owner's login email and mobile — the account, not the business's public contact. */
  ownerEmail: string;
  ownerPhone: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  website: string;
  description: string;
  /** "$" to "$$$$" (customer-facing profile, slide 38). */
  priceRange: string;
  /** Prepaid, non-refundable business wallet (docs/03 Feature 1) — funds campaigns, SMS, AI, add-ons. */
  walletBalance: number;
  /** Google rating across connected locations (Feature 3). */
  googleRating: number;
  googleReviewCount: number;
  memberCount: number;
  /** Sparkr Coins currently outstanding across all members (Feature 14). */
  coinsOutstanding: number;
  /** The profile's pictures as the customer app shows them (hosted samples until uploads come
   *  with the backend; local URIs once picked in Business Profile): the square logo, the cover
   *  photo, then the gallery. */
  logo?: string;
  cover?: string;
  photos?: string[];
};

export type Branch = {
  id: string;
  name: string;
  address: string;
  isMain?: boolean;
  /** Holiday closures and one-off hours that override the weekly schedule on that date. */
  special?: SpecialDay[];
};

export type OpeningHours = {
  day: string;
  open?: string;
  close?: string;
  closed?: boolean;
};

/** A date that overrides a branch's weekly hours: a holiday closure or a one-off late night. */
export type SpecialDay = {
  id: string;
  /** ISO date, e.g. "2026-12-24". */
  date: string;
  label: string;
  closed: boolean;
  open?: string;
  close?: string;
};

/** An itemized menu entry. The business's own editor (`MENU_LABEL`) uploads photo pages
 *  instead; this structured form is what the customer app's menu section reads. */
export type MenuItem = { name: string; price: number; description?: string; tag?: string };
export type MenuSection = { title: string; items: MenuItem[] };
