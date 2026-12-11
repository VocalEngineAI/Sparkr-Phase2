import React, { useMemo, useState } from "react";
import { View } from "react-native";
import type { BusinessCategory, Place } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { compact, Icon, OptionCard, Screen, Section, Segmented, Text, toneColors } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { Photo } from "../../components/Photo";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// Top Visited (Feature 18): businesses ranked by check-ins over the last 30 days, overall or by
// category. A check-in the customer makes today counts straight away.

const MEDAL = ["accent", "neutral", "warning"] as const;

export function RankRow({ place, rank, checkIns, onPress, last }: { place: Place; rank: number; checkIns: number; onPress: () => void; last?: boolean }) {
  const { myCheckIns } = useCustomer();
  const medal = rank <= 3 ? toneColors(MEDAL[rank - 1]) : null;
  const mine = myCheckIns[place.id] ?? 0;
  return (
    <OptionCard className={cn(!last && "mb-3")} pad="p-3" onPress={onPress} accessibilityLabel={`Number ${rank}, ${place.name}, ${checkIns} check-ins`}>
      <View className="w-9 h-9 rounded-full items-center justify-center mr-3" style={{ backgroundColor: medal?.bg ?? colors.muted }}>
        <Text className="font-extrabold" style={{ color: medal?.fg ?? colors.textMuted }}>
          {rank}
        </Text>
      </View>
      <Photo uri={place.cover} icon={CATEGORY[place.category].icon} style={{ width: 48, height: 48, borderRadius: 14 }} />
      <View className="flex-1 ml-3">
        <Text className="font-bold text-[15px]" numberOfLines={1}>
          {place.name}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {place.neighborhood}
          {mine ? ` · you've been ${mine}×` : ""}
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
    <Screen
      bandContent={
        <Segmented
          onBand
          options={[
            ["all", "All"],
            ["restaurant", "Food"],
            ["nail_salon", "Nails"],
            ["spa", "Spas"],
          ]}
          value={filter}
          onChange={setFilter}
        />
      }
    >
      <Section title="Last 30 days" count={ranked.length}>
        {ranked.map((p, i) => (
          <RankRow key={p.id} place={p} rank={i + 1} checkIns={checkInsOf(p.id).month} onPress={() => nav.navigate("Place", { placeId: p.id })} last={i === ranked.length - 1} />
        ))}
      </Section>
    </Screen>
  );
}
