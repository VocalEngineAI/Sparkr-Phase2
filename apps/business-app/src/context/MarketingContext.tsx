import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { mockCampaigns, mockGiftCards, mockVouchers, type Campaign, type GiftCardProduct, type Voucher } from "@sparkr/shared";

// Mock in-memory store for the Marketing tab, seeded from @sparkr/shared. Holds what more
// than one screen needs: the campaign list (the campaign sheet adds or edits, the Campaigns
// screen shows the result, the hub counts them) and the vouchers and gift cards (Vouchers &
// Gift Cards manages them, a post can link to a live voucher). What one screen owns alone
// (posts, SMS sends…) stays as screen state. Mounted around the Marketing stack; resets on
// reload. Replaced by API calls once the backend exists.

type MarketingStore = {
  campaigns: Campaign[];
  addCampaign: (campaign: Omit<Campaign, "id">) => Campaign;
  updateCampaign: (id: string, patch: Partial<Campaign>) => void;
  removeCampaign: (id: string) => void;
  vouchers: Voucher[];
  setVouchers: React.Dispatch<React.SetStateAction<Voucher[]>>;
  giftCards: GiftCardProduct[];
  setGiftCards: React.Dispatch<React.SetStateAction<GiftCardProduct[]>>;
};

const MarketingContext = createContext<MarketingStore | null>(null);

let nextId = 1;
const newId = () => `cmp_new_${nextId++}`;

export function MarketingProvider({ children }: { children: React.ReactNode }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>(mockCampaigns);
  const [vouchers, setVouchers] = useState<Voucher[]>(mockVouchers);
  const [giftCards, setGiftCards] = useState<GiftCardProduct[]>(mockGiftCards);

  const addCampaign = useCallback((campaign: Omit<Campaign, "id">) => {
    const created = { ...campaign, id: newId() };
    setCampaigns((list) => [created, ...list]);
    return created;
  }, []);

  const updateCampaign = useCallback((id: string, patch: Partial<Campaign>) => {
    setCampaigns((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const removeCampaign = useCallback((id: string) => setCampaigns((list) => list.filter((c) => c.id !== id)), []);

  const value = useMemo(
    () => ({ campaigns, addCampaign, updateCampaign, removeCampaign, vouchers, setVouchers, giftCards, setGiftCards }),
    [campaigns, addCampaign, updateCampaign, removeCampaign, vouchers, giftCards]
  );
  return <MarketingContext.Provider value={value}>{children}</MarketingContext.Provider>;
}

export function useMarketing() {
  const ctx = useContext(MarketingContext);
  if (!ctx) throw new Error("useMarketing must be used inside MarketingProvider");
  return ctx;
}
