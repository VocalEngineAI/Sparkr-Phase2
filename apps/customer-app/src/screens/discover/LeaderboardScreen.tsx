import React, { useMemo, useState } from "react";
import { View } from "react-native";
import type { BusinessCategory, Place } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { compact, Icon, OptionCard, Screen, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { Photo } from "../../components/Photo";
import { SlidingTabs } from "../../components/SlidingTabs";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// Top Visited (Feature 18): businesses ranked by check-ins over the last 30 days, overall or by
// category (the pinned underlined tabs). A check-in the customer makes today counts straight away.

const FILTERS = [
  ["all", "All"],
  ["restaurant", "Food"],
  ["nail_salon", "Nails"],
  ["spa", "Spas"],
] as const;

/** The order is the ranking; the number itself is only read out, not drawn. */
export function RankRow({ place, rank, checkIns, onPress, last }: { place: Place; rank: number; checkIns: number; onPress: () => void; last?: boolean }) {
  return (
    <OptionCard className={cn(!last && "mb-3")} pad="p-3" onPress={onPress} accessibilityLabel={`Number ${rank}, ${place.name}, ${checkIns} check-ins`}>
      <Photo uri={place.cover} icon={CATEGORY[place.category].icon} style={{ width: 48, height: 48, borderRadius: 14 }} />
      <View className="flex-1 ml-3">
        <Text className="font-bold text-[15px]" numberOfLines={1}>
          {place.name}
        </Text>
      </View>
      <View className="items-end ml-2">
        <View className="flex-row items-center gap-1">
          <Icon name="location" size={13} color={colors.primaryDeep} />
          <Text className="font-extrabold text-primaryDeep">{compact(checkIns)}</Text>
        </View>
        <Text className="text-[11px] text-textMuted">check-ins</Text>
      </View>
    </OptionCard>
  );
}

type Filter = "all" | BusinessCategory;

export default function LeaderboardScreen() {
  const nav = useAppNavigation();
  const { places, checkInsOf } = useCustomer();
  const [filter, setFilter] = useState<Filter>("all");
  const ranked = useMemo(
    () => places.filter((p) => filter === "all" || p.category === filter).sort((a, b) => checkInsOf(b.id).month - checkInsOf(a.id).month),
    [places, filter, checkInsOf]
  );
  return (
    <Screen flat sticky bandContent={<SlidingTabs bleed options={FILTERS} value={filter} onChange={setFilter} />}>
      <View>
        {ranked.map((p, i) => (
          <RankRow key={p.id} place={p} rank={i + 1} checkIns={checkInsOf(p.id).month} onPress={() => nav.navigate("Place", { placeId: p.id })} last={i === ranked.length - 1} />
        ))}
      </View>
    </Screen>
  );
}
