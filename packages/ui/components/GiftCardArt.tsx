import React, { useState } from "react";
import { Image, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Ellipse, Path } from "react-native-svg";
import { colors, radii, shadows } from "../theme";
import { mix, money, Text } from "./kit";

// A gift card drawn as a wrapped present: a peach-to-coral card with a darker coral ribbon
// crossing it and a bow (SVG) where the ribbons meet, the business's logo (when it has added
// one) and name top-left, the amount top-right and "GIFT CARD" bottom-right. Shared so the
// business app (Vouchers & Gift Cards) and the customer app (a business's page, Activity) show
// the same card. `tone="green"` wraps it in the brand's green instead.

const RIBBON = 16;
const RIBBON_X = 0.3; // vertical ribbon, fraction of the width
const RIBBON_Y = 0.46; // horizontal ribbon, fraction of the height
const ASPECT = 1.6;

export type GiftCardTone = "coral" | "green";

/** The wrapping paper and ribbon for each tone. */
const WRAP: Record<GiftCardTone, { washFrom: string; washTo: string; ribbon: string; ribbonDark: string; ribbonLight: string }> = {
  coral: {
    washFrom: mix(colors.peach, colors.coral, 0.35),
    washTo: mix(colors.coral, colors.text, 0.12),
    ribbon: mix(colors.coral, colors.text, 0.3),
    ribbonDark: mix(colors.coral, colors.text, 0.5),
    ribbonLight: mix(colors.coral, colors.white, 0.3),
  },
  green: {
    washFrom: mix(colors.green, colors.white, 0.1),
    washTo: mix(colors.green, colors.text, 0.3),
    ribbon: mix(colors.green, colors.text, 0.4),
    ribbonDark: mix(colors.green, colors.text, 0.6),
    ribbonLight: mix(colors.green, colors.white, 0.4),
  },
};

/** A satin bow: two loops with an inner sheen, two tails and a knot. 120×88 viewBox. */
function Bow({ width, tone }: { width: number; tone: GiftCardTone }) {
  const { ribbon, ribbonDark, ribbonLight } = WRAP[tone];
  const height = (width * 88) / 120;
  return (
    <Svg width={width} height={height} viewBox="0 0 120 88">
      {/* tails */}
      <Path d="M57 46 L38 84 L52 78 L60 54 Z" fill={ribbon} stroke={ribbonDark} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d="M63 46 L82 84 L68 78 L60 54 Z" fill={ribbon} stroke={ribbonDark} strokeWidth={1.5} strokeLinejoin="round" />
      {/* loops */}
      <Path d="M60 40 C34 4, 2 14, 10 38 C16 58, 44 58, 60 40 Z" fill={ribbon} stroke={ribbonDark} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M60 40 C86 4, 118 14, 110 38 C104 58, 76 58, 60 40 Z" fill={ribbon} stroke={ribbonDark} strokeWidth={2} strokeLinejoin="round" />
      {/* sheen inside the loops */}
      <Path d="M56 40 C40 22, 20 24, 22 36 C25 48, 44 48, 56 40 Z" fill={ribbonLight} opacity={0.55} />
      <Path d="M64 40 C80 22, 100 24, 98 36 C95 48, 76 48, 64 40 Z" fill={ribbonLight} opacity={0.55} />
      {/* knot */}
      <Ellipse cx={60} cy={40} rx={10} ry={9} fill={ribbonDark} />
      <Ellipse cx={58} cy={37} rx={4} ry={3} fill={ribbonLight} opacity={0.6} />
    </Svg>
  );
}

export function GiftCardArt({ amount, name, logoUri, tone = "coral" }: { amount?: number; name: string; logoUri?: string; tone?: GiftCardTone }) {
  const { washFrom, washTo, ribbon } = WRAP[tone];
  const [w, setW] = useState(0);
  const h = w / ASPECT;
  const bowW = Math.max(72, w * 0.3);
  const bowH = (bowW * 88) / 120;
  const cx = RIBBON_X * w + RIBBON / 2;
  const cy = RIBBON_Y * h + RIBBON / 2;

  return (
    <View style={[shadows.card, { borderRadius: radii.card }]}>
      <LinearGradient
        colors={[washFrom, washTo]}
        start={{ x: 0, y: 0.2 }}
        end={{ x: 1, y: 0.8 }}
        style={{ aspectRatio: ASPECT, borderRadius: radii.card, overflow: "hidden" }}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
      >
        {/* Ribbons */}
        <View style={{ position: "absolute", top: 0, bottom: 0, left: `${RIBBON_X * 100}%`, width: RIBBON, backgroundColor: ribbon }} />
        <View style={{ position: "absolute", left: 0, right: 0, top: `${RIBBON_Y * 100}%`, height: RIBBON, backgroundColor: ribbon }} />

        {/* Bow on the crossing (positioned once the card has measured itself) */}
        {w > 0 ? (
          <View pointerEvents="none" style={{ position: "absolute", left: cx - bowW / 2, top: cy - bowH * 0.46 }}>
            <Bow width={bowW} tone={tone} />
          </View>
        ) : null}

        {/* Logo + name */}
        <View className="absolute top-4 left-5 flex-row items-center gap-2">
          {logoUri ? <Image source={{ uri: logoUri }} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.white }} /> : null}
          <Text className="text-white/90 text-[11px] font-bold tracking-[2px]">{name.toUpperCase()}</Text>
        </View>
        {amount ? (
          <View className="absolute top-3 right-5">
            <Text className="text-white text-[30px] font-extrabold leading-[36px]">{money(amount)}</Text>
          </View>
        ) : null}
        <View className="absolute bottom-4 right-5">
          <Text className="text-white text-[20px] font-extrabold tracking-[2px]">GIFT CARD</Text>
        </View>
      </LinearGradient>
    </View>
  );
}
