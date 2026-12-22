// Admin-only entities (Features 24–26 and slide 58's role-based access / audit logs):
// created and managed from admin-web, read by the business/customer/influencer apps once a
// backend exists to deliver them.

/** Feature 25: a coupon code admin issues against a feature that costs Sparkr nothing
 *  (e.g. a featured post) — never SMS, MMS or AI reviews. */
export type Coupon = {
  id: string;
  code: string;
  kind: "percent" | "fixed";
  value: number;
  /** "all" or specific business names (Place.name) the code works for. */
  businesses: "all" | string[];
  /** Total redemptions allowed; undefined means uncapped (still needs an expiry). */
  maxUses?: number;
  uses: number;
  expires: string;
  status: "active" | "expired" | "exhausted" | "disabled";
};

/** Feature 24: posted at the top of a dashboard. One record can target several dashboards
 *  at once (e.g. a platform-wide notice reaching business and influencer together). */
export type AnnouncementAudience = "business" | "customer" | "influencer";

export type Announcement = {
  id: string;
  title: string;
  body: string;
  audiences: AnnouncementAudience[];
  /** ISO date range it's shown within; no `end` means it runs until turned off. */
  start: string;
  end?: string;
  active: boolean;
  /** The banner photo shown in the customer app's carousel: a full URL (admin's own upload,
   *  once that exists), or one of the bundled banner filenames in BANNER_IMAGES
   *  (apps/customer-app's AnnouncementBanner.tsx and admin-web's announcements page both
   *  know how to resolve those). */
  image?: string;
};

/** Slide 58: role-based access for the Sparkr team. */
export type StaffRole = "owner" | "admin" | "support" | "finance";

export type StaffMember = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  /** Display label, e.g. "Today, 9:12 AM". */
  lastActive: string;
  status: "active" | "invited";
};

/** Which part of the panel an admin action touched; the audit log filters on it. */
export type AuditArea =
  | "approvals"
  | "disputes"
  | "coupons"
  | "payments"
  | "features"
  | "announcements"
  | "featured"
  | "people"
  | "content"
  | "staff"
  | "fees";

/** Slide 58: one line of the audit log — who did what, to what, when. */
export type AuditEntry = {
  id: string;
  area: AuditArea;
  action: string;
  target: string;
  by: string;
  /** "YYYY-MM-DD". */
  date: string;
  /** Clock time within that date, e.g. "2:14 PM". */
  time: string;
};

/** Slide 41: an influencer sign-up waiting on admin review before they can use the app. */
export type InfluencerApplication = {
  id: string;
  name: string;
  handle: string;
  title: string;
  city: string;
  region: string;
  accounts: { platform: "instagram" | "tiktok" | "youtube" | "rednote"; handle: string; followers: number; verified: boolean }[];
  /** "YYYY-MM-DD". */
  submitted: string;
  status: "pending" | "approved" | "rejected";
  /** Why it was sent back, when it was. */
  note?: string;
};

/** Slide 23: a business's One-Tab add-on request, approved by admin within 5 business days. */
export type OneTabRequest = {
  id: string;
  business: string;
  /** Place.id, so the panel can show the business's logo. */
  placeId: string;
  requestedUrl: string;
  /** "YYYY-MM-DD". */
  submitted: string;
  /** What they asked for: pages, menus, tags. */
  summary: string;
  nfcTags: number;
  status: "pending" | "approved" | "rejected" | "live";
};

/** Slide 47 + docs/08: a price Sparkr charges for a paid feature; admin can adjust it. */
export type PlatformPrice = {
  id: string;
  label: string;
  /** Who buys it. */
  audience: "business" | "customer";
  amount: number;
  /** "per bundle", "per day", "per month", … */
  unit: string;
  /** Pricing still to be finalised with the client (docs/08 open items). */
  tbd?: boolean;
};

/** Sparkr's own earnings in one month, by revenue stream (docs/08-business-model.md). */
export type RevenueMonth = {
  /** "Jul", "Aug", … */
  month: string;
  campaigns: number;
  vouchers: number;
  tickets: number;
  sponsored: number;
  messaging: number;
  addons: number;
};
