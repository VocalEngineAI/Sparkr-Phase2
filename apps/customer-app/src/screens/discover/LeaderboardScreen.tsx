import React, { useMemo, useState } from "react";
import { View } from "react-native";
import type { BusinessCategory, Place } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, compact, Screen, Section, Text, toneColors } from "@sparkr/ui/components/kit";
import { Photo } from "../../components/Photo";
import { SlidingTabs } from "../../components/SlidingTabs";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY, distanceMi, fmtMiles } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// Top Visited (Feature 18): businesses ranked by check-ins over the last 30 days, overall or by
// category (the pinned underlined tabs). A check-in the customer makes today counts straight away.

const MEDAL = ["accent", "neutral", "warning"] as const;

const FILTERS = [
  ["all", "All"],
  ["restaurant", "Food"],
  ["nail_salon", "Nails"],
  ["spa", "Spas"],
] as const;

export function RankRow({ place, rank, checkIns, onPress }: { place: Place; rank: number; checkIns: number; onPress: () => void }) {
  const medal = rank <= 3 ? toneColors(MEDAL[rank - 1]) : null;
  return (
    <Button
      variant="ghost"
      className="h-auto flex-row items-center justify-start gap-0 px-0 py-3 rounded-none active:bg-muted"
      android_ripple={{ color: "transparent" }}
      onPress={onPress}
      accessibilityLabel={`Number ${rank}, ${place.name}, ${checkIns} check-ins`}
    >
      <View className="w-9 h-9 rounded-full items-center justify-center mr-3" style={{ backgroundColor: medal?.bg ?? colors.muted }}>
        <Text className="font-extrabold" style={{ color: medal?.fg ?? colors.textMuted }}>
          {rank}
        </Text>
      </View>
      <Photo uri={place.cover} icon={CATEGORY[place.category].icon} style={{ width: 56, height: 56, borderRadius: 10 }} />
      <View className="flex-1 ml-3">
        <Text className="font-bold text-[13px]" numberOfLines={1}>
          {place.name}
        </Text>
        <View className="flex-row items-center justify-between mt-0.5">
          <Text className="font-extrabold text-primaryDeep text-xs">{compact(checkIns)} check-ins</Text>
          <Text className="text-xs font-semibold text-textMuted ml-2">{fmtMiles(distanceMi(place))}</Text>
        </View>
      </View>
    </Button>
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
      <Section title="Last 30 days">
        {ranked.map((p, i) => (
          <RankRow key={p.id} place={p} rank={i + 1} checkIns={checkInsOf(p.id).month} onPress={() => nav.navigate("Place", { placeId: p.id })} />
        ))}
      </Section>
    </Screen>
  );
}
