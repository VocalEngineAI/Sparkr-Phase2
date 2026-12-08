import type { FaqItem, GuideArticle, Invoice, OneTabPage, PaymentMethod, WalletDue, WalletTransaction } from "../types";

export const mockWalletTransactions: WalletTransaction[] = [
  {
    id: "wt_1",
    kind: "campaign",
    title: "Winter Roll Launch · @sushisoulnyc payout",
    amount: -250,
    date: "2026-12-05",
    time: "6:42 PM",
    invoice: "INV-2026-0112",
    breakdown: [
      { label: "Paid to @sushisoulnyc", amount: 212.5 },
      { label: "Sparkr fee (15%)", amount: 37.5 },
    ],
  },
  { id: "wt_2", kind: "sms", title: "SMS bundle · 1,000 messages", amount: -20, date: "2026-12-05", time: "11:05 AM", invoice: "INV-2026-0111" },
  { id: "wt_3", kind: "sponsored", title: "Sponsored post · 3 days", amount: -15, date: "2026-12-02", time: "4:20 PM", invoice: "INV-2026-0109" },
  { id: "wt_4", kind: "topup", title: "Wallet top-up", amount: 500, date: "2026-11-28", time: "9:15 AM", invoice: "INV-2026-0104", method: "Visa ·· 4242" },
  { id: "wt_5", kind: "ai", title: "AI review replies · November", amount: -12, date: "2026-11-28", time: "8:30 AM", invoice: "INV-2026-0103" },
  { id: "wt_6", kind: "addon", title: "One-Tab landing page · monthly", amount: -29, date: "2026-11-20", time: "7:00 AM", invoice: "INV-2026-0097" },
  { id: "wt_7", kind: "campaign", title: "Summer Sake Patio · featured listing", amount: -40, date: "2026-11-14", time: "1:48 PM", invoice: "INV-2026-0091" },
  { id: "wt_8", kind: "topup", title: "Wallet top-up", amount: 1000, date: "2026-11-02", time: "10:22 AM", invoice: "INV-2026-0085", method: "Visa ·· 4242" },
];

/**
 * Paid campaigns waiting on payment from the wallet — the 72-hour rule (docs/03). The
 * first one is the same payment the home screen nags about.
 */
export const mockWalletDues: WalletDue[] = [
  { id: "wd_1", campaign: "Omakase Night", handle: "@nycbites", amount: 150, hoursLeft: 18, approvedOn: "2026-12-07" },
];

/** Cards on file for top-ups. Sparkr never holds the money; the card is charged directly. */
export const mockPaymentMethods: PaymentMethod[] = [
  { id: "pm_1", brand: "visa", last4: "4242", expiry: "08/29", isDefault: true },
  { id: "pm_2", brand: "mastercard", last4: "5107", expiry: "02/28", isDefault: false },
];

/** Spend by category for the current month. */
export const mockWalletSpend: { label: string; amount: number }[] = [
  { label: "Campaigns", amount: 150 },
  { label: "Add-ons", amount: 29 },
  { label: "SMS & MMS", amount: 20 },
  { label: "Sponsored", amount: 15 },
  { label: "AI features", amount: 12 },
];

export const mockInvoices: Invoice[] = [
  { id: "inv_1", number: "INV-2026-0112", date: "Nov 26", description: "Campaign payout & platform fee", amount: 150 },
  { id: "inv_2", number: "INV-2026-0108", date: "Nov 24", description: "SMS bundle (1,000)", amount: 20 },
  { id: "inv_3", number: "INV-2026-0104", date: "Nov 20", description: "Wallet top-up", amount: 500 },
  { id: "inv_4", number: "INV-2026-0097", date: "Nov 1", description: "One-Tab landing page", amount: 29 },
];

export const mockWalletTopUps = [100, 250, 500, 1000];

export const mockOneTab: OneTabPage = {
  status: "live",
  url: "onetab.sparkr.app/tang-sushie",
  steps: [
    { label: "Setup form submitted", detail: "Business details, photos, menu and links", date: "Sep 2", done: true },
    { label: "Admin review", detail: "Sparkr approves within 5 business days", date: "Sep 5", done: true },
    { label: "Page set up & NFC tag mailed", detail: "Sparkr builds the page and ships your tags", date: "Sep 9", done: true },
    { label: "Live", detail: "Customers open your page with an NFC tap", date: "Sep 12", done: true },
  ],
  nfcTags: [
    { id: "nfc_1", location: "Storefront window", status: "active", tapsThisMonth: 214 },
    { id: "nfc_2", location: "Counter · cashier", status: "active", tapsThisMonth: 377 },
    { id: "nfc_3", location: "Table tents (×12)", status: "active", tapsThisMonth: 491 },
    { id: "nfc_4", location: "Williamsburg entrance", status: "inactive", tapsThisMonth: 0 },
  ],
};

export const mockFaqs: FaqItem[] = [
  {
    id: "faq_1",
    question: "When do I pay influencers on paid campaigns?",
    answer:
      "Within 72 hours of approving their post, from your Sparkr wallet. Sparkr deducts its platform fee and the rest goes to the influencer.",
  },
  {
    id: "faq_2",
    question: "What happens if I don't review a post?",
    answer: "Posts you don't respond to within 7 days of submission are approved automatically.",
  },
  {
    id: "faq_3",
    question: "Can I get a refund on a wallet top-up?",
    answer: "No. Wallet top-ups are non-refundable, but the balance never expires.",
  },
  {
    id: "faq_4",
    question: "Who handles reservation deposits?",
    answer:
      "You do. Sparkr collects deposits at booking, but your restaurant is responsible for managing each deposit against the final bill.",
  },
  {
    id: "faq_5",
    question: "How do Sparkr Coins work?",
    answer:
      "1 coin = $1 at your business only. Staff scan the customer's QR at checkout to add or redeem coins, at the reward rate you set.",
  },
];

/** Business user guide (slide 27), written from the feature rules in docs/03 and docs/07. */
export const mockGuideArticles: GuideArticle[] = [
  {
    id: "guide_campaigns",
    title: "Running your first influencer campaign",
    intro: "A campaign brings an influencer to your business for a visit and a post. You decide what you offer, who qualifies and when they can come; Sparkr handles the rest.",
    sections: [
      { heading: "1. Create it", body: "Marketing → Influencer Campaigns → New. Choose paid or barter, the platforms you want posts on, how many influencers, the dates, your visit hours and the minimum follower count. Barter means the visit is covered by your dining or service credit; paid adds a cash amount per influencer." },
      { heading: "2. Hire", body: "Influencers apply and you review their profiles and past posts. Applications stay open until every slot is filled, so you can take your time choosing." },
      { heading: "3. The visit and the post", body: "Each hired influencer books a visit inside your hours, then posts with a unique code or link. Visits and redemptions tracked through that code are what you see in Analytics." },
      { heading: "4. Review", body: "Approve the post or request changes to the caption or hashtags through in-app messaging. If you don't respond within 7 days, the post is approved automatically." },
      { heading: "5. Pay", body: "Barter campaigns complete when you approve the post. Paid campaigns are paid from your wallet within 72 hours of approval — Sparkr keeps its fee (10% under $100, 15% from $100 to $300, 20% above) and the influencer receives the rest. Keep your wallet topped up so the payment goes through on time." },
    ],
  },
  {
    id: "guide_members",
    title: "Setting up memberships, rewards and promotions",
    intro: "Membership is free and one tap for the customer. Every member gets the same card and the same offers — the work is in what you reward and how you keep in touch.",
    sections: [
      { heading: "Your membership card", body: "Customers → Membership cards. Add your logo and colours and choose what you ask for when someone joins (name, birthday, phone). Every member of your business carries this one card in the Sparkr app." },
      { heading: "Coins and rewards", body: "Customers → Coins & Rewards sets how many coins a dollar earns and when coins expire. Coins are specific to your business and can't be bought with money." },
      { heading: "Member promotions", body: "Customers → Member Promotions holds offers only members can redeem: birthday treats, seasonal specials, secret menu items. Everyone browsing your profile sees them; only members can use them." },
      { heading: "Staying in touch", body: "Build segments (regulars, lapsed, birthdays this month) and send SMS or picture messages from Marketing → SMS & Picture Messages. Messages use credits from your wallet." },
    ],
  },
  {
    id: "guide_coins",
    title: "Sparkr Coins at the counter",
    intro: "Coins are earned and redeemed in a few seconds at the till. Your staff only need the business app and the customer's phone.",
    sections: [
      { heading: "Awarding coins", body: "The customer opens their Sparkr card and shows its QR code. Staff open Customers → Coin scanner, scan it, enter the amount spent and confirm. Coins land on the customer's card straight away." },
      { heading: "Redeeming coins", body: "Scan the same QR, choose Redeem and enter how many coins the customer is using. The app shows the value against your reward rate and records it in the coin ledger." },
      { heading: "If the scan fails", body: "Ask the customer for the code under their QR and type it into the scanner. Every award and redemption is in Customers → Coins & Rewards → Coin ledger, so a mistake can be checked and reversed." },
    ],
  },
  {
    id: "guide_bookings",
    title: "Reservations, deposits and no-shows",
    intro: "Any Sparkr user can reserve a table or join your waitlist. Deposits and arrival checks are there to protect busy nights.",
    sections: [
      { heading: "Taking bookings", body: "Bookings → Reservations shows the day's bookings and waitlist. Guests get confirmations and reminders automatically; you can message any guest from their booking." },
      { heading: "Deposits", body: "Bookings → Booking Settings lets you require a deposit for large parties or peak times. The deposit is charged to the guest's card and goes to your Stripe account — Sparkr never holds it." },
      { heading: "Arrival checks and no-shows", body: "When a booking's time arrives, the home screen asks whether the party showed up. Mark them arrived, or free the table. Your no-show policy in Booking Settings decides what happens to any deposit." },
      { heading: "Cancellations", body: "Cancelling or rescheduling is always free for you. A guest's cancellation follows the cancellation window you set." },
    ],
  },
  {
    id: "guide_events",
    title: "Selling event tickets",
    intro: "Publish an event, sell tickets in the customer app and scan them at the door. Sparkr takes 10% of each ticket sale; the rest goes to your Stripe account.",
    sections: [
      { heading: "Create and publish", body: "Bookings → Events & Tickets → New event. Add the details, date, venue and ticket types, save as a draft, then publish when you're ready. Published events appear in Discover and on the map." },
      { heading: "Promo codes and influencers", body: "From the event, add promo codes (percent or fixed amount off, with limits and expiry) and invite influencers to promote it. They earn a commission on tickets sold through their code." },
      { heading: "At the door", body: "Open the event and tap Scan tickets. Each ticket's QR is marked used the moment it's scanned, so it can't be reused. Sales, check-ins and promo-code use are on the event's Sales section." },
    ],
  },
];
