import type {
  BusinessPost,
  Campaign,
  CampaignApplicant,
  CampaignPostReview,
  Deal,
  DealDaily,
  GiftCardProduct,
  GooglePost,
  GoogleReputation,
  GoogleReview,
  HiredInfluencer,
  InfluencerPerformance,
  InfluencerProfile,
  InfluencerThread,
  InfluencerVisit,
  OfferPerformance,
  PerformanceHighlight,
  ScheduledSocialPost,
  SmsAutomation,
  SmsCampaign,
  SocialAccount,
  Voucher,
} from "../types";

// --- Feature 1: Influencer campaigns ---------------------------------------

export const mockCampaigns: Campaign[] = [
  {
    id: "cmp_1",
    title: "Winter Roll Launch",
    cover: { kind: "photo", uri: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=900&h=506&q=70&auto=format&fit=crop" },
    type: "paid",
    status: "active",
    platforms: ["instagram", "tiktok"],
    slotsFilled: 3,
    slotsTotal: 5,
    partySize: 2,
    creditOffered: 120,
    paymentPerInfluencer: 150,
    startDate: "Nov 20",
    endDate: "Dec 20",
    applicants: 5,
    minFollowers: 10000,
    followerOffer: "Free spicy tuna hand roll with any order",
    visitHours: "Tue–Fri, 5–7 PM",
    branch: "Grand St",
  },
  {
    id: "cmp_2",
    title: "Omakase Night",
    cover: { kind: "photo", uri: "https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=900&h=506&q=70&auto=format&fit=crop" },
    type: "barter",
    status: "active",
    platforms: ["instagram", "youtube", "rednote"],
    slotsFilled: 4,
    slotsTotal: 4,
    partySize: 2,
    creditOffered: 180,
    startDate: "Nov 10",
    endDate: "Dec 5",
    applicants: 0,
    minFollowers: 5000,
    visitHours: "Sat–Sun, 6–9 PM",
    branch: "Grand St",
  },
  {
    id: "cmp_3",
    title: "Lunar New Year Menu",
    cover: { kind: "photo", uri: "https://images.unsplash.com/photo-1553621042-f6e147245754?w=900&h=506&q=70&auto=format&fit=crop" },
    type: "paid",
    status: "draft",
    platforms: ["instagram", "tiktok", "rednote"],
    slotsFilled: 0,
    slotsTotal: 10,
    partySize: 4,
    creditOffered: 100,
    paymentPerInfluencer: 200,
    startDate: "Jan 20",
    endDate: "Feb 15",
    applicants: 0,
    minFollowers: 1000,
    followerOffer: "Secret menu: golden yuzu roll",
    visitHours: "Daily, 12–3 PM",
    branch: "Williamsburg",
  },
  {
    id: "cmp_4",
    title: "Summer Sake Patio",
    type: "barter",
    status: "completed",
    platforms: ["instagram"],
    slotsFilled: 6,
    slotsTotal: 6,
    partySize: 2,
    creditOffered: 90,
    startDate: "Jul 1",
    endDate: "Aug 31",
    applicants: 0,
    minFollowers: 0,
    visitHours: "Daily, 4–7 PM",
    branch: "Grand St",
  },
];

export const mockPostReviews: CampaignPostReview[] = [
  {
    id: "pr_1",
    handle: "@sushiwithsam",
    campaignTitle: "Winter Roll Launch",
    platform: "instagram",
    submitted: "Submitted 4 days ago",
    autoApprovesIn: "Auto-approves in 3 days",
    caption: "The winter roll at @tangsushie is unreal 🍣 Use SAM10 for a free hand roll!",
  },
  {
    id: "pr_2",
    handle: "@eats.with.lina",
    campaignTitle: "Omakase Night",
    platform: "youtube",
    submitted: "Submitted 2 days ago",
    autoApprovesIn: "Auto-approves in 5 days",
    caption: "12-course omakase in Chinatown — full review. Code LINA for members.",
  },
];

export const mockApplicants: CampaignApplicant[] = [
  {
    id: "ap_1",
    handle: "@nycfoodcrawl",
    name: "Derek Owusu",
    campaignTitle: "Winter Roll Launch",
    platform: "tiktok",
    followers: 48200,
    location: "New York",
    pastCollabs: 12,
    partySize: 2,
  },
  {
    id: "ap_2",
    handle: "@hungryhana",
    name: "Hana Kim",
    campaignTitle: "Winter Roll Launch",
    platform: "instagram",
    followers: 21500,
    location: "New Jersey",
    pastCollabs: 7,
    partySize: 2,
  },
  {
    id: "ap_3",
    handle: "@bitesbyjules",
    name: "Julia Reyes",
    campaignTitle: "Winter Roll Launch",
    platform: "instagram",
    followers: 13900,
    location: "New York",
    pastCollabs: 3,
    partySize: 1,
  },
];

export const mockInfluencerDirectory: InfluencerProfile[] = [
  {
    id: "inf_1",
    handle: "@nycfoodcrawl",
    name: "Derek Owusu",
    accounts: [
      { platform: "tiktok", followers: 48200 },
      { platform: "instagram", followers: 22100 },
    ],
    location: "New York",
    pastCollabs: 12,
    category: "Food crawls",
  },
  {
    id: "inf_2",
    handle: "@sakesamurai",
    name: "Ken Ito",
    accounts: [{ platform: "youtube", followers: 61000 }],
    location: "New York",
    pastCollabs: 9,
    category: "Drinks & sake",
  },
  {
    id: "inf_3",
    handle: "@hungryhana",
    name: "Hana Kim",
    accounts: [
      { platform: "instagram", followers: 21500 },
      { platform: "rednote", followers: 8800 },
    ],
    location: "New Jersey",
    pastCollabs: 7,
    category: "Asian food",
  },
  {
    id: "inf_4",
    handle: "@torontotastes",
    name: "Mei Wong",
    accounts: [{ platform: "rednote", followers: 34000 }],
    location: "Ontario",
    pastCollabs: 15,
    category: "Restaurant reviews",
  },
  {
    id: "inf_5",
    handle: "@bitesbyjules",
    name: "Julia Reyes",
    accounts: [{ platform: "instagram", followers: 13900 }],
    location: "New York",
    pastCollabs: 3,
    category: "Date night spots",
  },
];

// --- Feature 2: Analytics & ROI ---------------------------------------------

export const mockAnalyticsKpis: PerformanceHighlight[] = [
  { id: "k_1", label: "Influencer visits", value: "48", changePct: 12 },
  { id: "k_2", label: "Code redemptions", value: "131", changePct: 18 },
  { id: "k_3", label: "Offer sales", value: "$3,420", changePct: 9 },
  { id: "k_4", label: "Deal revenue", value: "$6,870", changePct: 14 },
  { id: "k_5", label: "Voucher revenue", value: "$2,375", changePct: -3 },
  { id: "k_6", label: "Members via links", value: "57", changePct: 22 },
];

/** Hired per campaign; handles match the post reviews and performance rows. */
export const mockHiredInfluencers: HiredInfluencer[] = [
  { id: "hi_1", campaignTitle: "Winter Roll Launch", handle: "@sushiwithsam", name: "Sam Nakamura" },
  { id: "hi_2", campaignTitle: "Winter Roll Launch", handle: "@ramenandrolls", name: "Priya Desai" },
  { id: "hi_3", campaignTitle: "Omakase Night", handle: "@eats.with.lina", name: "Lina Park" },
  { id: "hi_4", campaignTitle: "Omakase Night", handle: "@nycbites", name: "Marco Reyes" },
  { id: "hi_6", campaignTitle: "Omakase Night", handle: "@sakesamurai", name: "Ken Ito" },
  { id: "hi_5", campaignTitle: "Summer Sake Patio", handle: "@nycbites", name: "Marco Reyes" },
];

/** The next given weekday (0 = Sunday) from today, today included, as "YYYY-MM-DD". */
function nextWeekday(day: number) {
  const d = new Date();
  d.setDate(d.getDate() + ((day - d.getDay() + 7) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Booked visits still ahead; days and times match the chats below and each campaign's visit hours. */
export const mockInfluencerVisits: InfluencerVisit[] = [
  { id: "iv_1", threadId: "th_2", handle: "@ramenandrolls", name: "Priya Desai", campaignTitle: "Winter Roll Launch", iso: nextWeekday(4), minutes: 18 * 60, guests: 2 },
  { id: "iv_2", threadId: "th_6", handle: "@sakesamurai", name: "Ken Ito", campaignTitle: "Omakase Night", iso: nextWeekday(0), minutes: 18 * 60, guests: 1 },
  { id: "iv_3", threadId: "th_4", handle: "@nycbites", name: "Marco Reyes", campaignTitle: "Omakase Night", iso: nextWeekday(0), minutes: 19 * 60, guests: 2 },
];

/** One thread per hired influencer, newest message last. */
export const mockInfluencerThreads: InfluencerThread[] = [
  {
    id: "th_1",
    handle: "@sushiwithsam",
    name: "Sam Nakamura",
    campaignTitle: "Winter Roll Launch",
    unread: 0,
    messages: [
      { id: "m1", from: "me", text: "Welcome aboard, Sam! Your code is SAM10. Followers get a free spicy tuna hand roll with it.", at: "Nov 28" },
      { id: "m2", from: "influencer", text: "Thank you! Booked Thursday Dec 10 at 6:30 for two.", at: "Nov 28" },
      { id: "m3", from: "me", text: "Perfect. Ask for the counter, Chef Tang will walk you through the winter rolls.", at: "Today · 9:12 AM" },
    ],
  },
  {
    id: "th_2",
    handle: "@ramenandrolls",
    name: "Priya Desai",
    campaignTitle: "Winter Roll Launch",
    unread: 1,
    messages: [
      { id: "m1", from: "influencer", text: "Hi! Excited for this one — can I bring a guest for the visit?", at: "Dec 1" },
      { id: "m2", from: "me", text: "Of course, up to 2 including you. Tue–Fri, 5–7 PM works best.", at: "Dec 1" },
      { id: "m3", from: "influencer", text: "Perfect, booking Thursday at 6.", at: "Today · 11:40 AM" },
    ],
  },
  {
    id: "th_3",
    handle: "@eats.with.lina",
    name: "Lina Park",
    campaignTitle: "Omakase Night",
    unread: 1,
    messages: [
      { id: "m1", from: "me", text: "Hi Lina, so glad to have you on Omakase Night! Saturdays 6–9 PM for the counter.", at: "Nov 25" },
      { id: "m2", from: "influencer", text: "Full review is up — 12-course omakase in Chinatown, code LINA for members.", at: "Today · 8:05 AM" },
    ],
  },
  {
    id: "th_4",
    handle: "@nycbites",
    name: "Marco Reyes",
    campaignTitle: "Omakase Night",
    unread: 0,
    messages: [
      { id: "m1", from: "influencer", text: "Locked in Sunday 7 PM for the tasting, bringing a +1.", at: "Nov 30" },
      { id: "m2", from: "me", text: "Great, we'll have a seat ready at the counter.", at: "Nov 30" },
    ],
  },
  {
    id: "th_6",
    handle: "@sakesamurai",
    name: "Ken Ito",
    campaignTitle: "Omakase Night",
    unread: 0,
    messages: [
      { id: "m1", from: "influencer", text: "Booked Sunday at 6 PM, just me. Happy to film the sake pairing too.", at: "Nov 30" },
      { id: "m2", from: "me", text: "Wonderful, see you at the counter.", at: "Nov 30" },
    ],
  },
  {
    id: "th_5",
    handle: "@nycbites",
    name: "Marco Reyes",
    campaignTitle: "Summer Sake Patio",
    unread: 0,
    messages: [{ id: "m1", from: "me", text: "Thanks for a great summer, Marco — your post wrapped the campaign perfectly.", at: "Aug 29" }],
  },
];

export const mockInfluencerPerformance: InfluencerPerformance[] = [
  { id: "ip_1", handle: "@sushiwithsam", code: "SAM10", visits: 19, redemptions: 46, newMembers: 21, offerSales: 1180 },
  { id: "ip_2", handle: "@eats.with.lina", code: "LINA", visits: 14, redemptions: 38, newMembers: 17, offerSales: 960 },
  { id: "ip_3", handle: "@nycbites", code: "NYCB", visits: 9, redemptions: 29, newMembers: 12, offerSales: 820 },
  { id: "ip_4", handle: "@ramenandrolls", code: "RNR5", visits: 6, redemptions: 18, newMembers: 7, offerSales: 460 },
];

export const mockOfferPerformance: OfferPerformance[] = [
  { id: "op_1", title: "Happy Hour · $5 hand rolls", kind: "deal", redemptions: 212, revenue: 4240 },
  { id: "op_2", title: "$125 for $100 dinner voucher", kind: "voucher", redemptions: 19, revenue: 2375 },
  { id: "op_3", title: "Free spicy tuna hand roll", kind: "influencer_offer", redemptions: 131, revenue: 3420 },
  { id: "op_4", title: "Secret menu · Torched salmon", kind: "deal", redemptions: 74, revenue: 2630 },
];

// --- Feature 3: Google management -------------------------------------------

export const mockGoogleRatingBreakdown: { stars: number; count: number }[] = [
  { stars: 5, count: 271 },
  { stars: 4, count: 74 },
  { stars: 3, count: 23 },
  { stars: 2, count: 10 },
  { stars: 1, count: 8 },
];

/** Average rating per month, oldest first (review trend). */
export const mockGoogleRatingTrend: { month: string; rating: number }[] = [
  { month: "Jun", rating: 4.5 },
  { month: "Jul", rating: 4.6 },
  { month: "Aug", rating: 4.5 },
  { month: "Sep", rating: 4.7 },
  { month: "Oct", rating: 4.8 },
  { month: "Nov", rating: 4.7 },
];

export const mockGoogleReviews: GoogleReview[] = [
  {
    id: "gr_0",
    author: "Priya K.",
    rating: 3,
    text: "Fresh fish and friendly staff, but the omakase felt rushed for the price. Would try the hand rolls next time.",
    time: "20m ago",
  },
  {
    id: "gr_1",
    author: "Alicia M.",
    rating: 5,
    text: "Best salmon nigiri in the city. The chef walked us through every piece.",
    time: "1h ago",
    aiReply: "Thank you, Alicia! Chef Tang loves sharing the story behind each piece. See you at the counter soon.",
  },
  {
    id: "gr_2",
    author: "Ben T.",
    rating: 4,
    text: "Great omakase, a little loud on Friday night but worth it.",
    time: "Yesterday",
    aiReply: "Thanks, Ben! Fridays do get lively. Try a Tuesday for a quieter counter.",
  },
  {
    id: "gr_3",
    author: "Grace L.",
    rating: 2,
    text: "Waited 25 minutes past our reservation time.",
    time: "3 days ago",
    aiReply: "We're sorry for the wait, Grace. That's not the experience we want for you. We'd love to welcome you back.",
  },
  {
    id: "gr_4",
    author: "Marcus D.",
    rating: 5,
    text: "Happy hour hand rolls are a steal.",
    time: "5 days ago",
    aiReply: "Thanks, Marcus! Happy hour runs 4–6 PM every weekday.",
  },
  {
    id: "gr_5",
    author: "Jenna R.",
    rating: 5,
    text: "Omakase was flawless from start to finish. The uni course alone is worth the trip downtown.",
    time: "1 week ago",
    aiReply: "Thank you, Jenna! The uni is Chef Tang's favourite course too. Hope to see you at the counter again soon.",
  },
  {
    id: "gr_6",
    author: "Tom H.",
    rating: 1,
    text: "Takeout order was wrong twice in one week. Food is good when it's right, but that's not acceptable.",
    time: "1 week ago",
    aiReply: "We're sorry, Tom. Two wrong orders is on us. Please message us and we'll make it right.",
  },
  {
    id: "gr_7",
    author: "Wei L.",
    rating: 4,
    text: "Great sake list and the staff know it well. Portions on the chirashi could be bigger.",
    time: "2 weeks ago",
    aiReply: "Thanks, Wei! Glad the sake pairings landed. We'll pass the chirashi note to the kitchen.",
  },
];

export const mockGooglePosts: GooglePost[] = [
  {
    id: "gp_1",
    title: "Winter roll is here",
    kind: "update",
    body: "Torched yellowtail, yuzu kosho and crispy shallot. On the menu all December at the Grand St counter.",
    time: "2 days ago",
    views: 1240,
  },
  {
    id: "gp_2",
    title: "$5 hand rolls, weekdays 4–6 PM",
    kind: "offer",
    body: "Happy hour is back. $5 hand rolls and half-price sake flights, Monday to Friday 4–6 PM. Walk-ins welcome.",
    time: "1 week ago",
    views: 2810,
  },
  {
    id: "gp_3",
    title: "Omakase Night with Chef Tang",
    kind: "event",
    body: "Twelve courses, one counter, Saturday Dec 6 at 7 PM. Seats are limited — book in the Sparkr app.",
    time: "2 weeks ago",
    views: 1975,
  },
];

export const mockGoogleReputation: GoogleReputation = {
  replyRatePct: 96,
  avgReplyTime: "1.8h",
  volume: [
    { month: "Jun", count: 22 },
    { month: "Jul", count: 31 },
    { month: "Aug", count: 27 },
    { month: "Sep", count: 35 },
    { month: "Oct", count: 41 },
    { month: "Nov", count: 38 },
  ],
};

export const mockGoogleProfileStats: PerformanceHighlight[] = [
  { id: "gs_1", label: "Profile views", value: "8,420", changePct: 11 },
  { id: "gs_2", label: "Direction requests", value: "612", changePct: 6 },
  { id: "gs_3", label: "Website clicks", value: "389", changePct: -2 },
  { id: "gs_4", label: "Calls", value: "144", changePct: 4 },
];

// --- Social media management ------------------------------------------------

export const mockSocialAccounts: SocialAccount[] = [
  { platform: "instagram", handle: "@tangsushie", connected: true, followers: 18400 },
  { platform: "facebook", handle: "Tang Sushie NYC", connected: true, followers: 6200 },
  { platform: "tiktok", handle: "@tangsushie", connected: true, followers: 9100 },
  { platform: "youtube", connected: false },
  { platform: "rednote", handle: "唐寿司 Tang Sushie", connected: true, followers: 3300 },
];

export const mockSocialPosts: ScheduledSocialPost[] = [
  {
    id: "sp_1",
    mediaId: "lib_dining",
    platforms: ["instagram", "facebook"],
    caption: "Winter roll: torched yellowtail, yuzu kosho, crispy shallot. Available all December. #nycsushi #omakase",
    when: "Today · 6:00 PM",
    dayOffset: 0,
    status: "scheduled",
  },
  {
    id: "sp_2",
    mediaId: "lib_clip_1",
    platforms: ["tiktok"],
    caption: "60 seconds behind the counter with Chef Tang 🔪 #sushitok",
    when: "Tomorrow · 12:30 PM",
    dayOffset: 1,
    status: "scheduled",
  },
  {
    id: "sp_3",
    mediaId: "lib_tripod",
    platforms: ["instagram", "facebook", "rednote"],
    caption: "Omakase Night is 70% sold. Grab the last seats in the app.",
    when: "Thu · 5:00 PM",
    dayOffset: 3,
    status: "scheduled",
  },
  {
    id: "sp_4",
    mediaId: "lib_dance",
    platforms: ["instagram", "facebook"],
    caption: "Happy hour is back: $5 hand rolls, 4–6 PM.",
    when: "Mon · 3:30 PM",
    dayOffset: -2,
    status: "posted",
    reach: 7420,
    engagementPct: 6.1,
  },
  {
    id: "sp_5",
    mediaId: "lib_clip_2",
    platforms: ["tiktok"],
    caption: "Slicing bluefin for tonight's omakase.",
    when: "Sat · 7:00 PM",
    dayOffset: -4,
    status: "posted",
    reach: 21800,
    engagementPct: 9.4,
  },
];

// --- Features 4–5: SMS & picture messages -----------------------------------

export const mockSmsCredits = { sms: 742, mms: 180, bundleSize: 1000 };

// Newest first. Every message the business has sent, scheduled or drafted; the Messaging
// screen reads them as one chat per audience. Sent counts are opted-in members at send time.
export const mockSmsCampaigns: SmsCampaign[] = [
  {
    id: "sms_1",
    name: "We miss you · 10% off",
    message: "Hey {first name}, we miss you at Tang Sushie! Here's 10% off your next visit, valid 14 days. Reply STOP to opt out.",
    kind: "mms",
    audience: "Not seen in 3 months",
    audienceId: "seg_3",
    status: "sent",
    when: "Nov 22",
    recipients: 214,
    delivered: 209,
    clicks: 31,
  },
  {
    id: "sms_2",
    name: "Happy hour reminder",
    message: "Tang Sushie: $5 hand rolls are back, weekdays 4–6 PM. Show this text for a free miso soup. Reply STOP to opt out.",
    kind: "sms",
    audience: "SMS opted in",
    audienceId: "seg_7",
    status: "sent",
    when: "Nov 18",
    recipients: 986,
    delivered: 971,
    clicks: 118,
  },
  {
    id: "sms_8",
    name: "Thanksgiving hours",
    message: "Tang Sushie is open Thanksgiving 12–8 PM, with a $48 omakase special. Members skip the line. Reply STOP to opt out.",
    kind: "sms",
    audience: "SMS opted in",
    audienceId: "seg_7",
    status: "sent",
    when: "Nov 25",
    recipients: 986,
    delivered: 968,
    clicks: 204,
  },
  {
    id: "sms_3",
    name: "Omakase Night · last seats",
    message: "Omakase Night is Friday Dec 5 and 6 seats are left. Our regulars book first: tap to reserve. Reply STOP to opt out.",
    kind: "sms",
    audience: "Top spenders",
    audienceId: "seg_8",
    status: "scheduled",
    when: "Dec 2 · 11:00 AM",
    recipients: 342,
  },
  {
    id: "sms_4",
    name: "Lunar New Year preview",
    message: "{first name}, you're invited to our Lunar New Year tasting on Jan 28 before it opens to everyone. Reply YES to hold a seat.",
    kind: "mms",
    audience: "Hand-picked (24)",
    status: "draft",
    when: "Not scheduled",
    recipients: 24,
  },
  {
    id: "sms_9",
    name: "Birthday dessert",
    message: "Happy birthday from Tang Sushie! 🎂 Enjoy a free dessert on us any day this week, just show this text. Reply STOP to opt out.",
    kind: "sms",
    audience: "Birthdays this month",
    audienceId: "seg_1",
    status: "sent",
    when: "Nov 1",
    recipients: 58,
    delivered: 58,
    clicks: 22,
  },
  {
    id: "sms_5",
    name: "Omakase Night · November",
    message: "Omakase Night returns Friday Nov 7: 12 courses, 12 seats, $120. Our regulars book first. Reply STOP to opt out.",
    kind: "sms",
    audience: "Top spenders",
    audienceId: "seg_8",
    status: "sent",
    when: "Nov 3",
    recipients: 338,
    delivered: 334,
    clicks: 61,
  },
  {
    id: "sms_6",
    name: "Second visit · free miso",
    message: "Thanks for trying Tang Sushie! Come back this month and the miso soup is on us. Show this text at the counter. Reply STOP to opt out.",
    kind: "sms",
    audience: "New but not returned",
    audienceId: "seg_5",
    status: "sent",
    when: "Oct 28",
    recipients: 119,
    delivered: 116,
    clicks: 27,
  },
  {
    id: "sms_7",
    name: "Chef's table invite",
    message: "{first name}, Chef Tang is hosting a 10-seat tasting on Oct 24 and would love you there. Reply YES and we'll hold a seat.",
    kind: "mms",
    audience: "Hand-picked (24)",
    status: "sent",
    when: "Oct 15",
    recipients: 24,
    delivered: 24,
    clicks: 17,
  },
  {
    id: "sms_10",
    name: "We miss you · October",
    message: "It's been a while! Tang Sushie's new fall menu is on, and your first hand roll is free this week. Reply STOP to opt out.",
    kind: "sms",
    audience: "Not seen in 3 months",
    audienceId: "seg_3",
    status: "sent",
    when: "Oct 9",
    recipients: 231,
    delivered: 224,
    clicks: 19,
  },
];

export const mockSmsAutomations: SmsAutomation[] = [
  {
    id: "au_1",
    name: "Birthday offer",
    description: "Free dessert, sent 3 days before each member's birthday",
    enabled: true,
    sentThisMonth: 41,
  },
  {
    id: "au_2",
    name: "Inactive nudge",
    description: "10% off for members not seen in 90 days",
    enabled: true,
    sentThisMonth: 63,
  },
  {
    id: "au_3",
    name: "Coin-expiry reminder",
    description: "Reminds members 14 days before their coins expire",
    enabled: false,
    sentThisMonth: 0,
  },
];

// --- Feature 6: Vouchers & gift cards ---------------------------------------

export const mockVouchers: Voucher[] = [
  {
    id: "v_1",
    title: "$125 for $100 dinner voucher",
    kind: "paid",
    price: 100,
    value: 125,
    sold: 19,
    redeemed: 11,
    revenue: 1900,
    validity: "Valid 90 days from purchase",
    validDays: 90,
    conditions: "Dinner only · not on Omakase Night",
    status: "active",
  },
  {
    id: "v_2",
    title: "Omakase for two",
    kind: "paid",
    price: 210,
    value: 240,
    sold: 6,
    redeemed: 2,
    revenue: 1260,
    validity: "Valid until Mar 31",
    validUntil: "2027-03-31",
    status: "active",
  },
  {
    id: "v_3",
    title: "Free edamame with any roll",
    kind: "free",
    value: 7,
    sold: 148,
    redeemed: 97,
    revenue: 0,
    validity: "Weekdays · valid 30 days",
    validDays: 30,
    status: "paused",
  },
];

export const mockGiftCards: GiftCardProduct[] = [
  { id: "gc_1", amount: 50, sold: 34, revenue: 1700, claimed: 29 },
  { id: "gc_2", amount: 100, sold: 21, revenue: 2100, claimed: 18 },
  { id: "gc_3", amount: 200, sold: 5, revenue: 1000, claimed: 5 },
];

// --- Feature 7: Happy hours & deals -----------------------------------------

// Deal timing is relative to when the app loads so countdowns, statuses and the 30-day
// analytics window stay meaningful on sample data. Real deals carry fixed timestamps.
const NOW = Date.now();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const ahead = (ms: number) => new Date(NOW + ms).toISOString();
const dateKey = (daysAgo: number) => new Date(NOW - daysAgo * DAY).toISOString().slice(0, 10);

/**
 * Spreads lifetime totals across the last 30 days (oldest first) with a weekend bump, only
 * on days the deal was running, so each series sums exactly to the totals. Deterministic.
 */
function dailyHistory(
  totals: { views: number; saves: number; redemptions: number; revenue: number },
  activeDaysAgo: [from: number, to: number] = [29, 0]
): DealDaily[] {
  const DAYS = 30;
  const weights = Array.from({ length: DAYS }, (_, i) => {
    const daysAgo = DAYS - 1 - i;
    if (daysAgo > activeDaysAgo[0] || daysAgo < activeDaysAgo[1]) return 0;
    const dow = new Date(NOW - daysAgo * DAY).getDay();
    return 1 + (dow === 5 || dow === 6 ? 0.6 : 0) + 0.2 * Math.sin(i * 1.7);
  });
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const allocate = (total: number) => {
    let cum = 0;
    let prev = 0;
    return weights.map((w) => {
      cum += w;
      const next = Math.round((total * cum) / sum);
      const v = next - prev;
      prev = next;
      return v;
    });
  };
  const v = allocate(totals.views);
  const sv = allocate(totals.saves);
  const r = allocate(totals.redemptions);
  const rev = allocate(totals.revenue);
  return weights.map((_, i) => ({ date: dateKey(DAYS - 1 - i), views: v[i], saves: sv[i], redemptions: r[i], revenue: rev[i] }));
}

const totals = (views: number, saves: number, redemptions: number, revenue: number) => ({ views, saves, redemptions, revenue });

export const mockDeals: Deal[] = [
  {
    id: "d_1",
    title: "Sushi Happy Hour",
    kind: "happy_hour",
    schedule: "Weekdays • 4 PM – 6 PM",
    timing: { type: "recurring", days: [1, 2, 3, 4, 5], start: "16:00", end: "18:00", startsAt: ago(60 * DAY) },
    highlight: "$5 ROLLS",
    image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=400&h=400&q=70&auto=format&fit=crop",
    offer: "Any hand roll for $5, up to 2 per visit",
    description: "Our weekday happy hour at the Grand St counter. Pairs with half-price sake flights.",
    minSpend: 15,
    redemptionLimit: 2,
    status: "live",
    active: true,
    ...totals(4810, 362, 212, 4240),
    history: dailyHistory(totals(4810, 362, 212, 4240)),
  },
  {
    id: "d_2",
    title: "Torched salmon secret roll",
    kind: "secret_menu",
    schedule: "Members only • every day",
    timing: { type: "ongoing", startsAt: ago(90 * DAY) },
    highlight: "OFF-MENU",
    image: "https://images.unsplash.com/photo-1615361200098-9e630ec29b4e?w=400&h=400&q=70&auto=format&fit=crop",
    offer: "Off-menu torched salmon roll with yuzu kosho",
    description: "Only Sparkr members can see this one. Ask for it by name at the counter.",
    status: "live",
    active: true,
    ...totals(2210, 198, 74, 2630),
    history: dailyHistory(totals(2210, 198, 74, 2630)),
  },
  {
    id: "d_3",
    title: "Half-price sake flight",
    kind: "flash",
    schedule: "Today • 8 PM – 10 PM",
    timing: { type: "window", startsAt: ago(35 * 60_000), endsAt: ahead(2 * HOUR + 10 * 60_000) },
    highlight: "50% OFF",
    image: "https://images.unsplash.com/photo-1664477407933-dd42ed0c6c62?w=400&h=400&q=70&auto=format&fit=crop",
    offer: "Three-pour sake flight for $12 (usually $24)",
    description: "Tonight only while the flight menu lasts. First 40 flights.",
    redemptionLimit: 40,
    expires: "Tonight",
    status: "live",
    active: true,
    ...totals(640, 51, 12, 360),
    history: dailyHistory(totals(640, 51, 12, 360), [0, 0]),
  },
  {
    id: "d_4",
    title: "Holiday bento box",
    kind: "limited_time",
    schedule: "Dec 15 – Dec 31",
    timing: { type: "window", startsAt: ahead(2 * DAY + 3 * HOUR + 15 * 60_000), endsAt: ahead(18 * DAY) },
    highlight: "$28 BENTO",
    image: "https://images.unsplash.com/photo-1696677049263-cc38af1c7681?w=400&h=400&q=70&auto=format&fit=crop",
    offer: "Seasonal bento with chef's selection, $28",
    description: "Limited holiday menu. Pre-launch saves come from the teaser post.",
    minSpend: 30,
    status: "scheduled",
    active: true,
    ...totals(0, 27, 0, 0),
    history: dailyHistory(totals(0, 27, 0, 0), [9, 0]),
  },
  {
    id: "d_5",
    title: "Halloween dragon roll",
    kind: "limited_time",
    schedule: "Oct 25 – Oct 31",
    timing: { type: "window", startsAt: ago(27 * DAY), endsAt: ago(20 * DAY) },
    highlight: "$16 ROLL",
    image: "https://images.unsplash.com/photo-1617196035154-1e7e6e28b0db?w=400&h=400&q=70&auto=format&fit=crop",
    offer: "Black-rice dragon roll, $16",
    minSpend: 20,
    expires: "Oct 31",
    status: "ended",
    active: false,
    ...totals(3120, 240, 158, 2528),
    history: dailyHistory(totals(3120, 240, 158, 2528), [27, 20]),
  },
];

// --- Feature 8: Business posts ----------------------------------------------

export const mockBusinessPosts: BusinessPost[] = [
  {
    id: "bp_1",
    caption: "Winter roll is here — torched yellowtail and yuzu kosho.",
    kind: "photo",
    time: "2h ago",
    likes: 184,
    saves: 61,
    views: 2350,
    linkedVoucher: "$125 for $100 dinner voucher",
    sponsoredDaysLeft: 2,
  },
  {
    id: "bp_2",
    caption: "Behind the counter: Chef Tang breaks down a bluefin.",
    kind: "video",
    time: "Yesterday",
    likes: 412,
    saves: 97,
    views: 6120,
  },
  {
    id: "bp_3",
    caption: "$5 hand rolls every weekday, 4–6 PM.",
    kind: "photo",
    time: "4 days ago",
    likes: 233,
    saves: 140,
    views: 3870,
  },
  {
    id: "bp_4",
    caption: "Omakase Night tickets are live.",
    kind: "photo",
    time: "1 week ago",
    likes: 151,
    saves: 58,
    views: 1990,
  },
  {
    id: "bp_5",
    caption: "Friday at the counter: twelve seats, one chef, sake on tap.",
    kind: "video",
    time: "2 weeks ago",
    likes: 298,
    saves: 74,
    views: 4410,
    linkedVoucher: "Omakase for two",
  },
  { id: "bp_6", caption: "Uni from Hokkaido landed this morning. Ask for it by the piece.", kind: "photo", time: "2 weeks ago", likes: 207, saves: 83, views: 3120 },
  { id: "bp_7", caption: "Rolling 200 hand rolls for the office party down the block.", kind: "video", time: "3 weeks ago", likes: 176, saves: 29, views: 2860 },
  { id: "bp_8", caption: "Chirashi bowl, lunch only. Twelve kinds of fish over warm rice.", kind: "photo", time: "3 weeks ago", likes: 162, saves: 71, views: 2240 },
  { id: "bp_9", caption: "New sake flight: three pours from Niigata, $18.", kind: "photo", time: "1 month ago", likes: 128, saves: 44, views: 1870, linkedVoucher: "Sake flight for two" },
  { id: "bp_10", caption: "Mochi ice cream is back for the season — black sesame first.", kind: "photo", time: "1 month ago", likes: 243, saves: 52, views: 3310 },
  { id: "bp_11", caption: "A quiet Tuesday at the counter, salmon belly on the board.", kind: "photo", time: "1 month ago", likes: 95, saves: 21, views: 1420 },
  { id: "bp_12", caption: "Knife work: 40 seconds, one yellowtail.", kind: "video", time: "5 weeks ago", likes: 388, saves: 102, views: 7230 },
  { id: "bp_13", caption: "Thank you for 1,000 members on Sparkr. Free miso this week for every member.", kind: "photo", time: "6 weeks ago", likes: 412, saves: 38, views: 5120 },
  { id: "bp_14", caption: "Tamago, the way my grandmother made it.", kind: "photo", time: "2 months ago", likes: 167, saves: 60, views: 2010 },
  { id: "bp_15", caption: "Weekend brunch set: miso soup, grilled mackerel, rice, pickles.", kind: "photo", time: "2 months ago", likes: 139, saves: 77, views: 1930 },
  { id: "bp_16", caption: "First snow on 6th Street. Hot sake all night.", kind: "photo", time: "2 months ago", likes: 221, saves: 33, views: 2690 },
];
