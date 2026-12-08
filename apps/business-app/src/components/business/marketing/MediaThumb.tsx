import React from "react";
import { Image, StyleSheet, View, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { LibraryMedia } from "../../../lib/sampleMedia";
import { ClipStill } from "./MediaFrame";

/**
 * A photo or clip cropped to fill its box. Clips show their first frame; pass `still` in
 * tiny or numerous spots (calendar cells) to draw a dark play tile instead of a video player.
 */
export function MediaThumb({ media, still, style, iconSize = 18 }: { media?: LibraryMedia; still?: boolean; style?: ViewStyle; iconSize?: number }) {
  const video = media?.kind === "video";
  const photoSource = media?.kind === "photo" ? (media.uri ? { uri: media.uri } : media.image) : undefined;
  const clipSource = video && !still ? (media?.clip ?? (media?.uri ? { uri: media.uri } : undefined)) : undefined;

  return (
    <View style={[{ overflow: "hidden", backgroundColor: video ? colors.text : colors.muted }, style]}>
      {photoSource ? (
        <Image source={photoSource} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : clipSource ? (
        <ClipStill source={clipSource} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
          <Ionicons name={video ? "play" : "image-outline"} size={iconSize} color={video ? colors.white : colors.textMuted} />
        </View>
      )}
      {video && clipSource ? (
        <View pointerEvents="none" style={{ position: "absolute", top: 4, right: 4, width: 18, height: 18, borderRadius: 9, backgroundColor: "rgba(31,42,72,0.55)", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="play" size={10} color={colors.white} />
        </View>
      ) : null}
    </View>
  );
}
