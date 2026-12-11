import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radii, shadows } from "@sparkr/ui";
import { money, Text } from "@sparkr/ui/components/kit";
import { Icon } from "@sparkr/ui/components/icons";
import { cn } from "@sparkr/ui/lib/utils";

/**
 * The sample's gradient bank card that tops both Wallet screens (business and influencer):
 * gold → coral with soft white circles, the balance in white, and the cardholder line with
 * the SPARKR mark where a bank card prints the name. `note` is an optional line under the
 * balance (e.g. lifetime earnings). Sits in the header band as the Screen `hero`.
 */
export function BankCard({
  label,
  balance,
  holder,
  holderDetail,
  note,
}: {
  /** Line above the amount ("Wallet balance"); leave out for just the amount. */
  label?: string;
  balance: number;
  holder: string;
  holderDetail: string;
  note?: string;
}) {
  return (
    <LinearGradient
      colors={[colors.peach, colors.coral]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: radii.card, padding: 20, minHeight: 170, justifyContent: "space-between", overflow: "hidden" }, shadows.raised]}
    >
      {/* soft circles, like the print on the sample card */}
      <View pointerEvents="none" style={{ position: "absolute", right: -30, top: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(255,255,255,0.18)" }} />
      <View pointerEvents="none" style={{ position: "absolute", right: 40, bottom: -60, width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(255,255,255,0.12)" }} />
      <View className="flex-row items-start justify-between">
        <View>
          {label ? <Text className="text-xs text-white/80">{label}</Text> : null}
          <Text className={cn("text-[30px] leading-10 font-extrabold text-white", label && "mt-0.5")}>{money(balance, true)}</Text>
          {note ? <Text className="text-xs text-white/80">{note}</Text> : null}
        </View>
        <Icon name="wallet" size={26} color="rgba(255,255,255,0.9)" />
      </View>
      {/* Cardholder line, where a bank card prints the name */}
      <View className="flex-row items-end justify-between mt-5">
        <View className="flex-1 mr-3">
          <Text className="text-sm font-bold text-white tracking-[1px]" numberOfLines={1}>
            {holder.toUpperCase()}
          </Text>
          <Text className="text-xs text-white/80 mt-0.5" numberOfLines={1}>
            {holderDetail}
          </Text>
        </View>
        <Text className="text-lg font-extrabold text-white tracking-[2px] italic">SPARKR</Text>
      </View>
    </LinearGradient>
  );
}
