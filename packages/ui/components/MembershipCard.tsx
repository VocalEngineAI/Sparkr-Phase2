import React from "react";
import { Image, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import QRCode from "react-native-qrcode-svg";
import { colors, shadows } from "../theme";
import { Coin } from "./Coin";
import { Icon } from "./icons";
import { Button, mix, money } from "./kit";
import { Text } from "./ui/text";
import { cn } from "../lib/utils";

// The member's virtual card (Feature 12). Every member gets the same standard card: the
// brand blue with a diagonal sheen, the business name with the top-up wallet balance in the
// top corner (when the business takes top-ups), the coin balance on the left under it, the
// member's name, birthday and QR. Fields can be switched off; the design
// itself is fixed. The QR is a real code (lib/memberQr.ts) that the cashier's coin scanner
// reads, drawn dark on a white pad with a quiet zone so phone cameras pick it up.

const CARD = {
  ink: colors.onPrimary, // main text
  soft: "rgba(255,255,255,0.8)", // secondary text
  sheen: "rgba(255,255,255,0.18)",
  edge: "rgba(255,255,255,0.35)", // hairline round the card
};

export type CardFields = { name: boolean; birthday: boolean; coins: boolean; qr: boolean };

/** The colour a business picks for its card: a short ramp each, all from the theme. */
export type CardColor = "teal" | "coral" | "green" | "ink";
export const CARD_COLORS: Record<CardColor, { label: string; gradient: [string, string, string] }> = {
  teal: { label: "Sparkr teal", gradient: [colors.cyan, colors.primary, colors.deepBlue] },
  coral: { label: "Coral", gradient: [colors.peach, colors.coral, mix(colors.coral, colors.ink, 0.3)] },
  green: { label: "Green", gradient: [mix(colors.green, colors.cyan, 0.35), colors.green, mix(colors.green, colors.ink, 0.35)] },
  ink: { label: "Ink", gradient: [colors.slate, colors.ink, colors.ink] },
};

export default function MembershipCard({
  businessName,
  memberName,
  birthday,
  coins,
  wallet,
  onTopUp,
  memberNo,
  qrValue,
  fields,
  logoUri,
  color = "teal",
}: {
  businessName: string;
  memberName: string;
  birthday: string;
  coins: number;
  /** Top-up wallet balance at this business; shown top right when the business takes top-ups. */
  wallet?: number;
  /** Makes the wallet balance a button that opens the top-up. */
  onTopUp?: () => void;
  memberNo: string;
  /** What the QR encodes: the member's code from memberQrValue(). */
  qrValue: string;
  fields: CardFields;
  /** The business's logo, when it has added one. */
  logoUri?: string;
  color?: CardColor;
}) {
  const m = CARD;
  return (
    <View style={[{ borderRadius: 22 }, shadows.raised]}>
      <LinearGradient
        colors={CARD_COLORS[color].gradient}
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
            {logoUri ? <Image source={{ uri: logoUri }} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.white }} /> : null}
            <View className="flex-1">
              <Text className="font-bold text-[15px]" style={{ color: m.ink }} numberOfLines={1}>
                {businessName}
              </Text>
            </View>
          </View>
          {wallet !== undefined && onTopUp ? (
            // Top right: the wallet balance with a "+ Top up" pill under it, the business app's
            // Top up button (white here so it reads on every card colour).
            <View className="items-end ml-2">
              <Text className="text-[22px] font-extrabold" style={{ color: m.ink, lineHeight: 26 }} accessibilityLabel={`${money(wallet)} in your wallet`}>
                {money(wallet)}
              </Text>
              <Button size="sm" variant="ghost" className="mt-1.5 h-8 px-3 bg-white active:bg-white/90" onPress={onTopUp} accessibilityLabel="Top up">
                <Icon name="add" size={16} color={colors.primaryDeep} />
                <Text className="text-primaryDeep">Top up</Text>
              </Button>
            </View>
          ) : wallet !== undefined ? (
            // Top right: the top-up wallet balance.
            <View className="ml-2" accessibilityLabel={`${money(wallet)} in your wallet`}>
              <Text className="text-[22px] font-extrabold" style={{ color: m.ink, lineHeight: 26 }}>
                {money(wallet)}
              </Text>
            </View>
          ) : null}
        </View>

        {fields.coins ? (
          // Coins on the left, under the business. The coin says what the number is: no label.
          <View className="flex-row items-center gap-1.5 mt-4 self-start" accessibilityLabel={`${coins} coins`}>
            <Coin size={24} />
            <Text className="text-[22px] font-extrabold" style={{ color: m.ink, lineHeight: 26 }}>
              {coins}
            </Text>
          </View>
        ) : null}

        <View className="flex-1" />

        {/* bottom: member details + QR */}
        <View className="flex-row items-end justify-between gap-3">
          <View className="flex-1">
            {fields.name ? (
              <Text className="text-[19px] font-extrabold" style={{ color: m.ink }} numberOfLines={1}>
                {memberName}
              </Text>
            ) : null}
            {fields.birthday ? (
              <Text className={cn("text-[11px] tracking-[1px]", fields.name ? "mt-0.5" : "")} style={{ color: m.soft }} numberOfLines={1}>
                BDAY {birthday.toUpperCase()}
              </Text>
            ) : null}
            <Text className="text-[11px] tracking-[2px] mt-0.5 font-semibold" style={{ color: m.soft }}>
              {memberNo}
            </Text>
          </View>
          {fields.qr ? (
            <View className="bg-white rounded-2xl p-2.5" style={shadows.card} accessibilityRole="image" accessibilityLabel="Member QR code">
              <QRCode value={qrValue} size={64} color={colors.text} backgroundColor={colors.white} ecl="M" />
            </View>
          ) : null}
        </View>
      </LinearGradient>
    </View>
  );
}
