"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";

// Feature 24's "full feature control": every numbered feature from docs/03-07, as a
// platform-wide switch. These toggles only flip this page's own local state today — there's
// no backend yet to actually gate the mobile apps on them — but the control surface itself
// is real and matches every feature those apps already ship (see CLAUDE.md's business-app/
// customer-app sections), not a placeholder list.
type Feature = { id: string; n?: string; label: string; detail: string };
type Group = { title: string; features: Feature[] };

const GROUPS: Group[] = [
  {
    title: "Business App",
    features: [
      { id: "campaigns", n: "1", label: "Influencer Campaigns", detail: "Paid/barter campaigns, applicants, hiring and visit tracking." },
      { id: "roi", n: "2", label: "Analytics & Influencer ROI", detail: "Results dashboard across influencers, offers, deals and vouchers." },
      { id: "google", n: "3", label: "Google Reviews & AI Replies", detail: "Connect Google, AI auto-replies to reviews." },
      { id: "social", label: "Social Media Management", detail: "Calendar/scheduling, AI captions, cross-posting to Facebook + Instagram." },
      { id: "sms", n: "4", label: "SMS Campaigns & AI Messaging", detail: "Mass SMS, AI copy assistant, automated triggers." },
      { id: "mms", n: "5", label: "Personalised Picture Messages", detail: "Team photo + AI name-on-sign MMS." },
      { id: "vouchers", n: "6", label: "Vouchers & Gift Cards", detail: "Paid/free vouchers, gift cards, Stripe Connect payout." },
      { id: "deals", n: "7", label: "Happy Hours & Deals", detail: "Flash deals, happy hours, secret menus, scheduling." },
      { id: "posts", n: "8", label: "Business Posts Feed", detail: "Photo/video posts into the customer discovery feed." },
      { id: "onetab", n: "9", label: "One-Tab Landing Page Add-On", detail: "Paid add-on page, admin-approved, NFC access." },
      { id: "customers", n: "10", label: "Customer Database & Segments", detail: "Member records, filters, segment builder." },
      { id: "import", n: "11", label: "Customer Import & Welcome Messages", detail: "CSV import, matched membership, free welcome send." },
      { id: "membership", n: "12", label: "Membership & Branded Cards", detail: "One-tap join, business-branded virtual card." },
      { id: "tiers", n: "13", label: "Membership Tiers & Promotions", detail: "Optional Bronze/Silver/Gold tiers, offers and promotions." },
      { id: "coins", n: "14", label: "Sparkr Coins & Rewards", detail: "Configurable reward rate, cashier QR scan, wallet top-up." },
      { id: "nfc", n: "15", label: "NFC Entry & Joining", detail: "In-store tags, tap to open the business page." },
      { id: "reservations", n: "16", label: "Reservations & Digital Waitlist", detail: "Booking calendar, deposits, waitlist, arrival check." },
    ],
  },
  {
    title: "Customer App",
    features: [
      { id: "discover", n: "17", label: "Discover & Save", detail: "Deals/rewards feed, follow/save, wallet top-up." },
      { id: "profiles", n: "18", label: "Business Profiles & Members-Only Offers", detail: "Profile page, Memories wall, check-ins, leaderboard." },
      { id: "map", n: "19", label: "Interactive Map", detail: "Pins, radius/city/type/specials filters, book from a pin." },
    ],
  },
  {
    title: "Influencer App",
    features: [
      { id: "signup", n: "20", label: "Influencer Sign-Up & Verification", detail: "Account linking, follower counts, admin approval." },
      { id: "infdiscover", n: "21", label: "Influencer Home & Discovery", detail: "Balance/earnings, AI-ranked and featured campaigns." },
      { id: "infcampaigns", n: "22", label: "Influencer Campaign Management", detail: "Pipeline, calendar, wallet, messaging, disputes." },
      { id: "liveposts", n: "23", label: "Influencer Live Posts & Links", detail: "Live-link proof, revision requests, unique codes." },
    ],
  },
  {
    title: "Cross-app",
    features: [{ id: "events", label: "Events & Tickets", detail: "Create/publish events, ticket sales, influencer promotion, My Tickets QR." }],
  },
];

export default function FeaturesPage() {
  const toast = useToast();
  const [state, setState] = useState<Record<string, boolean>>(() => Object.fromEntries(GROUPS.flatMap((g) => g.features.map((f) => [f.id, true]))));

  const toggle = (f: Feature) => {
    setState((s) => {
      const next = !s[f.id];
      toast.showToast(`${f.label} ${next ? "enabled" : "disabled"}`, next ? "success" : "error");
      return { ...s, [f.id]: next };
    });
  };

  return (
    <div className="flex flex-col admin-section-gap">
      <div>
        <h1 className="admin-title font-bold text-primary">Feature Control</h1>
        <p className="mt-1 text-sm text-secondary">Every feature across the business, customer and influencer apps, managed from one place (Feature 24).</p>
      </div>

      {GROUPS.map((group) => (
        <Card key={group.title}>
          <CardHeader>
            <CardTitle>{group.title}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-subtle">
              {group.features.map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-4 admin-card-pad">
                  <div className="flex items-start gap-3">
                    {f.n ? <span className="mt-0.5 shrink-0 rounded-md bg-subtle px-1.5 py-0.5 text-[10px] font-bold text-secondary">#{f.n}</span> : null}
                    <div>
                      <p className="text-sm font-semibold text-primary">{f.label}</p>
                      <p className="mt-0.5 text-xs text-secondary">{f.detail}</p>
                    </div>
                  </div>
                  <Switch checked={state[f.id]} onChange={() => toggle(f)} label={f.label} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardContent>
          <CardDescription>Switching a feature off here will gate it for every app once the backend's feature-flag service exists; today it only reflects here.</CardDescription>
        </CardContent>
      </Card>
    </div>
  );
}
