import React, { useState } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { PlaceDeal } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, GUTTER, Icon, Text, toneColors } from "@sparkr/ui/components/kit";
import { Photo } from "./Photo";
import { DEAL_KIND } from "../lib/places";

// How a business profile shows what it's offering, after the client's references:
// `DealBanners` — happy hours and deals as a swipeable row of promo banners (tinted card, the
// kind and a live dot, the big headline, the deal's name, a "View deal" pill, and the deal's
// photo fading in from the right); `CouponCard` — member promotions, vouchers and gift cards as
// coupons (a coloured stub down the left with a scalloped edge and its kind written up it, the
// headline and two lines of detail, and whatever sits on the right: a price, a lock, a chevron).

const BANNER_H = 160;
const BANNER_GAP = 12;

/** One promo banner. Whole banner is the button; the pill is only its visual call to action. */
function DealBanner({ deal, width, onPress }: { deal: PlaceDeal; width: number; onPress: () => void }) {
  const kind = DEAL_KIND[deal.kind];
  const tone = toneColors(kind.tone);
  const photoW = Math.round(width * 0.46);
  return (
    <View style={[shadows.card, { width, height: BANNER_H, borderRadius: 22 }]}>
      <Button
        variant="ghost"
        className="h-auto p-0 items-stretch justify-start bg-transparent active:bg-transparent active:opacity-90"
        style={{ width, height: BANNER_H, borderRadius: 22, overflow: "hidden", backgroundColor: tone.bg }}
        onPress={onPress}
        accessibilityLabel={`${deal.highlight}, ${deal.title}. View deal`}
      >
        {/* The photo on the right, fading into the banner's tint. */}
        <View style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: photoW }}>
          <Photo uri={deal.image} fill icon={kind.icon} />
          <LinearGradient colors={[tone.bg, `${tone.bg}00`]} start={{ x: 0, y: 0.5 }} end={{ x: 0.55, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, bottom: 0, right: 0 }} />
        </View>

        <View className="flex-1 justify-between" style={{ padding: 16, paddingRight: photoW * 0.55 }}>
          <View>
            <View className="flex-row items-center gap-1.5">
              <Text className="text-[11px] font-bold tracking-[1.2px]" style={{ color: tone.fg }} numberOfLines={1}>
                {kind.label.toUpperCase()}
              </Text>
              {deal.liveNow ? (
                <View className="flex-row items-center gap-1 rounded-full bg-surface px-1.5 py-0.5">
                  <View className="w-1.5 h-1.5 rounded-full bg-green" />
                  <Text className="text-[9px] font-bold text-green">LIVE</Text>
                </View>
              ) : null}
            </View>
            <Text className="text-[26px] font-extrabold text-text mt-1" style={{ lineHeight: 29 }} numberOfLines={2}>
              {deal.highlight}
            </Text>
            <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
              {deal.title}
            </Text>
          </View>
          <View pointerEvents="none" className="self-start flex-row items-center gap-1 rounded-full bg-primaryDeep px-3.5 h-8">
            <Text className="text-[13px] font-semibold text-white">{deal.membersOnly ? "Members" : "View deal"}</Text>
            <Icon name={deal.membersOnly ? "lock-closed" : "arrow-forward"} size={14} color={colors.white} />
          </View>
        </View>
      </Button>
    </View>
  );
}

/** The deals as banners: one fills the width; more scroll sideways with the next peeking in. */
export function DealBanners({ deals, onOpen }: { deals: PlaceDeal[]; onOpen: (d: PlaceDeal) => void }) {
  const { width: screen } = useWindowDimensions();
  const one = deals.length === 1;
  const width = one ? screen - GUTTER * 2 : screen - GUTTER * 2 - 28;
  if (one) return <DealBanner deal={deals[0]} width={width} onPress={() => onOpen(deals[0])} />;
  return (
    <ScrollView
      horizontal
      overScrollMode="never"
      alwaysBounceHorizontal={false}
      showsHorizontalScrollIndicator={false}
      snapToInterval={width + BANNER_GAP}
      decelerationRate="fast"
      style={{ marginHorizontal: -GUTTER }}
      contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 6, gap: BANNER_GAP }}
    >
      {deals.map((d) => (
        <DealBanner key={d.id} deal={d} width={width} onPress={() => onOpen(d)} />
      ))}
    </ScrollView>
  );
}

const STUB = 46;
const SCALLOP = 10;

/** A coupon: coloured stub with a scalloped edge and its kind up the side, then the offer. */
export function CouponCard({
  kind,
  color,
  headline,
  lines,
  right,
  onPress,
  last,
  accessibilityLabel,
}: {
  /** Written up the stub ("Voucher", "Member"). */
  kind: string;
  color: string;
  headline: string;
  /** Up to two lines of detail under the headline. */
  lines: string[];
  right?: React.ReactNode;
  onPress: () => void;
  last?: boolean;
  accessibilityLabel?: string;
}) {
  const [h, setH] = useState(96);
  const scallops = Math.max(0, Math.floor((h - 8) / (SCALLOP + 5)));
  return (
    <View style={[shadows.card, { borderRadius: 20, marginBottom: last ? 0 : 12 }]}>
      <Button
        variant="ghost"
        className="h-auto p-0 flex-row items-stretch justify-start bg-surface active:bg-surface active:opacity-90"
        style={{ borderRadius: 20, overflow: "hidden", minHeight: 96 }}
        onPress={onPress}
        accessibilityLabel={accessibilityLabel ?? `${headline}. ${lines.join(". ")}`}
        onLayout={(e) => setH(e.nativeEvent.layout.height)}
      >
        <View style={{ width: STUB, backgroundColor: color, overflow: "hidden" }}>
          {/* sheen: two soft diagonal bands across the stub */}
          <View pointerEvents="none" style={{ position: "absolute", top: -20, left: 8, width: 14, height: h + 60, backgroundColor: "rgba(255,255,255,0.16)", transform: [{ rotate: "28deg" }] }} />
          <View pointerEvents="none" style={{ position: "absolute", top: -20, left: 30, width: 6, height: h + 60, backgroundColor: "rgba(255,255,255,0.12)", transform: [{ rotate: "28deg" }] }} />
          {/* the scalloped edge: page-coloured bites along the left */}
          <View pointerEvents="none" style={{ position: "absolute", left: -SCALLOP / 2, top: 0, bottom: 0, justifyContent: "space-evenly" }}>
            {Array.from({ length: scallops }, (_, i) => (
              <View key={i} style={{ width: SCALLOP, height: SCALLOP, borderRadius: SCALLOP / 2, backgroundColor: colors.paper }} />
            ))}
          </View>
          {/* the kind, written up the stub */}
          <View pointerEvents="none" style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center" }}>
            <View style={{ width: h, height: STUB, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-90deg" }] }}>
              <Text className="text-[13px] font-extrabold text-white" numberOfLines={1}>
                {kind}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-1 flex-row items-center px-4 py-3.5">
          <View className="flex-1">
            <Text className="text-[17px] font-extrabold text-text" numberOfLines={1}>
              {headline}
            </Text>
            {lines.slice(0, 2).map((l, i) => (
              <Text key={i} className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
                {l}
              </Text>
            ))}
          </View>
          {right ? <View className="ml-3">{right}</View> : null}
        </View>
      </Button>
    </View>
  );
}
