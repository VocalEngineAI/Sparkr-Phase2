import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  mockCampaigns,
  mockGiftCards,
  mockInfluencerThreads,
  mockVouchers,
  type Campaign,
  type GiftCardProduct,
  type InfluencerThread,
  type Voucher,
} from "@sparkr/shared";

// Mock in-memory store for the Marketing tab, seeded from @sparkr/shared. Holds what more
// than one screen needs: the campaign list (the campaign sheet adds or edits, the Campaigns
// screen shows the result, the hub counts them), the vouchers and gift cards (Vouchers &
// Gift Cards manages them, a post can link to a live voucher) and the influencer chat
// threads (the Inbox list and its Chat screen both read and update them). What one screen
// owns alone (posts, SMS sends…) stays as screen state. Mounted around the Marketing stack;
// resets on reload. Replaced by API calls once the backend exists.

type MarketingStore = {
  campaigns: Campaign[];
  addCampaign: (campaign: Omit<Campaign, "id">) => Campaign;
  updateCampaign: (id: string, patch: Partial<Campaign>) => void;
  removeCampaign: (id: string) => void;
  vouchers: Voucher[];
  setVouchers: React.Dispatch<React.SetStateAction<Voucher[]>>;
  giftCards: GiftCardProduct[];
  setGiftCards: React.Dispatch<React.SetStateAction<GiftCardProduct[]>>;
  threads: InfluencerThread[];
  sendMessage: (threadId: string, text: string) => void;
  markRead: (threadId: string) => void;
};

const MarketingContext = createContext<MarketingStore | null>(null);

let nextId = 1;
const newId = () => `cmp_new_${nextId++}`;

const nowLabel = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

export function MarketingProvider({ children }: { children: React.ReactNode }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>(mockCampaigns);
  const [vouchers, setVouchers] = useState<Voucher[]>(mockVouchers);
  const [giftCards, setGiftCards] = useState<GiftCardProduct[]>(mockGiftCards);
  const [threads, setThreads] = useState<InfluencerThread[]>(mockInfluencerThreads);

  const addCampaign = useCallback((campaign: Omit<Campaign, "id">) => {
    const created = { ...campaign, id: newId() };
    setCampaigns((list) => [created, ...list]);
    return created;
  }, []);

  const updateCampaign = useCallback((id: string, patch: Partial<Campaign>) => {
    setCampaigns((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const removeCampaign = useCallback((id: string) => setCampaigns((list) => list.filter((c) => c.id !== id)), []);

  const say = useCallback(
    (threadId: string, from: "me" | "influencer", text: string) =>
      setThreads((list) =>
        list.map((t) =>
          t.id === threadId
            ? { ...t, unread: from === "influencer" ? t.unread + 1 : t.unread, messages: [...t.messages, { id: `m${Date.now()}${from}`, from, text, at: `Today · ${nowLabel()}` }] }
            : t
        )
      ),
    []
  );

  const sendMessage = useCallback(
    (threadId: string, text: string) => {
      say(threadId, "me", text);
      const t = threads.find((x) => x.id === threadId);
      // Simulated reply so the thread feels alive.
      if (t && !t.messages.some((m) => m.from === "me" && m.at.startsWith("Today")))
        setTimeout(() => say(threadId, "influencer", "Got it, thanks! 🙏"), 1600);
    },
    [threads, say]
  );

  const markRead = useCallback((threadId: string) => setThreads((list) => list.map((t) => (t.id === threadId ? { ...t, unread: 0 } : t))), []);

  const value = useMemo(
    () => ({ campaigns, addCampaign, updateCampaign, removeCampaign, vouchers, setVouchers, giftCards, setGiftCards, threads, sendMessage, markRead }),
    [campaigns, addCampaign, updateCampaign, removeCampaign, vouchers, giftCards, threads, sendMessage, markRead]
  );
  return <MarketingContext.Provider value={value}>{children}</MarketingContext.Provider>;
}

export function useMarketing() {
  const ctx = useContext(MarketingContext);
  if (!ctx) throw new Error("useMarketing must be used inside MarketingProvider");
  return ctx;
}
