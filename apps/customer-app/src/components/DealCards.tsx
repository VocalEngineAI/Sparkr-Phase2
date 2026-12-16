import React from "react";
import { View } from "react-native";
import type { PlaceDeal, PlaceOffer, PlaceVoucher } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Badge, Button, Icon, IconCircle, money, OptionCard, Text } from "@sparkr/ui/components/kit";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { Photo, ScrimPhoto } from "./Photo";
import { DEAL_KIND } from "../lib/places";
import { useCustomer } from "../context/CustomerContext";

// Happy hours and deals as customers meet them (Feature 7): free, nothing to buy, shown at the
// counter. `DealCard` is the list card (photo, headline, schedule), `DealPoster` the carousel
// card, and `DealSheet` the detail a tap opens. Member promotions (`OfferCard`) and vouchers
// (`VoucherCard`) live here too, so Hot Deals and a business's page show them the same way.

function LiveDot() {
  return (
    <View className="flex-row items-center gap-1 rounded-full bg-greenTint px-2 py-0.5">
      <View className="w-1.5 h-1.5 rounded-full bg-green" />
      <Text className="text-[10px] font-bold text-green">LIVE</Text>
    </View>
  );
}

export function DealCard({ deal, onPress, showPlace = true, last }: { deal: PlaceDeal; onPress: () => void; showPlace?: boolean; last?: boolean }) {
  const { placeOf } = useCustomer();
  const k = DEAL_KIND[deal.kind];
  return (
    <OptionCard className={cn(!last && "mb-3")} pad="p-3" onPress={onPress} accessibilityLabel={`${deal.title}, ${deal.highlight}`}>
      <View style={{ width: 76, height: 76, borderRadius: 16, overflow: "hidden" }}>
        <Photo uri={deal.image} fill icon={k.icon} />
      </View>
      <View className="flex-1 ml-3">
        <View className="flex-row items-center gap-1.5">
          <Text className="text-xs font-extrabold text-primaryDeep" numberOfLines={1}>
            {deal.highlight}
          </Text>
          {deal.liveNow ? <LiveDot /> : null}
        </View>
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

/** Carousel card: photo and the business's small logo over the scrim, nothing else on it; the
 * deal's title and its headline (in brand colour) sit below the card. No LIVE badge: the rows
 * it sits in are already live. */
export function DealPoster({ deal, onPress, width = 200, height = 168 }: { deal: PlaceDeal; onPress: () => void; width?: number; height?: number }) {
  const { placeOf } = useCustomer();
  const place = placeOf(deal.placeId);
  return (
    <View style={{ width }}>
      <View style={[shadows.card, { width, height, borderRadius: 20 }]}>
        <Button variant="ghost" className="h-auto p-0 items-stretch bg-transparent active:bg-transparent active:opacity-90" style={{ width, height, borderRadius: 20, overflow: "hidden" }} onPress={onPress} accessibilityLabel={`${deal.title}, ${deal.highlight}, ${place.name}`}>
          <ScrimPhoto uri={deal.image} style={{ width, height }} from={0.25}>
            <View style={{ position: "absolute", left: 12, bottom: 12, width: 32, height: 32, borderRadius: 10, overflow: "hidden", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.9)" }}>
              <Photo uri={place.logo} fill icon={DEAL_KIND[deal.kind].icon} />
            </View>
          </ScrimPhoto>
        </Button>
      </View>
      <Text className="text-[13px] font-semibold text-text mt-2" numberOfLines={1}>
        {deal.title}
      </Text>
      <Text className="text-xs font-extrabold text-primaryDeep mt-0.5" numberOfLines={1}>
        {deal.highlight}
      </Text>
    </View>
  );
}

/** The deal's details, with save and a way to the business. Members-only deals say so. */
export function DealSheet({ deal, onClose, onOpenPlace }: { deal: PlaceDeal | null; onClose: () => void; onOpenPlace?: (placeId: string) => void }) {
  const { placeOf, savedDeals, toggleSaveDeal, membershipOf } = useCustomer();
  const toast = useToast();
  if (!deal) return null;
  const place = placeOf(deal.placeId);
  const k = DEAL_KIND[deal.kind];
  const saved = savedDeals.includes(deal.id);
  const locked = deal.membersOnly && !membershipOf(deal.placeId);
  const rows: [string, string][] = [
    ["When", deal.schedule],
    ...(deal.minSpend ? ([["Minimum spend", `$${deal.minSpend}`]] as [string, string][]) : []),
    ...(deal.limit ? ([["Limit", deal.limit]] as [string, string][]) : []),
  ];
  return (
    <BottomSheet
      visible
      onClose={onClose}
      title={deal.title}
      subtitle={place.name}
      footer={
        <>
          <Button
            variant="outline"
            onPress={() => {
              const on = toggleSaveDeal(deal.id);
              toast.success(on ? "Saved" : "Removed from saved");
            }}
          >
            <Icon name={saved ? "bookmark" : "bookmark-outline"} size={16} color={colors.primaryDeep} />
            <Text>{saved ? "Saved" : "Save"}</Text>
          </Button>
          {onOpenPlace ? (
            <Button
              onPress={() => {
                onClose();
                onOpenPlace(deal.placeId);
              }}
            >
              <Text>{locked ? "Become a member" : `View ${place.name.split(" ")[0]}`}</Text>
            </Button>
          ) : null}
        </>
      }
    >
      <View style={{ height: 170, borderRadius: 20, overflow: "hidden" }}>
        <Photo uri={deal.image} fill icon={k.icon} />
      </View>
      <View className="flex-row items-center gap-2 mt-4">
        <Badge label={k.label} tone={k.tone} icon={k.icon} />
        {deal.liveNow ? <Badge label="On now" tone="success" /> : null}
        {deal.membersOnly ? <Badge label="Members only" tone="neutral" icon="lock-closed" /> : null}
      </View>
      <Text className="text-2xl font-extrabold text-primaryDeep mt-3">{deal.highlight}</Text>
      <Text className="text-base mt-1">{locked ? "Join to see this one." : deal.offer}</Text>
      <View className="mt-3">
        {rows.map(([label, value], i) => (
          <View key={label} className={cn("flex-row justify-between py-3", i < rows.length - 1 && "border-b border-border")}>
            <Text className="text-sm text-textMuted">{label}</Text>
            <Text className="text-sm font-semibold">{value}</Text>
          </View>
        ))}
      </View>
    </BottomSheet>
  );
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

/** A voucher on sale (Feature 6): what it's worth, what it costs, members only. */
export function VoucherCard({ voucher, onPress, showPlace = true, last }: { voucher: PlaceVoucher; onPress: () => void; showPlace?: boolean; last?: boolean }) {
  const { placeOf, membershipOf } = useCustomer();
  const member = !!membershipOf(voucher.placeId);
  return (
    <OptionCard className={cn(!last && "mb-3")} pad="p-3" onPress={onPress} accessibilityLabel={voucher.title}>
      <View className="w-14 h-14 rounded-2xl bg-primaryTint items-center justify-center">
        <Text className="text-[11px] font-bold text-primaryDeep">WORTH</Text>
        <Text className="text-sm font-extrabold text-primaryDeep">{money(voucher.value)}</Text>
      </View>
      <View className="flex-1 ml-3">
        <Text className="font-bold text-[15px]" numberOfLines={1}>
          {voucher.title}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {showPlace ? `${placeOf(voucher.placeId).name} · ` : ""}
          {voucher.validity}
        </Text>
      </View>
      <View className="ml-2 items-end">
        <Text className="font-extrabold text-primaryDeep">{voucher.price ? money(voucher.price) : "Free"}</Text>
        {!member ? <Text className="text-[10px] text-textMuted">Members</Text> : null}
      </View>
    </OptionCard>
  );
}
