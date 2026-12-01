import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadows } from "@sparkr/ui";
import type { MembershipTier } from "@sparkr/shared";
import { Coin } from "./Coin";
import { TIER_LABEL } from "./TierBadge";
import { Text } from "../ui/text";
import { cn } from "../../lib/utils";

// The member's virtual card (Feature 12), coloured by tier: a brushed-metal gradient for
// Bronze, Silver or Gold with a diagonal sheen, the business logo and name, a contactless
// mark, the member's name, birthday, coin balance and QR. Fields can be switched off; the
// design itself is fixed. Text and accents switch to dark ink on the light metals (silver,
// gold) and white on bronze so everything stays readable.

type Metal = {
  gradient: [string, string, string];
  ink: string; // main text
  soft: string; // secondary text
  chip: [string, string]; // the little EMV-style chip
  sheen: string;
  edge: string; // hairline round the card
};

export const TIER_METAL: Record<MembershipTier, Metal> = {
  bronze: {
    gradient: ["#E7B48A", "#C47E4D", "#8E5330"],
    ink: "#FFFFFF",
    soft: "rgba(255,255,255,0.8)",
    chip: ["#F6D7B8", "#D9A274"],
    sheen: "rgba(255,255,255,0.22)",
    edge: "rgba(255,255,255,0.35)",
  },
  silver: {
    gradient: ["#F4F6F9", "#CDD3DC", "#9AA3B2"],
    ink: "#1F2A48",
    soft: "rgba(31,42,72,0.65)",
    chip: ["#FFFFFF", "#C9CFD8"],
    sheen: "rgba(255,255,255,0.55)",
    edge: "rgba(255,255,255,0.7)",
  },
  gold: {
    gradient: ["#FBE7A1", "#E8BF4F", "#B88A2A"],
    ink: "#3A2A07",
    soft: "rgba(58,42,7,0.7)",
    chip: ["#FFF3C8", "#E2BC5A"],
    sheen: "rgba(255,255,255,0.45)",
    edge: "rgba(255,255,255,0.6)",
  },
};

export type CardFields = { name: boolean; birthday: boolean; coins: boolean; tier: boolean; qr: boolean };

export default function MembershipCard({
  tier,
  businessName,
  memberName,
  birthday,
  coins,
  memberSince,
  memberNo,
  fields,
}: {
  tier: MembershipTier;
  businessName: string;
  memberName: string;
  birthday: string;
  coins: number;
  memberSince: string;
  memberNo: string;
  fields: CardFields;
}) {
  const m = TIER_METAL[tier];
  return (
    <View style={[{ borderRadius: 22 }, shadows.raised]}>
      <LinearGradient
        colors={m.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 22, minHeight: 214, padding: 20, overflow: "hidden", borderWidth: 1, borderColor: m.edge }}
      >
        {/* sheen: a soft diagonal light band across the metal, plus two faint rings */}
        <View
          pointerEvents="none"
          style={{ position: "absolute", top: -60, left: "38%", width: 70, height: 400, backgroundColor: m.sheen, transform: [{ rotate: "28deg" }] }}
        />
        <View
          pointerEvents="none"
          style={{ position: "absolute", top: -60, left: "58%", width: 22, height: 400, backgroundColor: m.sheen, opacity: 0.6, transform: [{ rotate: "28deg" }] }}
        />
        <View
          pointerEvents="none"
          style={{ position: "absolute", right: -70, bottom: -90, width: 220, height: 220, borderRadius: 110, borderWidth: 26, borderColor: "rgba(255,255,255,0.12)" }}
        />

        {/* top: logo + business, tier */}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5 flex-1">
            <View className="w-10 h-10 rounded-full bg-surface items-center justify-center" style={shadows.card}>
              <Text className="font-extrabold text-sm text-primary">TS</Text>
            </View>
            <View className="flex-1">
              <Text className="font-bold text-[15px]" style={{ color: m.ink }} numberOfLines={1}>
                {businessName}
              </Text>
              <Text className="text-[10px] font-semibold tracking-[1.5px]" style={{ color: m.soft }}>
                MEMBER CARD
              </Text>
            </View>
          </View>
          {fields.tier ? (
            <View className="flex-row items-center gap-1 rounded-full px-2.5 py-1" style={{ backgroundColor: "rgba(255,255,255,0.35)", borderWidth: 1, borderColor: m.edge }}>
              <Ionicons name="ribbon" size={12} color={m.ink} />
              <Text className="text-[11px] font-extrabold tracking-[1px]" style={{ color: m.ink }}>
                {TIER_LABEL[tier].toUpperCase()}
              </Text>
            </View>
          ) : null}
        </View>

        {/* middle: chip + contactless */}
        <View className="flex-row items-center gap-2.5 mt-4">
          <LinearGradient colors={m.chip} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 38, height: 28, borderRadius: 6, justifyContent: "center" }}>
            <View style={{ height: 1, backgroundColor: "rgba(0,0,0,0.12)", marginHorizontal: 4 }} />
            <View style={{ position: "absolute", left: 13, top: 4, bottom: 4, width: 1, backgroundColor: "rgba(0,0,0,0.12)" }} />
            <View style={{ position: "absolute", right: 13, top: 4, bottom: 4, width: 1, backgroundColor: "rgba(0,0,0,0.12)" }} />
          </LinearGradient>
          <Ionicons name="wifi" size={20} color={m.soft} style={{ transform: [{ rotate: "90deg" }] }} />
        </View>

        <View className="flex-1" />

        {/* bottom: member details + QR */}
        <View className="flex-row items-end justify-between gap-3">
          <View className="flex-1">
            {fields.coins ? (
              <View className="flex-row items-center gap-1.5 self-start rounded-full pl-1 pr-2.5 py-1 mb-2.5" style={{ backgroundColor: "rgba(255,255,255,0.4)" }}>
                <Coin size={18} />
                <Text className="text-[13px] font-bold" style={{ color: m.ink }}>
                  {coins} coins
                </Text>
                <Text className="text-[11px]" style={{ color: m.soft }}>
                  · ${coins}
                </Text>
              </View>
            ) : null}
            {fields.name ? (
              <Text className="text-[19px] font-extrabold" style={{ color: m.ink }} numberOfLines={1}>
                {memberName}
              </Text>
            ) : null}
            <Text className={cn("text-[11px] tracking-[1px]", fields.name ? "mt-0.5" : "")} style={{ color: m.soft }} numberOfLines={1}>
              {[fields.birthday ? `BDAY ${birthday.toUpperCase()}` : null, `SINCE ${memberSince.toUpperCase()}`].filter(Boolean).join("  ·  ")}
            </Text>
            <Text className="text-[11px] tracking-[2px] mt-0.5 font-semibold" style={{ color: m.soft }}>
              {memberNo}
            </Text>
          </View>
          {fields.qr ? (
            <View className="bg-surface rounded-2xl p-1.5" style={shadows.card}>
              <Ionicons name="qr-code" size={52} color={colors.text} />
            </View>
          ) : null}
        </View>
      </LinearGradient>
    </View>
  );
}
