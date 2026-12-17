import React, { useState } from "react";
import { View } from "react-native";
import type { PlaceDeal, PlaceOffer, PlaceVoucher } from "@sparkr/shared";
import { EmptyState, Screen, Section, Segmented } from "@sparkr/ui/components/kit";
import { DealCard, DealSheet, OfferSheet } from "../../components/DealCards";
import { PromoGrid } from "../../components/OfferCards";
import { PostCard } from "../../components/PostCard";
import { JoinSheet, VoucherSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation } from "../../navigation/types";

// Saved deals, member promotions and posts (Feature 17: save and like). Unsaving from the card takes it off here.

export default function SavedScreen() {
  const nav = useAppNavigation();
  const { deals, offers, posts, savedDeals, savedOffers, savedPosts, vouchersOnSale, placeOf, membershipOf } = useCustomer();
  const [tab, setTab] = useState<"deals" | "posts">("deals");
  const [deal, setDeal] = useState<PlaceDeal | null>(null);
  const [voucher, setVoucher] = useState<PlaceVoucher | null>(null);
  const [offer, setOffer] = useState<PlaceOffer | null>(null);
  const [joining, setJoining] = useState<string | null>(null);
  const myDeals = deals.filter((d) => savedDeals.includes(d.id));
  const myOffers = offers.filter((o) => savedOffers.includes(o.id));
  const myPosts = posts.filter((p) => savedPosts.includes(p.id));
  const openPlace = (placeId: string) => nav.navigate("Place", { placeId });

  return (
    <>
      <Screen
        bandContent={
          <Segmented
            onBand
            options={[
              ["deals", "Deals"],
              ["posts", "Posts"],
            ]}
            value={tab}
            onChange={setTab}
          />
        }
      >
        {tab === "deals" ? (
          myDeals.length || myOffers.length ? (
            <>
              {myDeals.length ? (
                <Section title="Saved deals">
                  {myDeals.map((d, i) => (
                    <DealCard key={d.id} deal={d} onPress={() => setDeal(d)} last={i === myDeals.length - 1} />
                  ))}
                </Section>
              ) : null}
              {myOffers.length ? (
                <Section title="Saved promotions">
                  <PromoGrid offers={myOffers} member={(id) => !!membershipOf(id)} onOpen={setOffer} showPlace={(id) => placeOf(id).name} />
                </Section>
              ) : null}
            </>
          ) : (
            <EmptyState icon="bookmark-outline" title="No saved deals" detail="Tap the bookmark on a deal to keep it here." />
          )
        ) : myPosts.length ? (
          <View className="gap-4">
            {myPosts.map((p) => (
              <PostCard key={p.id} post={p} onOpenPlace={openPlace} onOpenVoucher={(id) => setVoucher(vouchersOnSale.find((v) => v.id === id) ?? null)} />
            ))}
          </View>
        ) : (
          <EmptyState icon="bookmark-outline" title="No saved posts" detail="Tap the bookmark on a post to keep it here." />
        )}
      </Screen>
      <DealSheet deal={deal} onClose={() => setDeal(null)} onOpenPlace={openPlace} />
      <OfferSheet offer={offer} onClose={() => setOffer(null)} onJoin={setJoining} onShowCard={(placeId) => nav.navigate("Membership", { placeId })} />
      {joining ? <JoinSheet placeId={joining} visible onClose={() => setJoining(null)} /> : null}
      <VoucherSheet voucher={voucher} onClose={() => setVoucher(null)} onBought={(id) => nav.navigate("Voucher", { voucherId: id })} />
    </>
  );
}
