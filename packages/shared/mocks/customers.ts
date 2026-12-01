import type {
  CoinLedgerEntry,
  Customer,
  CustomerActivity,
  CustomerCoinEntry,
  CustomerImport,
  CustomerSegment,
  MemberPromotion,
  TierConfig,
  TopUpPackage,
} from "../types";

export const mockCustomers: Customer[] = [
  {
    id: "c_1",
    name: "Maya Rodriguez",
    phone: "(917) 555-0112",
    email: "maya.r@example.com",
    birthday: "Dec 4",
    coins: 86,
    tier: "gold",
    lastVisit: "Today",
    visits: 31,
    joined: "Mar 2025",
    smsOptIn: true,
    source: "app",
    spend12m: 2140,
    notes: "Prefers counter seats. Shellfish allergy.",
  },
  {
    id: "c_2",
    name: "Jordan Lee",
    phone: "(646) 555-0187",
    email: "jordan.lee@example.com",
    birthday: "Jun 18",
    coins: 12,
    tier: "silver",
    lastVisit: "Today",
    visits: 14,
    joined: "Jul 2025",
    smsOptIn: true,
    source: "nfc",
    spend12m: 960,
  },
  {
    id: "c_3",
    name: "Priya Shah",
    phone: "(347) 555-0129",
    email: "priya.shah@example.com",
    birthday: "Dec 19",
    coins: 140,
    tier: "gold",
    lastVisit: "3 days ago",
    visits: 42,
    joined: "Jan 2025",
    smsOptIn: true,
    source: "import",
    spend12m: 3380,
    notes: "VIP — anniversary in February.",
  },
  {
    id: "c_4",
    name: "Daniel Okafor",
    phone: "(718) 555-0164",
    email: "d.okafor@example.com",
    birthday: "Sep 2",
    coins: 34,
    tier: "bronze",
    lastVisit: "2 weeks ago",
    visits: 5,
    joined: "Sep 2025",
    smsOptIn: false,
    source: "influencer",
    spend12m: 310,
  },
  {
    id: "c_5",
    name: "Emily Chen",
    phone: "(212) 555-0193",
    email: "emily.chen@example.com",
    birthday: "Dec 27",
    coins: 58,
    tier: "silver",
    lastVisit: "1 month ago",
    visits: 11,
    joined: "May 2025",
    smsOptIn: true,
    source: "app",
    spend12m: 870,
  },
  {
    id: "c_6",
    name: "Lucas Alvarez",
    phone: "(929) 555-0175",
    email: "lucas.alvarez@example.com",
    birthday: "Apr 11",
    coins: 0,
    tier: "bronze",
    lastVisit: "4 months ago",
    visits: 2,
    joined: "Jul 2025",
    smsOptIn: true,
    source: "import",
    spend12m: 120,
  },
  {
    id: "c_7",
    name: "Sofia Rossi",
    phone: "(917) 555-0140",
    email: "sofia.rossi@example.com",
    birthday: "Feb 8",
    coins: 22,
    tier: "bronze",
    lastVisit: "7 months ago",
    visits: 3,
    joined: "Feb 2025",
    smsOptIn: false,
    source: "app",
    spend12m: 95,
  },
  {
    id: "c_8",
    name: "Kevin Park",
    phone: "(646) 555-0151",
    email: "kevin.park@example.com",
    birthday: "Oct 30",
    coins: 9,
    tier: "bronze",
    lastVisit: "Joined 5 weeks ago",
    visits: 1,
    joined: "Oct 2025",
    smsOptIn: true,
    source: "influencer",
    spend12m: 48,
  },
];

export const mockSegments: CustomerSegment[] = [
  { id: "seg_1", name: "Birthdays this month", description: "Members with a birthday in December", count: 64 },
  { id: "seg_2", name: "Not seen in 1 month", description: "Last check-in over 30 days ago", count: 318 },
  { id: "seg_3", name: "Not seen in 3 months", description: "Last check-in over 90 days ago", count: 214 },
  { id: "seg_4", name: "Not seen in 6 months", description: "Last check-in over 180 days ago", count: 97 },
  { id: "seg_5", name: "New but not returned", description: "One visit only, joined 30+ days ago", count: 126 },
  { id: "seg_6", name: "Claimed an offer", description: "Redeemed a deal or voucher in the last 90 days", count: 402 },
  { id: "seg_7", name: "SMS opted in", description: "Can receive SMS and picture messages", count: 986 },
  { id: "seg_8", name: "Gold & Silver members", description: "Members in the top two tiers", count: 342 },
];

export const mockImports: CustomerImport[] = [
  {
    id: "imp_1",
    fileName: "old_rewards_export.csv",
    date: "Oct 3",
    rows: 642,
    matched: 188,
    welcomeChannel: "sms",
    welcomeSent: 500,
  },
  {
    id: "imp_2",
    fileName: "williamsburg_list.csv",
    date: "Nov 14",
    rows: 117,
    matched: 31,
    welcomeChannel: "email",
    welcomeSent: 117,
  },
];

/** Sample rows from a CSV, as shown in the import preview. */
export const mockImportPreview: { name: string; phone: string; email: string; birthday: string; coins: number }[] = [
  { name: "Tom Becker", phone: "(212) 555-0101", email: "tom.b@example.com", birthday: "1990-03-14", coins: 25 },
  { name: "Aiko Tanaka", phone: "(646) 555-0102", email: "aiko.t@example.com", birthday: "1988-11-02", coins: 60 },
  { name: "Ravi Patel", phone: "(917) 555-0103", email: "ravi.p@example.com", birthday: "1995-07-21", coins: 10 },
];

export const mockTiers: TierConfig[] = [
  { tier: "bronze", threshold: 0, rewardPct: 5, members: 842 },
  { tier: "silver", threshold: 750, rewardPct: 7.5, members: 291 },
  { tier: "gold", threshold: 2000, rewardPct: 10, members: 115 },
];

export const mockMemberPromotions: MemberPromotion[] = [
  { id: "mp_1", title: "Gold members: free sake on Tuesdays", kind: "weekly", schedule: "Every Tuesday", active: true },
  { id: "mp_2", title: "Silver+: double coins at lunch", kind: "time_specific", schedule: "Weekdays · 12–3 PM", active: true },
  { id: "mp_3", title: "Christmas Eve tasting menu, 15% off", kind: "holiday", schedule: "Dec 24", active: true },
  { id: "mp_4", title: "Daily dessert for birthday month", kind: "daily", schedule: "Birthday month", active: false },
];

export const mockCoinSettings = {
  /** Percent of each purchase returned as coins (1 coin = $1). */
  rewardRatePct: 10,
  expiryMonths: 12,
  expiryReminder: true,
  issuedThisMonth: 1840,
  redeemedThisMonth: 1215,
};

export const mockCoinLedger: CoinLedgerEntry[] = [
  { id: "cl_1", customer: "Maya Rodriguez", kind: "earn", coins: 9, bill: 92, time: "12m ago" },
  { id: "cl_2", customer: "Jordan Lee", kind: "redeem", coins: 20, bill: 64, time: "2h ago" },
  { id: "cl_3", customer: "Priya Shah", kind: "earn", coins: 14, bill: 140, time: "3h ago" },
  { id: "cl_4", customer: "Emily Chen", kind: "earn", coins: 6, bill: 58, time: "Yesterday" },
  { id: "cl_5", customer: "Sofia Rossi", kind: "expire", coins: 8, time: "Yesterday" },
];

/**
 * Per-member coin history (newest first). Each member's entries add up to their current
 * `coins` balance from what they held before the oldest entry shown. 1 coin per $10 spent.
 */
export const mockCustomerCoinHistory: CustomerCoinEntry[] = [
  // Maya Rodriguez · 86 coins
  { id: "cc_101", customerId: "c_1", kind: "earn", coins: 9, bill: 92, date: "Nov 30", month: "November 2026", branch: "Grand St" },
  { id: "cc_102", customerId: "c_1", kind: "redeem", coins: 25, bill: 71, date: "Nov 22", month: "November 2026", branch: "Grand St" },
  { id: "cc_103", customerId: "c_1", kind: "earn", coins: 7, bill: 68, date: "Nov 14", month: "November 2026", branch: "Williamsburg" },
  { id: "cc_104", customerId: "c_1", kind: "earn", coins: 15, bill: 152, date: "Oct 31", month: "October 2026", branch: "Grand St" },
  { id: "cc_105", customerId: "c_1", kind: "redeem", coins: 30, bill: 88, date: "Oct 18", month: "October 2026", branch: "Grand St" },
  { id: "cc_106", customerId: "c_1", kind: "earn", coins: 11, bill: 110, date: "Oct 4", month: "October 2026", branch: "Williamsburg" },
  { id: "cc_107", customerId: "c_1", kind: "earn", coins: 20, bill: 205, date: "Sep 27", month: "September 2026", branch: "Grand St" },
  { id: "cc_108", customerId: "c_1", kind: "bonus", coins: 10, date: "Sep 12", month: "September 2026", note: "Birthday bonus" },

  // Jordan Lee · 12 coins
  { id: "cc_201", customerId: "c_2", kind: "earn", coins: 4, bill: 44, date: "Nov 30", month: "November 2026", branch: "Grand St", note: "On the $44 paid in cash" },
  { id: "cc_202", customerId: "c_2", kind: "redeem", coins: 20, bill: 64, date: "Nov 30", month: "November 2026", branch: "Grand St" },
  { id: "cc_203", customerId: "c_2", kind: "earn", coins: 8, bill: 82, date: "Nov 15", month: "November 2026", branch: "Grand St" },
  { id: "cc_204", customerId: "c_2", kind: "earn", coins: 10, bill: 96, date: "Oct 25", month: "October 2026", branch: "Williamsburg" },
  { id: "cc_205", customerId: "c_2", kind: "bonus", coins: 10, date: "Jul 8", month: "July 2026", note: "Welcome bonus" },

  // Priya Shah · 140 coins
  { id: "cc_301", customerId: "c_3", kind: "earn", coins: 14, bill: 140, date: "Nov 27", month: "November 2026", branch: "Grand St" },
  { id: "cc_302", customerId: "c_3", kind: "earn", coins: 22, bill: 215, date: "Nov 20", month: "November 2026", branch: "Grand St" },
  { id: "cc_303", customerId: "c_3", kind: "redeem", coins: 40, bill: 126, date: "Nov 8", month: "November 2026", branch: "Williamsburg" },
  { id: "cc_304", customerId: "c_3", kind: "earn", coins: 18, bill: 176, date: "Oct 24", month: "October 2026", branch: "Grand St" },
  { id: "cc_305", customerId: "c_3", kind: "bonus", coins: 15, date: "Oct 1", month: "October 2026", note: "Reached Gold tier" },
  { id: "cc_306", customerId: "c_3", kind: "earn", coins: 25, bill: 248, date: "Sep 19", month: "September 2026", branch: "Grand St" },
  { id: "cc_307", customerId: "c_3", kind: "earn", coins: 16, bill: 160, date: "Sep 5", month: "September 2026", branch: "Williamsburg" },

  // Daniel Okafor · 34 coins
  { id: "cc_401", customerId: "c_4", kind: "earn", coins: 6, bill: 62, date: "Nov 16", month: "November 2026", branch: "Williamsburg" },
  { id: "cc_402", customerId: "c_4", kind: "earn", coins: 9, bill: 90, date: "Oct 30", month: "October 2026", branch: "Williamsburg" },
  { id: "cc_403", customerId: "c_4", kind: "earn", coins: 9, bill: 85, date: "Oct 2", month: "October 2026", branch: "Grand St" },
  { id: "cc_404", customerId: "c_4", kind: "bonus", coins: 10, date: "Sep 14", month: "September 2026", note: "Welcome bonus" },

  // Emily Chen · 58 coins
  { id: "cc_501", customerId: "c_5", kind: "earn", coins: 6, bill: 58, date: "Oct 29", month: "October 2026", branch: "Grand St" },
  { id: "cc_502", customerId: "c_5", kind: "earn", coins: 9, bill: 88, date: "Oct 12", month: "October 2026", branch: "Grand St" },
  { id: "cc_503", customerId: "c_5", kind: "redeem", coins: 15, bill: 52, date: "Sep 20", month: "September 2026", branch: "Williamsburg" },
  { id: "cc_504", customerId: "c_5", kind: "earn", coins: 11, bill: 105, date: "Sep 3", month: "September 2026", branch: "Grand St" },

  // Lucas Alvarez · 0 coins
  { id: "cc_601", customerId: "c_6", kind: "expire", coins: 6, date: "Jul 21", month: "July 2026", note: "Unused for 12 months" },
  { id: "cc_602", customerId: "c_6", kind: "earn", coins: 6, bill: 62, date: "Jul 21", month: "July 2025", branch: "Grand St" },

  // Sofia Rossi · 22 coins
  { id: "cc_701", customerId: "c_7", kind: "expire", coins: 8, date: "Nov 28", month: "November 2026", note: "Earned Nov 2025, unused for 12 months" },
  { id: "cc_702", customerId: "c_7", kind: "earn", coins: 12, bill: 118, date: "May 2", month: "May 2026", branch: "Williamsburg" },
  { id: "cc_703", customerId: "c_7", kind: "earn", coins: 10, bill: 96, date: "Feb 14", month: "February 2026", branch: "Grand St" },
  { id: "cc_704", customerId: "c_7", kind: "earn", coins: 8, bill: 80, date: "Nov 28", month: "November 2025", branch: "Grand St" },

  // Kevin Park · 9 coins
  { id: "cc_801", customerId: "c_8", kind: "earn", coins: 4, bill: 48, date: "Oct 26", month: "October 2026", branch: "Grand St" },
  { id: "cc_802", customerId: "c_8", kind: "bonus", coins: 5, date: "Oct 26", month: "October 2026", note: "Welcome bonus via @sushiwithsam" },
];

/** Customer wallet top-up packages (business opt-in, slide 36). */
export const mockTopUpPackages: TopUpPackage[] = [
  { id: "tp_1", pay: 100, bonus: 10 },
  { id: "tp_2", pay: 200, bonus: 25 },
  { id: "tp_3", pay: 500, bonus: 75 },
  { id: "tp_4", pay: 1000, bonus: 200 },
];

export const mockCustomerActivity: CustomerActivity[] = [
  { id: "ca_1", customer: "Maya Rodriguez", kind: "coins_earned", detail: "Earned 9 coins on a $92 bill", time: "12m ago" },
  { id: "ca_2", customer: "Kevin Park", kind: "joined", detail: "Joined via @sushiwithsam's link", time: "40m ago" },
  { id: "ca_3", customer: "Jordan Lee", kind: "redeemed", detail: "Paid $20 of a $64 bill with coins", time: "2h ago" },
  { id: "ca_4", customer: "Priya Shah", kind: "visit", detail: "Checked in at Grand St", time: "3h ago" },
  { id: "ca_5", customer: "Emily Chen", kind: "voucher", detail: "Redeemed $125 for $100 dinner voucher", time: "Yesterday" },
  { id: "ca_6", customer: "Daniel Okafor", kind: "visit", detail: "Checked in at Williamsburg", time: "Yesterday" },
  { id: "ca_7", customer: "Lucas Alvarez", kind: "joined", detail: "Imported from old_rewards_export.csv", time: "Oct 3" },
];
