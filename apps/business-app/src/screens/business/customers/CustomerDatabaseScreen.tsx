import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadows } from "@sparkr/ui";
import { mockBusiness, mockCustomers, type MembershipTier } from "@sparkr/shared";
import { Avatar, Chips, EmptyState, ListCard, ListRow, money, Screen, Text, tileTone } from "../../../components/business/kit";
import { CoinPill, CoinStack } from "../../../components/business/Coin";
import TierBadge from "../../../components/business/TierBadge";
import { Input } from "../../../components/ui/input";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// Feature 10: every member in one list — joiners appear automatically, no manual entry.
// A coin summary card sits on top (coins members hold, what they're worth, the biggest
// holder), and every member shows their coin balance as a coin pill. Messaging members is
// done by segment (Customer Segments), not from this list.

export default function CustomerDatabaseScreen({ navigation }: CustomersScreenProps<"CustomerDatabase">) {
  const [query, setQuery] = useState("");
  const [tier, setTier] = useState<"all" | MembershipTier>("all");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mockCustomers.filter(
      (c) =>
        (tier === "all" || c.tier === tier) &&
        (!q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q))
    );
  }, [query, tier]);

  const topHolder = mockCustomers.reduce((best, c) => (c.coins > best.coins ? c : best), mockCustomers[0]);
  const average = Math.round(mockBusiness.coinsOutstanding / mockBusiness.memberCount);

  return (
    <Screen>
      <CoinSummary total={mockBusiness.coinsOutstanding} average={average} topName={topHolder.name} topCoins={topHolder.coins} />

      <View className="gap-3">
        <View>
          <Input
            value={query}
            onChangeText={setQuery}
            placeholder="Search name, email or phone"
            className="pl-11"
            autoCorrect={false}
            returnKeyType="search"
          />
          <View className="absolute left-4 top-0 bottom-0 justify-center" pointerEvents="none">
            <Ionicons name="search" size={18} color={colors.textMuted} />
          </View>
        </View>
        <Chips
          options={[
            ["all", "All tiers"],
            ["gold", "Gold"],
            ["silver", "Silver"],
            ["bronze", "Bronze"],
          ]}
          value={tier}
          onChange={setTier}
        />
        <Text className="text-xs text-textMuted">
          {mockBusiness.memberCount.toLocaleString("en-US")} members · showing {results.length}
        </Text>
      </View>

      {results.length === 0 ? (
        <EmptyState icon="search-outline" title="No members found" />
      ) : (
        <ListCard>
          {results.map((c, i) => (
            <ListRow
              key={c.id}
              tile={<Avatar name={c.name} size={42} tone={tileTone(i)} />}
              title={c.name}
              subtitle={`${c.visits} visits · last ${c.lastVisit.toLowerCase()}`}
              right={
                <View className="items-end gap-1.5">
                  <CoinPill coins={c.coins} />
                  <TierBadge tier={c.tier} />
                </View>
              }
              onPress={() => navigation.navigate("CustomerDetail", { customerId: c.id })}
              last={i === results.length - 1}
            />
          ))}
        </ListCard>
      )}
    </Screen>
  );
}

/** Peach-to-coral gradient card (the Wallet's money-card style) with a pile of coins. */
function CoinSummary({ total, average, topName, topCoins }: { total: number; average: number; topName: string; topCoins: number }) {
  return (
    <LinearGradient
      colors={[colors.peach, colors.coral]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: 24, padding: 20, overflow: "hidden" }, shadows.raised]}
    >
      <View style={{ position: "absolute", right: -36, top: -46, width: 160, height: 160, borderRadius: 80, backgroundColor: "rgba(255,255,255,0.18)" }} />
      <View style={{ position: "absolute", left: -30, bottom: -60, width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(255,255,255,0.1)" }} />

      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xs text-white/85">Coins held by members</Text>
          <Text className="text-[32px] leading-10 font-extrabold text-white mt-0.5">{total.toLocaleString("en-US")}</Text>
          <Text className="text-xs text-white/85">Worth {money(total)} at Tang Sushie</Text>
        </View>
        <CoinStack size={36} />
      </View>

      <View className="flex-row mt-4 rounded-2xl bg-white/20 py-2.5">
        <View className="flex-1 items-center">
          <Text className="text-base font-bold text-white">{average}</Text>
          <Text className="text-[11px] text-white/85">Avg. per member</Text>
        </View>
        <View className="flex-1 items-center border-l border-white/25 px-2">
          <Text className="text-base font-bold text-white" numberOfLines={1}>
            {topCoins} · {topName.split(" ")[0]}
          </Text>
          <Text className="text-[11px] text-white/85">Top holder</Text>
        </View>
      </View>
    </LinearGradient>
  );
}
