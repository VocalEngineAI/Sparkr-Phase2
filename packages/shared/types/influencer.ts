// Influencer side of the Business & Influencer App: Features 20–23 (sign-up & verification,
// home & discovery, campaign management, live posts & links) and event promotion
// (docs/05-influencer-app-features.md, docs/07-events-and-tickets.md).

import type { InfluencerPlatform } from "./marketing";

/** What kind of place a campaign is for (Sparkr serves restaurants, nail salons and spas). */
export type CreatorCategory = "Restaurant" | "Cafe" | "Bar" | "Nail salon" | "Spa";

/** Where a campaign sits in the influencer's pipeline. Undefined = open in Discover. */
export type CreatorStage = "invited" | "applied" | "hired" | "scheduled" | "posted" | "completed";

/** A point on the map (WGS84 degrees). */
export type GeoPoint = { lat: number; lng: number };

/** A named place to search around: the creator's location or an area they pick. */
export type CreatorPlace = { label: string; location: GeoPoint };

/** A campaign as the influencer sees it: the business's offer plus their own progress on it. */
export type CreatorCampaign = {
  id: string;
  business: string;
  category: CreatorCategory;
  neighborhood: string;
  /** US state or Canadian province code, e.g. "NY". */
  region: string;
  /** Where the business is; distances are measured from wherever the creator searches. */
  location: GeoPoint;
  title: string;
  description: string;
  type: "paid" | "barter";
  /** Cash per influencer on paid campaigns, before Sparkr's fee. */
  payment?: number;
  /** Dining / service credit for the visit. */
  credit: number;
  platforms: InfluencerPlatform[];
  /** 0 = no minimum. */
  minFollowers: number;
  slotsLeft: number;
  slotsTotal: number;
  /** Most people the influencer can bring to the visit, themselves included. */
  partySize: number;
  visitHours: string;
  /** Display dates, e.g. "Nov 20". */
  startDate: string;
  endDate: string;
  /** Last day of the campaign ("YYYY-MM-DD"), for sorting and the calendar. */
  endsIso: string;
  /** When the business posted the campaign ("YYYY-MM-DD"), for the admin panel's Newest sort. */
  createdIso: string;
  /** Optional offer the influencer's followers can claim with their code. */
  followerOffer?: string;
  /** Paid placement at the top of Discover (up to 30 days). */
  featured?: boolean;
  /** AI recommendation score (0–100) and the reason shown with it. */
  match: number;
  matchReason: string;
  /** How busy the business is on Sparkr; feeds the AI ranking. */
  activity: "Very active" | "Active" | "New on Sparkr";

  // The influencer's own progress
  stage?: CreatorStage;
  saved?: boolean;
  /** When the business invited them / they applied, e.g. "2d ago". */
  stageNote?: string;
  /** Booked visit: date "YYYY-MM-DD" and time in minutes after midnight. */
  visit?: { iso: string; minutes: number; guests: number };
  /** Post due date "YYYY-MM-DD" (10 days after the visit unless agreed otherwise). */
  postDueIso?: string;
  /** Unique code / link assigned on hire. */
  code?: string;
  /** Proof of posting: the live link for each platform's post (Reel, video, Short, post). */
  liveLinks?: { platform: InfluencerPlatform; url: string; submitted: string }[];
  /** Proof for content with no lasting link (Instagram Stories expire): local image URIs. */
  screenshots?: { platform: InfluencerPlatform; uri: string; submitted: string }[];
  review?: {
    status: "in_review" | "revision" | "approved";
    /** e.g. "5 days": no business response by then = approved. */
    autoApprovesIn?: string;
    /** Caption / hashtag change the business asked for. */
    request?: string;
  };
  payout?: { status: "pending" | "paid"; date: string };
  /** Followers who used the code (visible to both sides). */
  redemptions?: number;
  /**
   * What the code / link brought in (counts only; customer details are never shared):
   * `joined` = people who got the Sparkr app through it and became members of the business,
   * `visits` = their check-ins at the business, `weekly` = joins per week, oldest first
   * (the last 8 weeks, this week last), `revenue` = what those members spent at the business
   * (dollars), as the business records it.
   */
  referrals?: { joined: number; visits: number; revenue: number; weekly: number[] };
};

export type CreatorAccount = {
  platform: InfluencerPlatform;
  handle?: string;
  /** Self-reported; businesses verify it themselves. */
  followers?: number;
  /** Sparkr verifies each platform before campaigns on it are shown. */
  status: "verified" | "pending" | "not_linked";
};

export type CreatorProfile = {
  name: string;
  handle: string;
  /** Profile photo (local URI until uploads come with the backend); initials when unset. */
  photoUri?: string;
  /** Creator title, used by the AI ranking ("NYC food creator"). */
  title: string;
  bio: string;
  categories: string[];
  city: string;
  region: string;
  /** Where Discover searches from by default ("Current location" until GPS is wired up). */
  home: CreatorPlace;
  /** Sparkr admin approval of the profile. */
  approval: "approved" | "pending" | "rejected";
  accounts: CreatorAccount[];
  pastCollabs: number;
  /** Share of hired campaigns posted on time. */
  onTimePct: number;
  memberSince: string;
};

export type CreatorWallet = {
  available: number;
  /** Approved or awaiting approval, not yet paid out. */
  pending: number;
  lifetime: number;
  payoutMethod: string;
};

export type CreatorPayout = {
  id: string;
  title: string;
  business: string;
  kind: "campaign" | "event" | "withdrawal";
  /** What the business paid (campaigns) or the commission earned (events). */
  gross: number;
  /** Sparkr's fee, taken before the influencer is paid. */
  fee: number;
  net: number;
  status: "paid" | "processing" | "pending";
  /** "YYYY-MM-DD". */
  date: string;
  /** Clock time within that date, e.g. "2:14 PM". */
  time: string;
};

export type CreatorMessage = { id: string; from: "me" | "business"; text: string; at: string };

/** Chat with a business; opens only once the business hires the influencer. */
export type CreatorThread = {
  campaignId: string;
  business: string;
  /** Who replies for the business. */
  contact: string;
  messages: CreatorMessage[];
  unread: number;
};

/** A published event the business opened to influencer promotion. */
export type PromoEvent = {
  id: string;
  title: string;
  business: string;
  /** "YYYY-MM-DD" */
  dateIso: string;
  time: string;
  venue: string;
  /** The event's cover photo, same as the business side shows. */
  photoUri?: string;
  price: number;
  /** Earned per ticket sold through the influencer's code / link. */
  commission: number;
  ticketsLeft: number;
  capacity: number;
  /** open → requested (waiting on the business) → approved (code issued). */
  status: "open" | "requested" | "approved";
  code?: string;
  link?: string;
  ticketsSold?: number;
  clicks?: number;
};

export type CreatorDispute = {
  id: string;
  campaignId: string;
  campaignTitle: string;
  business: string;
  reason: string;
  detail: string;
  status: "open" | "under_review" | "resolved";
  opened: string;
  resolution?: string;
};
