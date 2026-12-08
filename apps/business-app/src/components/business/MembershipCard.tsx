import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import QRCode from "react-native-qrcode-svg";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadows } from "@sparkr/ui";
import { Coin } from "./Coin";
import { Text } from "../ui/text";
import { cn } from "../../lib/utils";

// The member's virtual card (Feature 12). Every member gets the same standard card: the
// brand blue with a diagonal sheen, the business logo and name, a contactless mark, the
// member's name, birthday, coin balance and QR. Fields can be switched off; the design
// itself is fixed. The QR is a real code (lib/memberQr.ts) that the cashier's coin scanner
// reads, drawn dark on a white pad with a quiet zone so phone cameras pick it up.

const CARD = {
  gradient: [colors.cyan, colors.primary, colors.deepBlue] as [string, string, string],
  ink: colors.onPrimary, // main text
  soft: "rgba(255,255,255,0.8)", // secondary text
  chip: [colors.peachTint, colors.peach] as [string, string], // the little EMV-style chip
  sheen: "rgba(255,255,255,0.18)",
  edge: "rgba(255,255,255,0.35)", // hairline round the card
};

export type CardFields = { name: boolean; birthday: boolean; coins: boolean; qr: boolean };

export default function MembershipCard({
  businessName,
  memberName,
  birthday,
  coins,
  memberSince,
  memberNo,
  qrValue,
  fields,
}: {
  businessName: string;
  memberName: string;
  birthday: string;
  coins: number;
  memberSince: string;
  memberNo: string;
  /** What the QR encodes: the member's code from memberQrValue(). */
  qrValue: string;
  fields: CardFields;
}) {
  const m = CARD;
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

        {/* top: logo + business */}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5 flex-1">
            <View className="w-10 h-10 rounded-full bg-surface items-center justify-center" style={shadows.card}>
              <Text className="font-extrabold text-sm text-primaryDeep">TS</Text>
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
              <View className="flex-row items-center gap-1.5 self-start rounded-full pl-1 pr-2.5 py-1 mb-2.5" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}>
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
            <View className="bg-white rounded-2xl p-2.5" style={shadows.card} accessibilityRole="image" accessibilityLabel="Member QR code">
              <QRCode value={qrValue} size={64} color={colors.text} backgroundColor="#FFFFFF" ecl="M" />
            </View>
          ) : null}
        </View>
      </LinearGradient>
    </View>
  );
}
