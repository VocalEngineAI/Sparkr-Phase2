import React, { useState } from "react";
import { View } from "react-native";
import type { PlaceDeal, PlaceOffer, PlaceVoucher } from "@sparkr/shared";
import { EmptyState, GUTTER, Screen, Section } from "@sparkr/ui/components/kit";
import { DealCard, DealSheet, OfferSheet, VoucherCard } from "../../components/DealCards";
import { PromoGrid } from "../../components/OfferCards";
import { ProfileTabs } from "../../components/ProfileTabs";
import { JoinSheet, VoucherSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { distanceMi } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// Hot Deals: every kind of offer a business can set up for customers in the business app, in
// one place: happy hours, deals (flash, limited time, secret menu; Feature 7), member
// promotions (Feature 13) and vouchers / coupons (Feature 6). The pinned underlined tab bar
// (the same one Events uses for its kinds) narrows it to one kind; within each kind, what's
// on now comes first, then nearest first. Gift cards have their own screen.

type Kind = "all" | "happy" | "deals" | "promos" | "vouchers";

const KINDS: { key: Kind; label: string }[] = [
  { key: "all", label: "All" },
  { key: "happy", label: "Happy hours" },
  { key: "deals", label: "Deals" },
  { key: "promos", label: "Promotions" },
  { key: "vouchers", label: "Vouchers & coupons" },
];

export default function DealsScreen() {
  const nav = useAppNavigation();
  const { deals, offers, vouchersOnSale, placeOf, membershipOf } = useCustomer();
  const [kind, setKind] = useState<Kind>("all");
  const [deal, setDeal] = useState<PlaceDeal | null>(null);
  const [offer, setOffer] = useState<PlaceOffer | null>(null);
  const [joining, setJoining] = useState<string | null>(null);
  const [voucher, setVoucher] = useState<PlaceVoucher | null>(null);

  const near = (placeId: string) => distanceMi(placeOf(placeId));
  const byNear = <T extends { placeId: string }>(list: T[]) => [...list].sort((a, b) => near(a.placeId) - near(b.placeId));
  const liveFirst = (list: PlaceDeal[]) => byNear(list).sort((a, b) => Number(b.liveNow) - Number(a.liveNow));

  // Scratch-to-reveal deals only ever appear as the pop-up on the business's profile.
  const listed = deals.filter((d) => !d.scratch);
  const happy = liveFirst(listed.filter((d) => d.kind === "happy_hour"));
  const other = liveFirst(listed.filter((d) => d.kind !== "happy_hour"));
  const promos = byNear(offers);
  const vouchers = byNear(vouchersOnSale);
  const show = (k: Kind) => kind === "all" || kind === k;
  const openPlace = (placeId: string) => nav.navigate("Place", { placeId });

  const shown = (show("happy") ? happy.length : 0) + (show("deals") ? other.length : 0) + (show("promos") ? promos.length : 0) + (show("vouchers") ? vouchers.length : 0);

  return (
    <>
      <Screen
        flat
        sticky
        bandContent={
          // Run edge to edge, out of the band's gutter, as on Events.
          <View style={{ marginHorizontal: -GUTTER }}>
            <ProfileTabs scroll tabs={KINDS} value={kind} onChange={setKind} />
          </View>
        }
      >
        {show("happy") && happy.length ? (
          <Section title="Happy hours">
            {happy.map((d, i) => (
              <DealCard key={d.id} deal={d} onPress={() => setDeal(d)} last={i === happy.length - 1} />
            ))}
          </Section>
        ) : null}

        {show("deals") && other.length ? (
          <Section title="Deals">
            {other.map((d, i) => (
              <DealCard key={d.id} deal={d} onPress={() => setDeal(d)} last={i === other.length - 1} />
            ))}
          </Section>
        ) : null}

        {show("promos") && promos.length ? (
          <Section title="Member promotions">
            {/* Square tiles, two to a row, each naming its business. */}
            <PromoGrid offers={promos} member={(id) => !!membershipOf(id)} onOpen={setOffer} showPlace={(id) => placeOf(id).name} />
          </Section>
        ) : null}

        {show("vouchers") && vouchers.length ? (
          <Section title="Vouchers & coupons">
            {vouchers.map((v, i) => (
              <VoucherCard key={v.id} voucher={v} index={i} onPress={() => setVoucher(v)} last={i === vouchers.length - 1} />
            ))}
          </Section>
        ) : null}

        {shown ? null : <EmptyState icon="pricetags-outline" title="Nothing here right now" />}
      </Screen>
      <DealSheet deal={deal} onClose={() => setDeal(null)} onOpenPlace={openPlace} />
      <OfferSheet offer={offer} onClose={() => setOffer(null)} onJoin={setJoining} onShowCard={(placeId) => nav.navigate("Membership", { placeId })} />
      {joining ? <JoinSheet placeId={joining} visible onClose={() => setJoining(null)} /> : null}
      <VoucherSheet voucher={voucher} onClose={() => setVoucher(null)} onBought={(id) => nav.navigate("Voucher", { voucherId: id })} />
    </>
  );
}
