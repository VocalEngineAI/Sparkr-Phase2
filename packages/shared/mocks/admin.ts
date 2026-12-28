import type { Announcement, AuditEntry, Coupon, InfluencerApplication, OneTabRequest, PlatformPrice, RevenueMonth, StaffMember } from "../types";

export const mockCoupons: Coupon[] = [
  { id: "cp_1", code: "WELCOME50", kind: "fixed", value: 50, businesses: "all", maxUses: 100, uses: 24, expires: "2027-01-31", status: "active" },
  { id: "cp_2", code: "TANGFEATURE", kind: "percent", value: 100, businesses: ["Tang Sushie"], maxUses: 1, uses: 1, expires: "2026-12-01", status: "exhausted" },
  { id: "cp_3", code: "SPRING25", kind: "percent", value: 25, businesses: "all", uses: 61, expires: "2026-11-01", status: "expired" },
  { id: "cp_4", code: "SALONLAUNCH", kind: "percent", value: 50, businesses: ["Bella Nails & Lash", "Glow Nail Bar"], maxUses: 20, uses: 6, expires: "2027-02-28", status: "active" },
];

// The two ready-made banner graphics (the client's own Shein/Temu-style art), bundled in
// both apps so admin can actually show what the customer carousel shows: identical files
// live at apps/customer-app/assets/discover/<filename> (loaded via require()) and
// apps/admin-web/public/images/announcements/<filename> (loaded via its web path).
export const BANNER_IMAGES = ["win-free-rewards.jpg", "play-win-big.jpg"] as const;

// The announcement carousel only ships on the customer app's Discover screen today
// (business/influencer dashboards don't render one yet), so every announcement targets
// "customer" — admin's own Announcements page only offers that audience. Its `image` is
// what actually shows: AnnouncementBanner in apps/customer-app renders each live one's photo
// as a carousel slide (falling back to a default banner only when none of them has one).
export const mockAnnouncements: Announcement[] = [
  {
    id: "an_1",
    title: "New: Events & Tickets",
    body: "Discover local events from Sparkr businesses and buy tickets right in the app.",
    audiences: ["customer"],
    start: "2026-11-15",
    end: "2026-12-01",
    active: false,
  },
  {
    id: "an_2",
    title: "Gift cards are here",
    body: "Send a Sparkr gift card to anyone — they claim it right in the app, no account needed to receive it.",
    audiences: ["customer"],
    start: "2026-12-10",
    active: true,
    image: "win-free-rewards.jpg",
  },
  {
    id: "an_3",
    title: "Holiday deals, every day",
    body: "New happy hours and flash deals are dropping across the city through New Year's.",
    audiences: ["customer"],
    start: "2026-12-15",
    end: "2027-01-02",
    active: true,
    image: "play-win-big.jpg",
  },
];

export const mockStaff: StaffMember[] = [
  { id: "st_1", name: "Kenny Moy", email: "kenny@sparkr.app", role: "owner", lastActive: "Today, 9:12 AM", status: "active" },
  { id: "st_2", name: "Jordan Lee", email: "jordan@sparkr.app", role: "admin", lastActive: "Today, 8:40 AM", status: "active" },
  { id: "st_3", name: "Priya Natarajan", email: "priya@sparkr.app", role: "support", lastActive: "Yesterday, 6:05 PM", status: "active" },
  { id: "st_4", name: "Marco Silva", email: "marco@sparkr.app", role: "finance", lastActive: "Dec 18, 3:30 PM", status: "active" },
  { id: "st_5", name: "Ana Petrova", email: "ana@sparkr.app", role: "support", lastActive: "Invite sent Dec 19", status: "invited" },
];

export const mockAuditLog: AuditEntry[] = [
  { id: "au_1", area: "approvals", action: "Approved influencer profile", target: "Sam Nakamura · @sushiwithsam", by: "Jordan Lee", date: "2026-12-20", time: "4:52 PM" },
  { id: "au_2", area: "payments", action: "Sent payment reminder", target: "Omakase Night · Tang Sushie", by: "Marco Silva", date: "2026-12-20", time: "2:10 PM" },
  { id: "au_3", area: "coupons", action: "Created coupon", target: "SALONLAUNCH · 50% off", by: "Jordan Lee", date: "2026-12-19", time: "11:38 AM" },
  { id: "au_4", area: "featured", action: "Featured campaign", target: "Winter Roll Launch · Tang Sushie", by: "Kenny Moy", date: "2026-12-19", time: "10:02 AM" },
  { id: "au_10", area: "staff", action: "Invited staff member", target: "Ana Petrova · Support", by: "Kenny Moy", date: "2026-12-19", time: "8:30 AM" },
  { id: "au_5", area: "disputes", action: "Resolved dispute", target: "Pho Night · Pho Saigon", by: "Priya Natarajan", date: "2026-12-18", time: "5:45 PM" },
  { id: "au_6", area: "announcements", action: "Posted announcement", target: "Holiday hours reminder", by: "Jordan Lee", date: "2026-12-18", time: "9:20 AM" },
  { id: "au_7", area: "features", action: "Enabled feature", target: "Events & Tickets · all apps", by: "Kenny Moy", date: "2026-12-15", time: "1:15 PM" },
  { id: "au_8", area: "fees", action: "Changed fee", target: "Vouchers & gift cards · 5%", by: "Marco Silva", date: "2026-12-12", time: "3:04 PM" },
  { id: "au_9", area: "people", action: "Suspended business", target: "Glow Nail Bar", by: "Priya Natarajan", date: "2026-12-10", time: "12:48 PM" },
];

export const mockInfluencerApplications: InfluencerApplication[] = [
  {
    id: "ia_1",
    name: "Leila Haddad",
    handle: "@leilaeatsnyc",
    title: "Brooklyn brunch & bakeries",
    city: "Brooklyn",
    region: "NY",
    accounts: [
      { platform: "instagram", handle: "@leilaeatsnyc", followers: 27400, verified: false },
      { platform: "tiktok", handle: "@leilaeatsnyc", followers: 52100, verified: false },
    ],
    submitted: "2026-12-19",
    status: "pending",
  },
  {
    id: "ia_2",
    name: "Tomas Rivera",
    handle: "@nailedit.tomas",
    title: "Nail art & salon reviews",
    city: "Queens",
    region: "NY",
    accounts: [{ platform: "instagram", handle: "@nailedit.tomas", followers: 9800, verified: false }],
    submitted: "2026-12-18",
    status: "pending",
  },
  {
    id: "ia_3",
    name: "Grace Chen",
    handle: "@gracespadays",
    title: "Spa & wellness in NYC",
    city: "New York",
    region: "NY",
    accounts: [
      { platform: "rednote", handle: "@gracespadays", followers: 41000, verified: false },
      { platform: "youtube", handle: "@GraceSpaDays", followers: 3200, verified: false },
    ],
    submitted: "2026-12-17",
    status: "pending",
  },
  {
    id: "ia_4",
    name: "Owen Park",
    handle: "@owenpark.food",
    title: "Food vlogs",
    city: "Jersey City",
    region: "NJ",
    accounts: [{ platform: "youtube", handle: "@owenparkfood", followers: 1100, verified: false }],
    submitted: "2026-12-11",
    status: "rejected",
    note: "Linked channel has no food content yet; reapply once there are a few posts.",
  },
];

export const mockOneTabRequests: OneTabRequest[] = [
  {
    id: "ot_1",
    business: "Brooklyn Taco Co.",
    placeId: "pl_brooklyn_taco",
    requestedUrl: "onetab.sparkr.app/brooklyn-taco",
    submitted: "2026-12-18",
    summary: "Menu, catering form, 2 locations, Instagram link",
    nfcTags: 6,
    status: "pending",
  },
  {
    id: "ot_2",
    business: "Lotus Day Spa",
    placeId: "pl_lotus_spa",
    requestedUrl: "onetab.sparkr.app/lotus-day-spa",
    submitted: "2026-12-16",
    summary: "Treatment list, booking link, gift cards",
    nfcTags: 4,
    status: "pending",
  },
  {
    id: "ot_3",
    business: "Tang Sushie",
    placeId: "biz_tang_sushie",
    requestedUrl: "onetab.sparkr.app/tang-sushie",
    submitted: "2026-09-02",
    summary: "Menu, photos, reservations, 2 locations",
    nfcTags: 4,
    status: "live",
  },
];

export const mockPricing: PlatformPrice[] = [
  { id: "pr_sms500", label: "SMS bundle · 500 messages", audience: "business", amount: 12, unit: "per bundle" },
  { id: "pr_sms1000", label: "SMS bundle · 1,000 messages", audience: "business", amount: 20, unit: "per bundle" },
  { id: "pr_smsone", label: "SMS · pay per message", audience: "business", amount: 0.03, unit: "per message" },
  { id: "pr_mms", label: "Picture message (MMS)", audience: "business", amount: 0.08, unit: "per message" },
  { id: "pr_post1", label: "Sponsored post · 1 day", audience: "business", amount: 6, unit: "per slot" },
  { id: "pr_post3", label: "Sponsored post · 3 days", audience: "business", amount: 15, unit: "per slot" },
  { id: "pr_post7", label: "Sponsored post · 7 days", audience: "business", amount: 30, unit: "per slot" },
  // Sponsored deals: happy hours, deals, promotions, vouchers & coupons all buy the same
  // top-spot rotation (slide 46), priced on its own 1/3/7-day tier, independent of posts'.
  { id: "pr_deal1", label: "Sponsored deal · 1 day", audience: "business", amount: 6, unit: "per slot" },
  { id: "pr_deal3", label: "Sponsored deal · 3 days", audience: "business", amount: 15, unit: "per slot" },
  { id: "pr_deal7", label: "Sponsored deal · 7 days", audience: "business", amount: 30, unit: "per slot" },
  // Featured campaigns, same 1/3/7-day tier as the sponsored spots above.
  { id: "pr_featured1", label: "Featured campaign · 1 day", audience: "business", amount: 6, unit: "per campaign" },
  { id: "pr_featured3", label: "Featured campaign · 3 days", audience: "business", amount: 15, unit: "per campaign" },
  { id: "pr_featured7", label: "Featured campaign · 7 days", audience: "business", amount: 30, unit: "per campaign" },
  { id: "pr_onetab", label: "One-Tab landing page", audience: "business", amount: 29, unit: "per month" },
  { id: "pr_ai", label: "AI review replies", audience: "business", amount: 12, unit: "per month" },
  { id: "pr_special", label: "Special reservation", audience: "business", amount: 0.25, unit: "per guest" },
  { id: "pr_analytics", label: "Advanced analytics", audience: "business", amount: 0, unit: "per month", tbd: true },
];

/** `pr_post{days}` / `pr_deal{days}` / `pr_featured{days}`'s 1/3/7-day prices — business-app
 *  reads these instead of hardcoding its own numbers, so admin's Fees & Pricing page is the
 *  one place that sets them. */
function tierPrices(prefix: "pr_post" | "pr_deal" | "pr_featured"): { days: 1 | 3 | 7; price: number }[] {
  return [1, 3, 7].map((days) => ({ days: days as 1 | 3 | 7, price: mockPricing.find((p) => p.id === `${prefix}${days}`)?.amount ?? 0 }));
}
export const mockSponsorPrices = tierPrices("pr_post");
/** Happy hours, deals, promotions, vouchers & coupons all sponsor at these rates. */
export const mockDealSponsorPrices = tierPrices("pr_deal");
export const mockFeaturedCampaignPrices = tierPrices("pr_featured");

/** Last six months of Sparkr's own earnings, oldest first. */
export const mockPlatformRevenue: RevenueMonth[] = [
  { month: "Jul", campaigns: 410, vouchers: 180, tickets: 260, sponsored: 95, messaging: 140, addons: 116 },
  { month: "Aug", campaigns: 560, vouchers: 215, tickets: 310, sponsored: 120, messaging: 165, addons: 145 },
  { month: "Sep", campaigns: 640, vouchers: 240, tickets: 420, sponsored: 150, messaging: 180, addons: 174 },
  { month: "Oct", campaigns: 720, vouchers: 265, tickets: 390, sponsored: 185, messaging: 210, addons: 203 },
  { month: "Nov", campaigns: 905, vouchers: 310, tickets: 610, sponsored: 230, messaging: 240, addons: 232 },
  { month: "Dec", campaigns: 1140, vouchers: 345, tickets: 880, sponsored: 275, messaging: 260, addons: 261 },
];
