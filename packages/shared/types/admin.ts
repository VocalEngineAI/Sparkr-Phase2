// Admin-only entities (Features 24–25): created and managed from admin-web, read by the
// business/customer/influencer apps once a backend exists to deliver them.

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
};
