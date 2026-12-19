import React from "react";
import { View } from "react-native";
import type { Place } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, Icon, OptionCard, Text, toneColors } from "@sparkr/ui/components/kit";
import { CoinPill } from "@sparkr/ui/components/Coin";
import { cn } from "@sparkr/ui/lib/utils";
import { Photo, ScrimPhoto } from "./Photo";
import { CATEGORY, distanceMi, fmtMiles, openState } from "../lib/places";
import { useCustomer } from "../context/CustomerContext";

// How a business appears in lists: `PlaceRow` (tappable list card with a thumbnail),
// `PlaceTile` (photo card for carousels), `PlaceMark` (its round initials badge, tinted by
// category), `PlaceLine` (tagline · price · distance) and `MyPlaceCard` (a business the
// customer has joined: its logo card with its name under it, for the "Your businesses" row on Discover).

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

/** `brief` drops the tagline · price · distance line, leaving the name and open state (the Stores list). */
export function PlaceRow({ place, onPress, right, last, brief }: { place: Place; onPress: () => void; right?: React.ReactNode; last?: boolean; brief?: boolean }) {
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
        {brief ? null : (
          <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
            {placeLine(place)}
          </Text>
        )}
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

/** Photo card for horizontal carousels: cover, name and line over a scrim; `starred` adds the featured star. */
export function PlaceTile({ place, onPress, width = 220, height = 150, starred }: { place: Place; onPress: () => void; width?: number; height?: number; starred?: boolean }) {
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
          {starred ? (
            // A featured place carries a brand-blue star, no wording.
            <View className="absolute top-2.5 left-2.5 w-7 h-7 rounded-full bg-surface items-center justify-center" accessibilityLabel="Featured">
              <Icon name="star" size={14} color={colors.primaryDeep} />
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

/** A business as a logo tile, for the "Your businesses" and Featured rows: its logo in a rounded square card (`starred` adds the featured star), its name on one line under the card so the row's names share a baseline. */
export function MyPlaceCard({ place, onPress, size = 116, starred }: { place: Place; onPress: () => void; size?: number; starred?: boolean }) {
  return (
    <Button variant="ghost" className="h-auto flex-col items-start px-0 py-1 gap-2 active:bg-transparent active:opacity-80" style={{ width: size }} onPress={onPress} accessibilityLabel={place.name}>
      <View style={[shadows.card, { width: size, height: size, borderRadius: 20, backgroundColor: colors.surface }]}>
        <Photo uri={place.logo} icon={CATEGORY[place.category].icon} style={{ width: size, height: size, borderRadius: 20 }} />
        {starred ? (
          <View className="absolute top-2 right-2 w-6 h-6 rounded-full bg-surface items-center justify-center" accessibilityLabel="Featured">
            <Icon name="star" size={12} color={colors.primaryDeep} />
          </View>
        ) : null}
      </View>
      <Text className="text-[11px] font-semibold text-text" numberOfLines={1}>
        {place.name}
      </Text>
    </Button>
  );
}
