import React, { useState } from "react";
import { View } from "react-native";
import type { PlaceDeal, PlaceOffer, PlaceVoucher } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Badge, Button, Icon, IconCircle, money, OptionCard, Text } from "@sparkr/ui/components/kit";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { Photo, ScrimPhoto } from "./Photo";
import { DEAL_KIND } from "../lib/places";
import { daysUntil, longDate } from "../lib/format";
import { useCustomer } from "../context/CustomerContext";

// Happy hours and deals as customers meet them (Feature 7): free, nothing to buy, shown at the
// counter. `DealCard` is the list card (photo, headline, schedule), `DealPoster` the carousel
// card, and `DealSheet` the detail a tap opens. Member promotions (`OfferCard`) and vouchers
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
      {deal.membersOnly ? <Icon name="lock-closed" size={15} color={colors.textMuted} style={{ marginLeft: 6 }} /> : null}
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

/** The deal's details, with save and a way to the business. Members-only deals say so.
 *  `termsOnly` (a poster's tap, where the photo, headline and description are already on the
 *  poster) shows just the title and the terms & conditions. */
export function DealSheet({ deal, onClose, onOpenPlace, termsOnly }: { deal: PlaceDeal | null; onClose: () => void; onOpenPlace?: (placeId: string) => void; termsOnly?: boolean }) {
  const { placeOf, savedDeals, toggleSaveDeal, membershipOf } = useCustomer();
  const toast = useToast();
  if (!deal) return null;
  const place = placeOf(deal.placeId);
  const k = DEAL_KIND[deal.kind];
  const saved = savedDeals.includes(deal.id);
  const locked = deal.membersOnly && !membershipOf(deal.placeId);
  // When it runs, minimum spend and limit are all conditions, so they're listed once, under
  // Terms & conditions, rather than in rows above it as well.
  const terms = dealTerms(deal, place.name);
  if (termsOnly) {
    return (
      // Just the heading, the deal and business under it, and the terms.
      <BottomSheet visible onClose={onClose} title="Terms & conditions" subtitle={`${deal.title} · ${place.name}`}>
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
  // Save sits up under the deal's photo, beside its badge, for every deal; the footer only
  // holds the way to the business when there is one.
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
      onClose={onClose}
      title={deal.title}
      subtitle={place.name}
      footer={
        onOpenPlace ? (
          <Button
            onPress={() => {
              onClose();
              onOpenPlace(deal.placeId);
            }}
          >
            <Text>{locked ? "Become a member" : `View ${place.name.split(" ")[0]}`}</Text>
          </Button>
        ) : undefined
      }
    >
      <View style={{ height: 170, borderRadius: 20, overflow: "hidden" }}>
        <Photo uri={deal.image} fill icon={k.icon} />
      </View>
      {/* One plain badge under the photo: "Members only" when it is (the kind is already in
          the headline, e.g. SECRET MENU), otherwise the kind. No glyphs, no "On now". */}
      <View className="flex-row items-center gap-2 mt-4">
        {deal.membersOnly ? <Badge label="Members only" tone="neutral" /> : <Badge label={k.label} tone={k.tone} />}
        <View className="ml-auto">{saveButton}</View>
      </View>
      <Text className="text-2xl font-extrabold text-primaryDeep mt-3">{deal.highlight}</Text>
      <Text className="text-base mt-1">{locked ? "Join to see this one." : deal.offer}</Text>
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
    </BottomSheet>
  );
}

/**
 * A member promotion's details (Feature 13), the same pop-up as a deal: photo, a "Member
 * promotion" badge, what you get and when, its terms. Anyone can read it; members use it by
 * showing their card (`onShowCard`), anyone else joins first (`onJoin`, free).
 */
export function OfferSheet({ offer, onClose, onJoin, onShowCard }: { offer: PlaceOffer | null; onClose: () => void; onJoin: (placeId: string) => void; onShowCard: (placeId: string) => void }) {
  const { placeOf, membershipOf, savedOffers, toggleSaveOffer } = useCustomer();
  const toast = useToast();
  if (!offer) return null;
  const place = placeOf(offer.placeId);
  const member = !!membershipOf(offer.placeId);
  const saved = savedOffers.includes(offer.id);
  const terms = [
    `For ${place.name} members only.${member ? "" : " Joining is free."}`,
    `Available ${offer.schedule.charAt(0).toLowerCase()}${offer.schedule.slice(1)}`,
    "Show your member card at the counter to use it",
  ];
  return (
    <BottomSheet
      visible
      onClose={onClose}
      title={offer.title}
      subtitle={place.name}
      footer={
        <Button
          onPress={() => {
            onClose();
            (member ? onShowCard : onJoin)(offer.placeId);
          }}
        >
          <Text>{member ? "Show my card" : "Become a member"}</Text>
        </Button>
      }
    >
      <View style={{ height: 170, borderRadius: 20, overflow: "hidden" }}>
        <Photo uri={offer.image} fill icon="gift-outline" />
      </View>
      <View className="flex-row items-center gap-2 mt-4">
        <Badge label="Member promotion" tone="warning" />
        {/* Save sits by the photo, as on a deal. */}
        <View className="ml-auto">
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
      </View>
      <Text className="text-2xl font-extrabold text-primaryDeep mt-3">{offer.detail}</Text>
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

/**
 * The deal's terms & conditions: members only, when it runs, the last valid day, minimum
 * spend and limit from its fields, then whatever the business wrote itself.
 */
function dealTerms(deal: PlaceDeal, placeName: string) {
  // "Every day" → "Available every day"; "Today • 8 PM – 10 PM" → "Available today, 8 PM – 10 PM".
  const when = deal.schedule
    .split("•")
    .map((s) => s.trim())
    .filter((s) => s && !/^members only$/i.test(s))
    .join(", ");
  return [
    ...(deal.membersOnly ? [`For ${placeName} members only. Joining is free.`] : []),
    ...(when ? [`Available ${when.charAt(0).toLowerCase()}${when.slice(1)}`] : []),
    ...(deal.validUntil ? [daysUntil(deal.validUntil) === 0 ? `Valid today only (${longDate(deal.validUntil)})` : `Valid until ${longDate(deal.validUntil)}`] : []),
    ...(deal.minSpend ? [`Minimum spend $${deal.minSpend}`] : []),
    ...(deal.limit ? [`${deal.limit}`] : []),
    ...(deal.terms ?? []),
  ];
}

/** A member promotion (Feature 13): anyone sees it, members use it. Locked until you join. */
export function OfferCard({ offer, onPress, showPlace = true, last }: { offer: PlaceOffer; onPress: () => void; showPlace?: boolean; last?: boolean }) {
  const { placeOf, membershipOf } = useCustomer();
  const member = !!membershipOf(offer.placeId);
  return (
    <OptionCard className={cn(!last && "mb-3")} pad="p-3" onPress={onPress} accessibilityLabel={offer.title}>
      <IconCircle icon={member ? "gift-outline" : "lock-closed-outline"} tone={member ? "accent" : "neutral"} size={48} />
      <View className="flex-1 ml-3">
        <Text className="font-bold text-[15px]" numberOfLines={1}>
          {offer.title}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {offer.detail}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {showPlace ? `${placeOf(offer.placeId).name} · ` : ""}
          {offer.schedule}
        </Text>
      </View>
      {!member ? <Text className="text-[10px] font-semibold text-textMuted ml-2">Members</Text> : null}
    </OptionCard>
  );
}

/**
 * The voucher coupon itself: the business, the value and one small line on the left, a photo on
 * the right, a V notch cut into the left edge. Every third one is dark, so a list doesn't read
 * as one block. Shared by `VoucherCard` (on sale: Hot Deals, a business's page) and
 * `OwnedVoucherCard` (bought or claimed: Activity), so a voucher looks the same in both.
 */
const STUB_W = 100;
const NOTCH = 18;

/**
 * A voucher as a paper coupon, no picture: the body carries the business and the title, a
 * perforation (two page-coloured notches and a dashed rule) tears it from the stub, and the
 * stub carries what it is worth, in the brand blue. Every third card is the tinted one: pale blue
 * paper with a solid blue stub.
 */
export function VoucherCoupon({
  placeId,
  title,
  value,
  price,
  footer,
  footerIcon,
  onPress,
  accessibilityLabel,
  showPlace = true,
  index = 0,
  last,
  spent,
  pageColor = colors.paper,
  children,
}: {
  placeId: string;
  title: string;
  value: number;
  /** What it costs (or cost); nothing for a free voucher. */
  price?: number;
  /** The small line along the bottom ("Terms of use", "Valid until …"). */
  footer: string;
  footerIcon: React.ComponentProps<typeof Icon>["name"];
  onPress: () => void;
  accessibilityLabel: string;
  showPlace?: boolean;
  /** Position in the list; every third card is the tinted one. */
  index?: number;
  last?: boolean;
  /** Used or expired: the coupon fades back. */
  spent?: boolean;
  /** The page behind the card, which the notches are cut out of. */
  pageColor?: string;
  /** Drawn over the coupon (a stamp). */
  children?: React.ReactNode;
}) {
  const { placeOf } = useCustomer();
  const place = placeOf(placeId);
  const tinted = index % 3 === 1;
  const bg = tinted ? colors.primaryTint : colors.surface;
  const stubBg = tinted ? colors.primaryDeep : colors.primaryTint;
  const dash = tinted ? "rgba(22,48,74,0.22)" : colors.muted;
  return (
    <View className={cn(!last && "mb-3")} style={[shadows.card, { borderRadius: 20 }]}>
      <Button
        variant="ghost"
        className={cn("h-auto p-0 rounded-[20px] overflow-hidden items-stretch justify-start", tinted ? "active:opacity-90" : "active:bg-muted")}
        // The white card keeps a hairline edge so it (and its notches) read on the pale page.
        // Grows with its text (a long name wraps rather than being cut off), never below 124.
        style={{ minHeight: 124, backgroundColor: bg, borderWidth: tinted ? 0 : 1, borderColor: colors.muted }}
        onPress={onPress}
        accessibilityLabel={accessibilityLabel}
      >
        <View className="flex-row flex-1 w-full" style={{ opacity: spent ? 0.45 : 1 }}>
          {/* The body */}
          <View className="flex-1 justify-between gap-2.5 pl-5 pr-3 py-4">
            <Text className="text-[10px] font-extrabold tracking-[1.2px] leading-[14px] text-textMuted">
              {(showPlace ? place.name : "Voucher").toUpperCase()}
            </Text>
            <Text className="text-[17px] font-extrabold leading-[22px] text-text" numberOfLines={2}>
              {title}
            </Text>
            <View className="flex-row items-center gap-1.5">
              <Icon name={footerIcon} size={15} color={colors.textMuted} />
              <Text className="flex-1 text-[10px] font-bold tracking-[1px] text-textMuted">{footer.toUpperCase()}</Text>
            </View>
          </View>

          {/* The perforation: a dashed rule between two notches cut out of the top and bottom edges.
              Dashes are drawn as views, since a dashed border on one side only doesn't render on Android. */}
          <View style={{ width: NOTCH, alignItems: "center" }}>
            <View style={{ flex: 1, width: 1.5, marginVertical: NOTCH / 2 + 6, justifyContent: "space-evenly" }}>
              {Array.from({ length: 7 }, (_, i) => (
                <View key={i} style={{ width: 1.5, height: 6, borderRadius: 1, backgroundColor: dash }} />
              ))}
            </View>
            <View pointerEvents="none" style={{ position: "absolute", top: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: pageColor }} />
            <View pointerEvents="none" style={{ position: "absolute", bottom: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: pageColor }} />
          </View>

          {/* The stub: what the coupon is worth, and what it costs. */}
          <View className="items-center justify-center px-2" style={{ width: STUB_W, backgroundColor: stubBg }}>
            <Text className={cn("text-[26px] font-extrabold leading-[30px]", tinted ? "text-white" : "text-primaryDeep")} numberOfLines={1} adjustsFontSizeToFit>
              {price ? money(value) : "FREE"}
            </Text>
            <Text className={cn("text-[10px] font-bold tracking-[1px] mt-0.5", tinted ? "text-white/80" : "text-primaryDeep/80")}>
              {price ? `FOR ${money(price)}` : `WORTH ${money(value)}`}
            </Text>
          </View>
        </View>
      </Button>
      {children}
    </View>
  );
}

/**
 * A voucher on sale (Feature 6), as a `VoucherCoupon`: a tap opens `VoucherInfoSheet` (the
 * terms, like a happy hour's), and its Buy / Claim hands over to `onPress`, which opens
 * `VoucherSheet` to pay. Anyone can buy one, member or not.
 */
export function VoucherCard({
  voucher,
  onPress,
  showPlace = true,
  index,
  last,
}: {
  voucher: PlaceVoucher;
  /** Buy / Claim, from the info sheet. */
  onPress: () => void;
  showPlace?: boolean;
  index?: number;
  last?: boolean;
}) {
  const { placeOf } = useCustomer();
  const [info, setInfo] = useState(false);
  return (
    <>
      <VoucherCoupon
        placeId={voucher.placeId}
        title={voucher.title}
        value={voucher.value}
        price={voucher.kind === "paid" ? voucher.price : undefined}
        footer="Terms of use"
        footerIcon="information-circle"
        onPress={() => setInfo(true)}
        accessibilityLabel={`${voucher.title}${showPlace ? ` at ${placeOf(voucher.placeId).name}` : ""}. Terms of use`}
        showPlace={showPlace}
        index={index}
        last={last}
      />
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
  if (!voucher) return null;
  const saved = savedVouchers.includes(voucher.id);
  const place = placeOf(voucher.placeId);
  const paid = voucher.kind === "paid" && !!voucher.price;
  const action = paid ? `Buy for ${money(voucher.price ?? 0)}` : "Claim";
  const terms = [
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
      footer={
        <Button onPress={onBuy}>
          <Text>{action}</Text>
        </Button>
      }
    >
      <View style={{ height: 170, borderRadius: 20, overflow: "hidden" }}>
        <Photo uri={voucher.image ?? place.photos[0] ?? place.cover} fill icon="pricetag-outline" />
      </View>
      <View className="flex-row items-center gap-2 mt-4">
        <Badge label="Voucher" tone="primary" />
        {/* Save sits by the photo, as on a deal. */}
        <View className="ml-auto">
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
      </View>
      <Text className="text-2xl font-extrabold text-primaryDeep mt-3">{paid ? `${money(voucher.value)} VOUCHER` : "FREE"}</Text>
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
