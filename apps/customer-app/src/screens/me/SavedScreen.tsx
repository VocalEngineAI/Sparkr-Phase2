import React, { useState } from "react";
import type { PlaceDeal, PlaceOffer } from "@sparkr/shared";
import { EmptyState, Screen, Section } from "@sparkr/ui/components/kit";
import { DealCard, DealSheet, OfferSheet } from "../../components/DealCards";
import { PromoGrid } from "../../components/OfferCards";
import { SavedVoucherList, useSavedVouchers } from "../../components/SavedVouchers";
import { JoinSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation } from "../../navigation/types";

// Saved deals, vouchers and member promotions (Feature 17: save and like). Unsaving from the card takes
// it off here. Saved posts and reels live in the Reels tab's saved grid, not here.

export default function SavedScreen() {
  const nav = useAppNavigation();
  const { deals, offers, savedDeals, savedOffers, placeOf, membershipOf } = useCustomer();
  const [deal, setDeal] = useState<PlaceDeal | null>(null);
  const [offer, setOffer] = useState<PlaceOffer | null>(null);
  const [joining, setJoining] = useState<string | null>(null);
  const myDeals = deals.filter((d) => savedDeals.includes(d.id));
  const myOffers = offers.filter((o) => savedOffers.includes(o.id));
  const { vouchers, open: openVoucher, sheets: voucherSheets } = useSavedVouchers();
  const openPlace = (placeId: string) => nav.navigate("Place", { placeId });

  return (
    <>
      <Screen flat>
        {myDeals.length || myOffers.length || vouchers.length ? (
          <>
            {myDeals.length ? (
              <Section title="Saved deals">
                {myDeals.map((d, i) => (
                  <DealCard key={d.id} deal={d} onPress={() => setDeal(d)} last={i === myDeals.length - 1} />
                ))}
              </Section>
            ) : null}
            {vouchers.length ? (
              <Section title="Saved vouchers">
                <SavedVoucherList vouchers={vouchers} onOpen={openVoucher} />
              </Section>
            ) : null}
            {myOffers.length ? (
              <Section title="Saved promotions">
                <PromoGrid offers={myOffers} member={(id) => !!membershipOf(id)} onOpen={setOffer} showPlace={(id) => placeOf(id).name} />
              </Section>
            ) : null}
          </>
        ) : (
          <EmptyState icon="bookmark-outline" title="No saved deals" detail="Tap Save on a deal or voucher to keep it here." />
        )}
      </Screen>
      <DealSheet deal={deal} onClose={() => setDeal(null)} onOpenPlace={openPlace} />
      <OfferSheet offer={offer} onClose={() => setOffer(null)} onJoin={setJoining} onShowCard={(placeId) => nav.navigate("Membership", { placeId })} />
      {voucherSheets}
      {joining ? <JoinSheet placeId={joining} visible onClose={() => setJoining(null)} /> : null}
    </>
  );
}
