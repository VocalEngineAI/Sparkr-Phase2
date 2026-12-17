import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { SocialPlatform } from "@sparkr/shared";
import { Icon, type IconName } from "./icons";
import { Text } from "./kit";

// A social platform's app tile, drawn the way the platform draws it (the real marks, never a
// recoloured glyph): Instagram's purple-to-orange gradient, TikTok black, Facebook blue,
// YouTube red, and RedNote's red tile with its 小红书 wordmark (Ionicons has no RedNote logo).

const TILES: Record<SocialPlatform, { bg: string | readonly [string, string, ...string[]]; icon?: IconName }> = {
  instagram: { bg: ["#FEDA75", "#FA7E1E", "#D62976", "#962FBF", "#4F5BD5"], icon: "logo-instagram" },
  tiktok: { bg: "#000000", icon: "logo-tiktok" },
  facebook: { bg: "#0866FF", icon: "logo-facebook" },
  youtube: { bg: "#FF0000", icon: "logo-youtube" },
  rednote: { bg: "#FF2442" },
};

export function SocialLogo({ platform, size = 48 }: { platform: SocialPlatform; size?: number }) {
  const t = TILES[platform];
  const radius = Math.round(size * 0.28);
  const glyph = platform === "rednote" ? (
    <Text className="text-white font-extrabold" style={{ fontSize: Math.round(size * 0.24), lineHeight: Math.round(size * 0.3) }}>
      小红书
    </Text>
  ) : (
    <Icon name={t.icon!} size={Math.round(size * 0.56)} color="#FFFFFF" />
  );
  const box = { width: size, height: size, borderRadius: radius, alignItems: "center" as const, justifyContent: "center" as const, overflow: "hidden" as const };
  return typeof t.bg === "string" ? (
    <View style={[box, { backgroundColor: t.bg }]}>{glyph}</View>
  ) : (
    <LinearGradient colors={t.bg} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={box}>
      {glyph}
    </LinearGradient>
  );
}
