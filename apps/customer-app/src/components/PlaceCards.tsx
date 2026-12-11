import React from "react";
import { View } from "react-native";
import type { Place } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Badge, Button, Icon, IconTile, OptionCard, Text, toneColors } from "@sparkr/ui/components/kit";
import { CoinPill } from "@sparkr/ui/components/Coin";
import { cn } from "@sparkr/ui/lib/utils";
import { Photo, ScrimPhoto } from "./Photo";
import { CATEGORY, distanceMi, fmtMiles, openState } from "../lib/places";
import { useCustomer } from "../context/CustomerContext";

// How a business appears in lists: `PlaceRow` (tappable list card with a thumbnail),
// `PlaceTile` (photo card for carousels), `PlaceMark` (its round initials badge, tinted by
// category) and `PlaceLine` (tagline · price · distance).

export function PlaceMark({ place, size = 40 }: { place: Place; size?: number }) {
  const c = toneColors(CATEGORY[place.category].tone);
  const initials = place.name.replace(/^The /, "").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.bg, alignItems: "center", justifyContent: "center" }}>
      <Text className="font-extrabold" style={{ color: c.fg, fontSize: Math.round(size * 0.36), lineHeight: Math.round(size * 0.5) }}>
        {initials}
      </Text>
    </View>
  );
}

export function placeLine(p: Place) {
  return `${p.tagline} · ${p.priceRange} · ${fmtMiles(distanceMi(p))}`;
}

export function PlaceRow({ place, onPress, right, last }: { place: Place; onPress: () => void; right?: React.ReactNode; last?: boolean }) {
  const { membershipOf } = useCustomer();
  const member = membershipOf(place.id);
  const open = openState(place);
  return (
    <OptionCard className={cn(!last && "mb-3")} pad="p-3" onPress={onPress} accessibilityLabel={place.name}>
      <Photo uri={place.cover} icon={CATEGORY[place.category].icon} style={{ width: 64, height: 64, borderRadius: 16 }} />
      <View className="flex-1 ml-3">
        <Text className="font-bold text-[15px]" numberOfLines={1}>
          {place.name}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {placeLine(place)}
        </Text>
        <View className="flex-row items-center gap-1.5 mt-1.5">
          <View className={cn("w-1.5 h-1.5 rounded-full", open.open ? "bg-green" : "bg-coral")} />
          <Text className={cn("text-xs font-semibold", open.open ? "text-green" : "text-textMuted")} numberOfLines={1}>
            {open.label}
          </Text>
        </View>
      </View>
      {right ?? (member ? <CoinPill coins={member.coins} className="ml-2" /> : <Icon name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 8 }} />)}
    </OptionCard>
  );
}

/** Photo card for horizontal carousels: cover, name and line over a scrim. */
export function PlaceTile({ place, onPress, width = 220, height = 150, badge }: { place: Place; onPress: () => void; width?: number; height?: number; badge?: string }) {
  return (
    <View style={[shadows.card, { width, height, borderRadius: 20 }]}>
      <Button
        variant="ghost"
        className="h-auto p-0 items-stretch bg-transparent active:bg-transparent active:opacity-90"
        style={{ width, height, borderRadius: 20, overflow: "hidden" }}
        onPress={onPress}
        accessibilityLabel={place.name}
      >
        <ScrimPhoto uri={place.cover} style={{ width, height }}>
          {badge ? (
            <View style={{ position: "absolute", top: 10, left: 10 }}>
              <Badge label={badge} tone="accent" icon="star" />
            </View>
          ) : null}
          <View style={{ position: "absolute", left: 12, right: 12, bottom: 12 }}>
            <Text className="text-base font-extrabold text-white" numberOfLines={1}>
              {place.name}
            </Text>
            <Text className="text-xs text-white/80 mt-0.5" numberOfLines={1}>
              {placeLine(place)}
            </Text>
          </View>
        </ScrimPhoto>
      </Button>
    </View>
  );
}

/** Round category shortcut for the Discover screen. */
export function CategoryTile({ category, onPress }: { category: Place["category"]; onPress: () => void }) {
  const c = CATEGORY[category];
  return (
    <OptionCard column pad="py-3.5 px-2" className="flex-1 items-center" onPress={onPress} accessibilityLabel={c.plural}>
      <View className="items-center">
        <IconTile icon={c.icon} tone={c.tone} size={44} />
        <Text className="text-xs font-semibold mt-2" numberOfLines={1}>
          {c.plural}
        </Text>
      </View>
    </OptionCard>
  );
}
