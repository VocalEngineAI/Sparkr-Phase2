"use client";

import { useState } from "react";
import { useAdmin } from "@/lib/admin-context";
import { Page } from "@/components/admin/Page";
import { Card, Rows, Section } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { SwitchRow } from "@/components/ui/Switch";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";

// Feature 24's "every feature, managed from admin": one switch per numbered feature from
// docs/03–07, grouped by the app it lives in. Flipping one only updates this page until the
// backend's feature-flag service exists, but the control surface matches what the apps ship.
type Feature = { id: string; n?: string; label: string; detail: string; paid?: boolean };
type GroupKey = "business" | "customer" | "influencer" | "cross";

const GROUPS: { key: GroupKey; title: string; features: Feature[] }[] = [
  {
    key: "business",
    title: "Business app",
    features: [
      { id: "campaigns", n: "1", label: "Influencer Campaigns", detail: "Paid and barter campaigns, applicants, hiring, visit tracking." },
      { id: "roi", n: "2", label: "Analytics & Influencer ROI", detail: "Results across influencers, offers, deals and vouchers.", paid: true },
      { id: "google", n: "3", label: "Google Reviews & AI Replies", detail: "Connect Google, AI replies posted as the owner.", paid: true },
      { id: "social", label: "Social Media Management", detail: "Calendar, AI captions, cross-posting to Facebook and Instagram.", paid: true },
      { id: "sms", n: "4", label: "SMS Campaigns & AI Messaging", detail: "Mass SMS, AI copy, automated triggers.", paid: true },
      { id: "mms", n: "5", label: "Personalised Picture Messages", detail: "Team photo with the customer's name on a sign.", paid: true },
      { id: "vouchers", n: "6", label: "Vouchers & Gift Cards", detail: "Paid and free vouchers, gift cards, Stripe payouts." },
      { id: "deals", n: "7", label: "Happy Hours & Deals", detail: "Flash deals, happy hours, secret menus." },
      { id: "posts", n: "8", label: "Business Posts", detail: "Photo and video posts in the customer feed." },
      { id: "onetab", n: "9", label: "One-Tab Landing Page", detail: "Admin-approved add-on page with NFC tags.", paid: true },
      { id: "customers", n: "10", label: "Customer Database & Segments", detail: "Member records, filters, segments." },
      { id: "import", n: "11", label: "Customer Import & Welcome Messages", detail: "CSV import, matched members, free welcome send." },
      { id: "membership", n: "12", label: "Membership & Branded Cards", detail: "One-tap join and the business's own member card." },
      { id: "promotions", n: "13", label: "Member Promotions", detail: "Daily, weekly, holiday and birthday offers for members." },
      { id: "coins", n: "14", label: "Sparkr Coins & Rewards", detail: "Reward rate, cashier scan, customer wallet top-ups." },
      { id: "nfc", n: "15", label: "NFC Entry & Joining", detail: "In-store tags that open the business page." },
      { id: "reservations", n: "16", label: "Reservations & Waitlist", detail: "Bookings, deposits, waitlist, special reservations." },
    ],
  },
  {
    key: "customer",
    title: "Customer app",
    features: [
      { id: "discover", n: "17", label: "Discover & Save", detail: "Deals and rewards feed, follow, save, wallet top-up." },
      { id: "profiles", n: "18", label: "Business Profiles & Members-Only Offers", detail: "Profile page, Memories wall, check-ins, leaderboard." },
      { id: "map", n: "19", label: "Interactive Map", detail: "Pins, radius and category filters, book from a pin." },
      { id: "reels", label: "Reels Feed", detail: "Video posts from businesses, full screen." },
    ],
  },
  {
    key: "influencer",
    title: "Influencer app",
    features: [
      { id: "signup", n: "20", label: "Sign-Up & Verification", detail: "Account linking, follower counts, admin approval." },
      { id: "infdiscover", n: "21", label: "Home & Discovery", detail: "Earnings, AI-ranked and featured campaigns." },
      { id: "infcampaigns", n: "22", label: "Campaign Management", detail: "Pipeline, calendar, wallet, messaging, disputes." },
      { id: "liveposts", n: "23", label: "Live Posts & Links", detail: "Proof of posting, revision requests, unique codes." },
    ],
  },
  {
    key: "cross",
    title: "Across apps",
    features: [
      { id: "events", label: "Events & Tickets", detail: "Publish events, sell tickets, influencer promotion, QR entry." },
      { id: "wallet", label: "Business Wallet", detail: "Prepaid, non-refundable wallet for campaigns, bundles and add-ons." },
      { id: "chat", label: "In-app Messaging", detail: "Business ↔ influencer and business ↔ guest chats." },
    ],
  },
];

const ALL = GROUPS.flatMap((g) => g.features);

export default function FeaturesPage() {
  const { act } = useAdmin();
  const [tab, setTab] = useState<GroupKey>("business");
  const [state, setState] = useState<Record<string, boolean>>(() => Object.fromEntries(ALL.map((f) => [f.id, true])));

  const group = GROUPS.find((g) => g.key === tab)!;
  const on = ALL.filter((f) => state[f.id]).length;
  const paid = ALL.filter((f) => f.paid && state[f.id]).length;

  const toggle = (f: Feature, next: boolean) => {
    setState((s) => ({ ...s, [f.id]: next }));
    act("features", next ? "Enabled feature" : "Disabled feature", `${f.label} · ${group.title}`, next ? "success" : "error");
  };
  const setAll = (next: boolean) => {
    setState((s) => ({ ...s, ...Object.fromEntries(group.features.map((f) => [f.id, next])) }));
    act("features", next ? "Enabled every feature" : "Disabled every feature", group.title, next ? "success" : "error");
  };

  return (
    <Page title="Feature Control">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatTile label="Features on" value={`${on} / ${ALL.length}`} tone={on === ALL.length ? "white" : "gold"} />
        <StatTile label="Paid features on" value={paid} />
      </div>

      <Tabs<GroupKey> items={GROUPS.map((g) => ({ key: g.key, label: g.title, count: g.features.filter((f) => state[f.id]).length }))} value={tab} onChange={setTab} />

      <Section
        label={`${group.title} · ${group.features.length} features`}
        aside={
          <>
            <Button size="sm" variant="ghost" onClick={() => setAll(false)}>
              All off
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setAll(true)}>
              All on
            </Button>
          </>
        }
      >
        <Card flush className="px-5 sm:px-6">
          <Rows>
            {group.features.map((f) => (
              <SwitchRow key={f.id} title={f.n ? `${f.label}` : f.label} tag={f.paid ? "Paid" : undefined} checked={!!state[f.id]} onChange={(v) => toggle(f, v)} />
            ))}
          </Rows>
        </Card>
      </Section>
    </Page>
  );
}
