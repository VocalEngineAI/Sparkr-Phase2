import React from "react";
import { TermsPage, type TermsSection } from "../../components/business/Terms";

// Influencer Terms & Conditions (More → Terms & Conditions): the policy text that used to sit
// in banners on Discover's sheets, Inbox, Wallet, Linked Accounts, Events and Disputes.

const TERMS: TermsSection[] = [
  {
    id: "campaigns",
    title: "Campaigns",
    icon: "megaphone-outline",
    terms: [
      "Campaigns only show for platforms Sparkr has verified for you.",
      "If you're hired, you book a visit during the business's visit hours and post within 10 days of it.",
      "You post on your own accounts. No approval is needed before posting.",
      "Sparkr checks the post on your account where the platform allows it; otherwise the business confirms.",
      "The business has 7 days to ask for caption or hashtag changes. After that the post is approved automatically.",
      "Need a new visit time? The business approves the change. Cancelling a visit tells them right away.",
      "Your code tracks visits and redemptions. Customer details are never shared with you.",
    ],
  },
  {
    id: "accounts",
    title: "Linked accounts",
    icon: "share-social-outline",
    terms: [
      "Sparkr reviews new accounts before campaigns on that platform appear for you, usually within a day.",
      "Follower counts are yours to report; businesses check them before hiring.",
    ],
  },
  {
    id: "messages",
    title: "Messages",
    icon: "chatbubbles-outline",
    terms: [
      "You can message a business once they accept you for a campaign.",
      "Revision requests for captions and hashtags arrive in your inbox too.",
    ],
  },
  {
    id: "payments",
    title: "Payments",
    icon: "wallet-outline",
    terms: [
      "Paid campaigns are paid to your wallet within 72 hours of the business approving your post.",
      "Barter campaigns pay in dining or service credit at the business, so they don't show up in your wallet.",
      "Cash-outs are free and arrive in 1–2 business days. Money that's on the way can be cashed out once it lands.",
      "Sparkr never holds your money: payouts go straight from Stripe to your bank, with a receipt in Activity.",
    ],
  },
  {
    id: "events",
    title: "Event promotions",
    icon: "ticket-outline",
    terms: [
      "Each approved influencer gets a unique code and link. Tickets bought on Sparkr with it are credited to you.",
      "Both you and the business see the sales. Customer details are never shared.",
      "Earnings from event promotions aren't guaranteed.",
    ],
  },
  {
    id: "disputes",
    title: "Disputes",
    icon: "shield-checkmark-outline",
    terms: [
      "If a business doesn't keep to what was agreed, open a dispute from that campaign (“Raise a dispute” at the bottom).",
      "Sparkr reviews both sides and replies within 2 business days. The business is told a dispute was opened.",
    ],
  },
];

export default function TermsScreen() {
  return <TermsPage sections={TERMS} />;
}
