import React, { createContext, useContext, useMemo, useState } from "react";
import {
  mockCreator,
  mockCreatorCampaigns,
  mockCreatorDisputes,
  mockCreatorPayouts,
  mockCreatorThreads,
  mockCreatorWallet,
  mockPromoEvents,
  splitPayout,
  type CreatorAccount,
  type CreatorCampaign,
  type CreatorDispute,
  type CreatorPayout,
  type CreatorProfile,
  type CreatorThread,
  type InfluencerPlatform,
  type PromoEvent,
} from "@sparkr/shared";

// The influencer side's state, shared by every influencer tab: applying in Discover moves a
// campaign into My Campaigns, a visit booked there shows on Home and the calendar, a hire
// opens a chat in the Inbox, an approval adds to the wallet. Screen state on sample data
// until the backend exists; a few business responses are simulated with timers.

type Ctx = {
  profile: CreatorProfile;
  updateProfile: (patch: Partial<CreatorProfile>) => void;
  updateAccount: (platform: InfluencerPlatform, patch: Partial<CreatorAccount>) => void;

  campaigns: CreatorCampaign[];
  campaign: (id: string) => CreatorCampaign | undefined;
  toggleSave: (id: string) => void;
  apply: (id: string, note: string, guests: number) => void;
  withdraw: (id: string) => void;
  acceptInvite: (id: string) => void;
  declineInvite: (id: string) => void;
  bookVisit: (id: string, iso: string, minutes: number, guests: number) => void;
  cancelVisit: (id: string) => void;
  /** Send (or update) proof of posting: live links plus screenshots for Stories. */
  submitProof: (id: string, proof: { links: { platform: InfluencerPlatform; url: string }[]; screenshots: { platform: InfluencerPlatform; uri: string }[] }) => void;
  confirmRevision: (id: string) => void;

  threads: CreatorThread[];
  sendMessage: (campaignId: string, text: string) => void;
  markRead: (campaignId: string) => void;

  balance: number;
  pending: number;
  payouts: CreatorPayout[];
  cashOut: (amount: number) => void;

  events: PromoEvent[];
  requestEvent: (id: string) => void;

  disputes: CreatorDispute[];
  raiseDispute: (campaignId: string, reason: string, detail: string) => void;
};

const InfluencerContext = createContext<Ctx | null>(null);

const nowLabel = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const today = () => new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** "YYYY-MM-DD" plus n days. */
export function addDaysIso(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d + n);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Unique code from the handle and business, e.g. SAMHARB. */
function codeFor(handle: string, business: string) {
  return `${handle.replace(/^@/, "").slice(0, 3)}${business.replace(/[^a-z]/gi, "").slice(0, 4)}`.toUpperCase();
}

export function InfluencerProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState(mockCreator);
  const [campaigns, setCampaigns] = useState(mockCreatorCampaigns);
  const [threads, setThreads] = useState(mockCreatorThreads);
  const [balance, setBalance] = useState(mockCreatorWallet.available);
  const [payouts, setPayouts] = useState(mockCreatorPayouts);
  // Earnings not paid out yet, from the payouts themselves so every screen shows the same figure.
  const pending = payouts.filter((p) => p.kind !== "withdrawal" && p.status !== "paid").reduce((n, p) => n + p.net, 0);
  const [events, setEvents] = useState(mockPromoEvents);
  const [disputes, setDisputes] = useState(mockCreatorDisputes);

  const value = useMemo<Ctx>(() => {
    const patch = (id: string, p: Partial<CreatorCampaign> | ((c: CreatorCampaign) => Partial<CreatorCampaign>)) =>
      setCampaigns((list) => list.map((c) => (c.id === id ? { ...c, ...(typeof p === "function" ? p(c) : p) } : c)));

    const say = (campaignId: string, from: "me" | "business", text: string) =>
      setThreads((list) =>
        list.map((t) =>
          t.campaignId === campaignId
            ? { ...t, unread: from === "business" ? t.unread + 1 : t.unread, messages: [...t.messages, { id: `m${Date.now()}${from}`, from, text, at: `Today · ${nowLabel()}` }] }
            : t
        )
      );

    const openThread = (c: CreatorCampaign, first: string) =>
      setThreads((list) =>
        list.some((t) => t.campaignId === c.id)
          ? list
          : [{ campaignId: c.id, business: c.business, contact: c.business, unread: 1, messages: [{ id: `m${Date.now()}`, from: "business", text: first, at: `Today · ${nowLabel()}` }] }, ...list]
      );

    return {
      profile,
      updateProfile: (p) => setProfile((x) => ({ ...x, ...p })),
      updateAccount: (platform, p) => setProfile((x) => ({ ...x, accounts: x.accounts.map((a) => (a.platform === platform ? { ...a, ...p } : a)) })),

      campaigns,
      campaign: (id) => campaigns.find((c) => c.id === id),
      toggleSave: (id) => patch(id, (c) => ({ saved: !c.saved })),
      apply: (id, _note, _guests) => patch(id, { stage: "applied", stageNote: `Applied ${today()}` }),
      withdraw: (id) => patch(id, { stage: undefined, stageNote: undefined }),
      acceptInvite: (id) => {
        const c = campaigns.find((x) => x.id === id);
        if (!c) return;
        const code = codeFor(profile.handle, c.business);
        patch(id, { stage: "hired", stageNote: "Book your visit", code });
        openThread(c, `Thanks for accepting, ${profile.name.split(" ")[0]}! Your code is ${code}. Book a visit whenever suits you.`);
      },
      declineInvite: (id) => patch(id, { stage: undefined, stageNote: undefined }),
      bookVisit: (id, iso, minutes, guests) =>
        patch(id, { stage: "scheduled", stageNote: "Visit booked", visit: { iso, minutes, guests }, postDueIso: addDaysIso(iso, 10) }),
      cancelVisit: (id) => patch(id, { stage: "hired", stageNote: "Book your visit", visit: undefined, postDueIso: undefined }),
      submitProof: (id, { links, screenshots }) => {
        // A first send moves the campaign to Posted; sending again (an edit, or after a
        // revision request) replaces the proof and puts it back in review.
        const update = !!campaigns.find((c) => c.id === id)?.liveLinks?.length;
        patch(id, (c) => ({
          stage: "posted",
          stageNote: update ? `Proof updated ${today()}` : `Posted ${today()}`,
          liveLinks: links.map((l) => ({ ...l, submitted: c.liveLinks?.find((x) => x.platform === l.platform && x.url === l.url)?.submitted ?? today() })),
          screenshots: screenshots.map((s) => ({ ...s, submitted: c.screenshots?.find((x) => x.uri === s.uri)?.submitted ?? today() })),
          review: { status: "in_review", autoApprovesIn: c.review?.autoApprovesIn ?? "7 days" },
        }));
        if (update) say(id, "me", "I've updated my proof of posting on Sparkr.");
      },
      confirmRevision: (id) => {
        patch(id, (c) => ({ review: { status: "in_review", autoApprovesIn: c.review?.autoApprovesIn ?? "7 days" } }));
        say(id, "me", "Caption updated with the hashtag and tag. Thanks!");
      },

      threads,
      sendMessage: (campaignId, text) => {
        say(campaignId, "me", text);
        const t = threads.find((x) => x.campaignId === campaignId);
        // Simulated reply so the thread feels alive.
        if (t && !t.messages.some((m) => m.from === "me" && m.at.startsWith("Today")))
          setTimeout(() => say(campaignId, "business", "Got it, thanks! 🙏"), 1600);
      },
      markRead: (campaignId) => setThreads((list) => list.map((t) => (t.campaignId === campaignId ? { ...t, unread: 0 } : t))),

      balance,
      pending,
      payouts,
      cashOut: (amount) => {
        setBalance((b) => Math.round((b - amount) * 100) / 100);
        setPayouts((list) => [
          { id: `cp_${Date.now()}`, title: `Withdrawal to ${mockCreatorWallet.payoutMethod.split("· ")[1] ?? "bank"}`, business: "Stripe", kind: "withdrawal", gross: amount, fee: 0, net: amount, status: "processing", date: today(), time: nowLabel() },
          ...list,
        ]);
      },

      events,
      requestEvent: (id) => {
        setEvents((list) => list.map((e) => (e.id === id ? { ...e, status: "requested" } : e)));
        // The business approves a moment later in the demo.
        setTimeout(() => {
          setEvents((list) =>
            list.map((e) =>
              e.id === id
                ? {
                    ...e,
                    status: "approved",
                    code: codeFor(profile.handle, e.title),
                    link: `sparkr.app/e/${e.id}?ref=${profile.handle.replace(/^@/, "")}`,
                    ticketsSold: 0,
                    clicks: 0,
                  }
                : e
            )
          );
        }, 2500);
      },

      disputes,
      raiseDispute: (campaignId, reason, detail) => {
        const c = campaigns.find((x) => x.id === campaignId);
        setDisputes((list) => [
          { id: `cd_${Date.now()}`, campaignId, campaignTitle: c?.title ?? "Campaign", business: c?.business ?? "", reason, detail, status: "open", opened: today() },
          ...list,
        ]);
      },
    };
  }, [profile, campaigns, threads, balance, pending, payouts, events, disputes]);

  return <InfluencerContext.Provider value={value}>{children}</InfluencerContext.Provider>;
}

export function useInfluencer() {
  const ctx = useContext(InfluencerContext);
  if (!ctx) throw new Error("useInfluencer must be used inside InfluencerProvider");
  return ctx;
}

/** What the influencer takes home from a paid campaign after Sparkr's fee. */
export function netPay(c: CreatorCampaign) {
  return c.type === "paid" && c.payment ? splitPayout(c.payment).influencer : 0;
}
