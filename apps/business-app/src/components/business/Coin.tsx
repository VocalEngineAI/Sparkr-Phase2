import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { Text } from "../ui/text";
import { cn } from "../../lib/utils";

// The business's loyalty coin, drawn from the brand palette: a peach disc with a lighter
// rim and a white star. Used wherever a coin amount appears (balances, history, lists).

const RIM = "#F9C795"; // lighter peach, the coin's edge

export function Coin({ size = 14 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.peach,
        borderWidth: Math.max(1.5, size * 0.1),
        borderColor: RIM,
      }}
      className="items-center justify-center"
    >
      <Ionicons name="star" size={Math.round(size * 0.5)} color={colors.white} />
    </View>
  );
}

/** Three overlapping coins, a little staggered: the "pile of coins" graphic for summary cards. */
export function CoinStack({ size = 34 }: { size?: number }) {
  const step = Math.round(size * 0.42);
  return (
    <View style={{ width: size + step * 2, height: size + step * 0.6 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ position: "absolute", left: i * step, top: i === 1 ? 0 : step * 0.6 }}>
          <Coin size={size} />
        </View>
      ))}
    </View>
  );
}

/** Coin amount chip: "86" with a coin, on a soft peach fill. */
export function CoinPill({ coins, className }: { coins: number; className?: string }) {
  return (
    <View className={cn("flex-row items-center gap-1 rounded-full bg-peachTint pl-1 pr-2.5 py-1", className)}>
      <Coin size={18} />
      <Text className="text-[13px] font-bold text-text">{coins.toLocaleString("en-US")}</Text>
    </View>
  );
}
