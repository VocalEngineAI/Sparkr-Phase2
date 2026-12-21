import React from "react";
import { TermsPage, type TermsSection } from "@sparkr/ui/components/Terms";

// Customer Terms & Conditions (Me → Terms & Conditions): everything about how Sparkr itself
// works for customers, so the feature screens carry no policy banners.

const TERMS: TermsSection[] = [
  {
    id: "account",
    title: "Your account",
    icon: "person-outline",
    terms: [
      "Sparkr is free for customers.",
      "One Sparkr account joins any business with one tap; the business sees your name, email, phone and birthday.",
      "You can delete your account in Settings. Memberships, coins and balances go with it.",
    ],
  },
  {
    id: "memberships",
    title: "Memberships & coins",
    icon: "card-outline",
    terms: [
      "Every member of a business gets the same card and the same member offers.",
      "Coins are earned at the rate each business sets and are worth $1 each, at that business only.",
      "Businesses may set coins to expire; Sparkr reminds you before they do.",
      "Coins have no cash value and can't be moved between businesses.",
    ],
  },
  {
    id: "wallet",
    title: "Top-ups",
    icon: "wallet-outline",
    terms: [
      "Top-ups are paid directly to the business and arrive as coins, which spend only there.",
      "Refunds of a top-up are up to the business.",
    ],
  },
  {
    id: "vouchers",
    title: "Vouchers & gift cards",
    icon: "gift-outline",
    terms: [
      "Vouchers and gift cards work only at the business that issued them, in store, until their end date.",
      "Anyone can see a business's happy hours, deals, promotions and vouchers, and buy or claim a voucher. Redeeming them takes a membership of that business, which is free.",
      "A gift card is claimed by the person it's sent to; until then you can resend the link.",
    ],
  },
  {
    id: "bookings",
    title: "Reservations & waitlists",
    icon: "calendar-outline",
    terms: [
      "Reservations, deposits and waitlist times are set by each business.",
      "Deposits are paid to the business, and refunds when you cancel are its decision.",
    ],
  },
  {
    id: "tickets",
    title: "Event tickets",
    icon: "ticket-outline",
    terms: [
      "Each ticket has its own single-use QR code, scanned at the door.",
      "Promo and referral codes apply at checkout only.",
      "If an event is cancelled, the business handles refunds.",
    ],
  },
  {
    id: "memories",
    title: "Memories & posts",
    icon: "images-outline",
    terms: [
      "Photos you add to a Memories wall are public on that business's page.",
      "You can remove your own photos at any time. Sparkr may remove photos that break community guidelines.",
    ],
  },
];

export default function TermsScreen() {
  return <TermsPage sections={TERMS} flat />;
}
