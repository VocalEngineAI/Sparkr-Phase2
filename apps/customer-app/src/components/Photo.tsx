import React, { useState } from "react";
import { Image, View, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "@sparkr/ui";
import { Icon, type IconName } from "@sparkr/ui/components/icons";

// A photo that never shows a broken image: sample photos are hosted, so while one loads (or if
// it fails) the frame shows the brand gradient with a faint glyph instead. Fills its parent
// when `fill`, otherwise takes `style` for its size.

export const SCRIM = ["rgba(22,48,74,0)", "rgba(22,48,74,0.55)", "rgba(22,48,74,0.9)"] as [string, string, string];
export const ABS = { position: "absolute" as const, left: 0, right: 0, top: 0, bottom: 0 };

export function Photo({
  uri,
  style,
  fill,
  icon = "image-outline",
  dim,
}: {
  uri?: string;
  style?: ViewStyle;
  fill?: boolean;
  icon?: IconName;
  dim?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const box: ViewStyle = { overflow: "hidden", ...(fill ? ABS : null), ...style };
  return (
    <View style={box}>
      <LinearGradient colors={[colors.cyan, colors.primary, colors.deepBlue]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[ABS, { alignItems: "center", justifyContent: "center" }]}>
        <Icon name={icon} size={28} color="rgba(255,255,255,0.55)" />
      </LinearGradient>
      {uri && !failed ? <Image source={{ uri }} onError={() => setFailed(true)} resizeMode="cover" style={[ABS, dim ? { opacity: 0.6 } : null]} /> : null}
    </View>
  );
}

/** A photo with a dark fade along the bottom, for white text laid over it. */
export function ScrimPhoto({ uri, style, from = 0.35, children }: { uri?: string; style?: ViewStyle; from?: number; children?: React.ReactNode }) {
  return (
    <View style={[{ overflow: "hidden" }, style]}>
      <Photo uri={uri} fill />
      <LinearGradient colors={SCRIM} style={[ABS, { top: `${from * 100}%` }]} />
      {children}
    </View>
  );
}
