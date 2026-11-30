import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { mockCampaigns, type Campaign } from "@sparkr/shared";

// Mock in-memory store for the Marketing tab, seeded from @sparkr/shared. Holds what more
// than one screen needs: the campaign list, so the campaign builder (its own stack screen)
// can add or edit a campaign and the Campaigns screen shows the result. Everything that one
// screen owns alone (vouchers, posts, SMS sends…) stays as screen state. Mounted around the
// Marketing stack; resets on reload. Replaced by API calls once the backend exists.

type MarketingStore = {
  campaigns: Campaign[];
  addCampaign: (campaign: Omit<Campaign, "id">) => Campaign;
  updateCampaign: (id: string, patch: Partial<Campaign>) => void;
};

const MarketingContext = createContext<MarketingStore | null>(null);

let nextId = 1;
const newId = () => `cmp_new_${nextId++}`;

export function MarketingProvider({ children }: { children: React.ReactNode }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>(mockCampaigns);

  const addCampaign = useCallback((campaign: Omit<Campaign, "id">) => {
    const created = { ...campaign, id: newId() };
    setCampaigns((list) => [created, ...list]);
    return created;
  }, []);

  const updateCampaign = useCallback((id: string, patch: Partial<Campaign>) => {
    setCampaigns((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const value = useMemo(() => ({ campaigns, addCampaign, updateCampaign }), [campaigns, addCampaign, updateCampaign]);
  return <MarketingContext.Provider value={value}>{children}</MarketingContext.Provider>;
}

export function useMarketing() {
  const ctx = useContext(MarketingContext);
  if (!ctx) throw new Error("useMarketing must be used inside MarketingProvider");
  return ctx;
}
