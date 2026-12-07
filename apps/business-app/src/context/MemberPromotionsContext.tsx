import React, { createContext, useContext, useMemo, useState } from "react";
import { mockMemberPromotions, type MemberPromotion } from "@sparkr/shared";

// The business's member offers (Feature 13). Shared because the screen sits in two tabs,
// Marketing and Customers, and both hubs count what's live: an offer made or switched off in
// one shows in the other. Sample data until the backend exists.

type Ctx = {
  promos: MemberPromotion[];
  setPromos: React.Dispatch<React.SetStateAction<MemberPromotion[]>>;
};

const MemberPromotionsContext = createContext<Ctx | null>(null);

export function MemberPromotionsProvider({ children }: { children: React.ReactNode }) {
  const [promos, setPromos] = useState<MemberPromotion[]>(mockMemberPromotions);
  const value = useMemo(() => ({ promos, setPromos }), [promos]);
  return <MemberPromotionsContext.Provider value={value}>{children}</MemberPromotionsContext.Provider>;
}

export function useMemberPromotions() {
  const ctx = useContext(MemberPromotionsContext);
  if (!ctx) throw new Error("useMemberPromotions must be used inside MemberPromotionsProvider");
  return ctx;
}
