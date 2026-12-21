import React, { useState } from "react";
import { View } from "react-native";
import type { PlaceDeal, PlaceOffer, PlaceVoucher } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, Icon, LinkButton, money, OptionCard, Text } from "@sparkr/ui/components/kit";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { Photo, ScrimPhoto } from "./Photo";
import { useRedeem } from "./Redeem";
import { SaleCoupon } from "./VoucherCoupon";
import { DEAL_KIND } from "../lib/places";
import { daysUntil, longDate } from "../lib/format";
import { useCustomer } from "../context/CustomerContext";

// Happy hours and deals as customers meet them (Feature 7): free, nothing to buy, shown at the
// counter. `DealCard` is the list card (photo, headline, schedule), `DealPoster` the carousel
// card, and `DealSheet` the detail a tap opens. Promotions (`OfferSheet`) and vouchers
// (`VoucherCard`) live here too, so Hot Deals and a business's page show them the same way.

export function DealCard({ deal, onPress, showPlace = true, last }: { deal: PlaceDeal; onPress: () => void; showPlace?: boolean; last?: boolean }) {
  const { placeOf } = useCustomer();
  const k = DEAL_KIND[deal.kind];
  return (
    <OptionCard className={cn(!last && "mb-3")} pad="p-3" onPress={onPress} accessibilityLabel={`${deal.title}, ${deal.highlight}`}>
      <View style={{ width: 76, height: 76, borderRadius: 16, overflow: "hidden" }}>
        <Photo uri={deal.image} fill icon={k.icon} />
      </View>
      <View className="flex-1 ml-3">
        {/* No LIVE tag: what's on now is already sorted first. */}
        <Text className="text-xs font-extrabold text-primaryDeep" numberOfLines={1}>
          {deal.highlight}
        </Text>
        <Text className="font-bold text-[15px] mt-0.5" numberOfLines={1}>
          {deal.title}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {showPlace ? `${placeOf(deal.placeId).name} · ` : ""}
          {deal.schedule}
        </Text>
      </View>
    </OptionCard>
  );
}

/** Carousel card: photo with the business's small logo over the scrim and Save in the top-right
 * corner, nothing else on it; the deal's title and its headline (in brand colour) sit below the
 * card. No LIVE badge: the rows it sits in are already live. */
export function DealPoster({ deal, onPress, width = 250, height = 140 }: { deal: PlaceDeal; onPress: () => void; width?: number; height?: number }) {
  const { placeOf, savedDeals, toggleSaveDeal } = useCustomer();
  const toast = useToast();
  const place = placeOf(deal.placeId);
  const saved = savedDeals.includes(deal.id);
  return (
    <View style={{ width }}>
      <View style={[shadows.card, { width, height, borderRadius: 20 }]}>
        <Button variant="ghost" className="h-auto p-0 items-stretch bg-transparent active:bg-transparent active:opacity-90" style={{ width, height, borderRadius: 20, overflow: "hidden" }} onPress={onPress} accessibilityLabel={`${deal.title}, ${deal.highlight}, ${place.name}`}>
          <ScrimPhoto uri={deal.image} style={{ width, height }} from={0.25}>
            <View style={{ position: "absolute", left: 12, bottom: 12, width: 44, height: 44, borderRadius: 22, overflow: "hidden", borderWidth: 2, borderColor: "rgba(255,255,255,0.95)" }}>
              <Photo uri={place.logo} fill icon={DEAL_KIND[deal.kind].icon} />
            </View>
          </ScrimPhoto>
        </Button>
        {/* Save, on the photo's top-right corner: a filled bookmark once it's saved. */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-surface active:bg-muted"
          style={shadows.card}
          onPress={() => {
            const on = toggleSaveDeal(deal.id);
            toast.success(on ? "Saved" : "Removed from saved");
          }}
          accessibilityLabel={saved ? "Remove from saved" : "Save deal"}
        >
          <Icon name={saved ? "bookmark" : "bookmark-outline"} size={18} color={colors.primaryDeep} />
        </Button>
      </View>
      <Text className="text-[13px] font-semibold text-text mt-2" numberOfLines={1}>
        {deal.title}
      </Text>
      <Text className="text-xs font-extrabold text-primaryDeep mt-0.5" numberOfLines={1}>
        {deal.highlight}
      </Text>
      {/* What you get, in plain ink under the headline. */}
      <Text className="text-xs font-normal text-text mt-0.5" style={{ lineHeight: 16 }} numberOfLines={2}>
        {deal.offer}
      </Text>
    </View>
  );
}

/** The deal's details, with save, Redeem (members only, see `Redeem.tsx`) and a way to the business.
 *  `termsOnly` (a poster's tap, where the photo, headline and description are already on the
 *  poster) shows just the title and the terms & conditions. */
export function DealSheet({ deal, onClose, onOpenPlace, termsOnly }: { deal: PlaceDeal | null; onClose: (leaving?: boolean) => void; onOpenPlace?: (placeId: string) => void; termsOnly?: boolean }) {
  const { placeOf, savedDeals, toggleSaveDeal } = useCustomer();
  const toast = useToast();
  const { actions, joinSheet } = useRedeem(onClose);
  if (!deal) return joinSheet;
  const place = placeOf(deal.placeId);
  const k = DEAL_KIND[deal.kind];
  const saved = savedDeals.includes(deal.id);
  // When it runs, minimum spend and limit are all conditions, so they're listed once, under
  // Terms & conditions, rather than in rows above it as well.
  const terms = dealTerms(deal, place.name);
  if (termsOnly) {
    return (
      // Just the heading, the deal and business under it, and the terms.
      <BottomSheet visible onClose={() => onClose()} title="Terms & conditions" subtitle={`${deal.title} · ${place.name}`} footer={actions(deal.placeId, { redeem: { kind: "deal", id: deal.id } })}>
        {terms.length ? (
          terms.map((t) => (
            <View key={t} className="flex-row items-start gap-2 py-1">
              <Text className="text-sm text-textMuted">•</Text>
              <Text className="text-sm flex-1 leading-5">{t}</Text>
            </View>
          ))
        ) : (
          <Text className="text-sm text-textMuted">No conditions. Just show up.</Text>
        )}
      </BottomSheet>
    );
  }
  // Save sits up under the deal's photo, beside its headline, for every deal; the footer
  // is always Redeem.
  const saveButton = (
    <Button
      variant="outline"
      size="sm"
      onPress={() => {
        const on = toggleSaveDeal(deal.id);
        toast.success(on ? "Saved" : "Removed from saved");
      }}
    >
      <Icon name={saved ? "bookmark" : "bookmark-outline"} size={16} color={colors.primaryDeep} />
      <Text>{saved ? "Saved" : "Save"}</Text>
    </Button>
  );
  return (
    <BottomSheet
      visible
      onClose={() => onClose()}
      title={deal.title}
      subtitle={place.name}
      footer={actions(deal.placeId, { redeem: { kind: "deal", id: deal.id } })}
    >
      <View style={{ height: 170, borderRadius: 20, overflow: "hidden" }}>
        <Photo uri={deal.image} fill icon={k.icon} />
      </View>
      <View className="flex-row items-start gap-3 mt-4">
        <Text className="flex-1 text-2xl font-extrabold text-text">{deal.highlight}</Text>
        {saveButton}
      </View>
      <Text className="text-base mt-1">{deal.offer}</Text>
      {terms.length ? (
        <View className="mt-5">
          <Text className="text-xs font-semibold text-textMuted mb-2">TERMS & CONDITIONS</Text>
          {terms.map((t) => (
            <View key={t} className="flex-row items-start gap-2 py-1">
              <Text className="text-sm text-textMuted">•</Text>
              <Text className="text-sm flex-1 leading-5">{t}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {onOpenPlace ? (
        <View className="items-start mt-3">
          <LinkButton
            label={`View ${place.name}`}
            onPress={() => {
              onClose(true);
              onOpenPlace(deal.placeId);
            }}
          />
        </View>
      ) : null}
    </BottomSheet>
  );
}

/** A promotion's details (Feature 13), the same pop-up as a deal: photo, what you get and when, its terms, Redeem. */
export function OfferSheet({ offer, onClose }: { offer: PlaceOffer | null; onClose: (leaving?: boolean) => void }) {
  const { placeOf, savedOffers, toggleSaveOffer } = useCustomer();
  const toast = useToast();
  const { actions, joinSheet } = useRedeem(onClose);
  if (!offer) return joinSheet;
  const place = placeOf(offer.placeId);
  const saved = savedOffers.includes(offer.id);
  const terms = [
    redeemTerm(place.name),
    `Available ${midSentence(offer.schedule)}`,
    "Show its QR at the counter to use it",
  ];
  return (
    <BottomSheet
      visible
      onClose={() => onClose()}
      title={offer.title}
      subtitle={place.name}
      footer={actions(offer.placeId, { redeem: { kind: "promotion", id: offer.id } })}
    >
      <View style={{ height: 170, borderRadius: 20, overflow: "hidden" }}>
        <Photo uri={offer.image} fill icon="gift-outline" />
      </View>
      <View className="flex-row items-start gap-3 mt-4">
        <Text className="flex-1 text-2xl font-extrabold text-text">{offer.detail}</Text>
        <Button
          variant="outline"
          size="sm"
          onPress={() => {
            const on = toggleSaveOffer(offer.id);
            toast.success(on ? "Saved" : "Removed from saved");
          }}
        >
          <Icon name={saved ? "bookmark" : "bookmark-outline"} size={16} color={colors.primaryDeep} />
          <Text>{saved ? "Saved" : "Save"}</Text>
        </Button>
      </View>
      <View className="mt-5">
        <Text className="text-xs font-semibold text-textMuted mb-2">TERMS & CONDITIONS</Text>
        {terms.map((t) => (
          <View key={t} className="flex-row items-start gap-2 py-1">
            <Text className="text-sm text-textMuted">•</Text>
            <Text className="text-sm flex-1 leading-5">{t}</Text>
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}

/** "Every day" → "every day" mid-sentence; day and month names keep their capital. */
const midSentence = (s: string) => (/^(mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

/** The rule every offer carries, as its first term. */
const redeemTerm = (placeName: string) => `Redeemed by members of ${placeName}. Joining is free.`;

/**
 * The deal's terms & conditions: who can redeem it, when it runs, the last valid day, minimum
 * spend and limit from its fields, then whatever the business wrote itself.
 */
function dealTerms(deal: PlaceDeal, placeName: string) {
  // "Every day" → "Available every day"; "Today • 8 PM – 10 PM" → "Available today, 8 PM – 10 PM".
  const when = deal.schedule
    .split("•")
    .map((s) => s.trim())
    .filter(Boolean)
    .join(", ");
  return [
    redeemTerm(placeName),
    ...(when ? [`Available ${midSentence(when)}`] : []),
    ...(deal.validUntil ? [daysUntil(deal.validUntil) === 0 ? `Valid today only (${longDate(deal.validUntil)})` : `Valid until ${longDate(deal.validUntil)}`] : []),
    ...(deal.minSpend ? [`Minimum spend $${deal.minSpend}`] : []),
    ...(deal.limit ? [`${deal.limit}`] : []),
    ...(deal.terms ?? []),
  ];
}

/**
 * A voucher on sale (Feature 6), as a coupon: a tap opens `VoucherInfoSheet` (the terms, like
 * a happy hour's), and its Buy / Claim hands over to `onPress`, which opens `VoucherSheet` to pay. Anyone can buy one; redeeming it
 * takes a membership.
 */
export function VoucherCard({ voucher, onPress, ...rest }: { voucher: PlaceVoucher; /** Buy / Claim, from the info sheet. */ onPress: () => void; showPlace?: boolean; index?: number; last?: boolean }) {
  const [info, setInfo] = useState(false);
  return (
    <>
      <SaleCoupon voucher={voucher} onView={() => setInfo(true)} {...rest} />
      <VoucherInfoSheet
        voucher={info ? voucher : null}
        onClose={() => setInfo(false)}
        onBuy={() => {
          setInfo(false);
          // iOS can't present the pay sheet while this one is still closing.
          setTimeout(onPress, 350);
        }}
      />
    </>
  );
}

/** A voucher's details, revealed on tap like a happy hour's: photo, value, terms of use. */
export function VoucherInfoSheet({ voucher, onClose, onBuy }: { voucher: PlaceVoucher | null; onClose: () => void; onBuy: () => void }) {
  const { placeOf, savedVouchers, toggleSaveVoucher } = useCustomer();
  const toast = useToast();
  const { actions, joinSheet } = useRedeem(onClose);
  if (!voucher) return joinSheet;
  const saved = savedVouchers.includes(voucher.id);
  const place = placeOf(voucher.placeId);
  const paid = voucher.kind === "paid" && !!voucher.price;
  const action = paid ? `Buy for ${money(voucher.price ?? 0)}` : "Claim";
  const terms = [
    redeemTerm(place.name),
    paid ? `Worth ${money(voucher.value)} at ${place.name}, for ${money(voucher.price ?? 0)}` : null,
    voucher.validUntil ? `Valid until ${longDate(voucher.validUntil)}` : voucher.validity,
    voucher.conditions ?? null,
  ].filter((t): t is string => !!t);
  return (
    <BottomSheet
      visible
      onClose={onClose}
      title={voucher.title}
      subtitle={place.name}
      footer={actions(voucher.placeId, { buy: { label: action, onPress: onBuy } })}
    >
      <View style={{ height: 170, borderRadius: 20, overflow: "hidden" }}>
        <Photo uri={voucher.image ?? place.photos[0] ?? place.cover} fill icon="pricetag-outline" />
      </View>
      <View className="flex-row items-start gap-3 mt-4">
        <Text className="flex-1 text-2xl font-extrabold text-text">{paid ? `${money(voucher.value)} VOUCHER` : "FREE"}</Text>
        <Button
          variant="outline"
          size="sm"
          onPress={() => {
            const on = toggleSaveVoucher(voucher.id);
            toast.success(on ? "Saved" : "Removed from saved");
          }}
        >
          <Icon name={saved ? "bookmark" : "bookmark-outline"} size={16} color={colors.primaryDeep} />
          <Text>{saved ? "Saved" : "Save"}</Text>
        </Button>
      </View>
      {paid ? <Text className="text-base mt-1">For {money(voucher.price ?? 0)}</Text> : null}
      <View className="mt-5">
        <Text className="text-xs font-semibold text-textMuted mb-2">TERMS OF USE</Text>
        {terms.map((t) => (
          <View key={t} className="flex-row items-start gap-2 py-1">
            <Text className="text-sm text-textMuted">•</Text>
            <Text className="text-sm flex-1 leading-5">{t}</Text>
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}
