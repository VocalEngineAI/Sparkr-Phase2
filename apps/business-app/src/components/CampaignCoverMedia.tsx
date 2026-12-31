import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useReducedMotion } from "react-native-reanimated";
import { useVideoPlayer, VideoView, type VideoSource } from "expo-video";
import type { CampaignCover } from "@sparkr/shared";
import { colors, radii } from "@sparkr/ui";
import { Icon } from "@sparkr/ui/components/icons";
import { MEDIA_LIBRARY } from "../lib/sampleMedia";
import { ClipStill } from "./business/marketing/MediaFrame";

// A campaign's cover photo or video: the picture at the top of its card and page in the
// influencer app, and its preview in the business's campaign sheet. One fixed 16:9 frame
// everywhere, so what the business sees while editing is what influencers get.

export const COVER_ASPECT = 16 / 9;

/**
 * `play` runs a video muted on a loop (one at a time: the campaign's page, the sheet preview).
 * Lists leave it off and show the first frame with a play badge. A photo that fails to load
 * takes the whole frame away, so a card never shows a broken image.
 */
export function CampaignCoverMedia({ cover, play, className, children }: { cover?: CampaignCover; play?: boolean; className?: string; children?: React.ReactNode }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!cover) return null;
  const sample = cover.uri ? undefined : MEDIA_LIBRARY.find((m) => m.id === cover.mediaId);
  const clip: VideoSource | undefined = cover.kind === "video" ? (cover.uri ? { uri: cover.uri } : sample?.clip) : undefined;
  const photo = cover.kind === "photo" ? (cover.uri ? { uri: cover.uri } : sample?.image) : undefined;
  if ((!clip && !photo) || (failed && failed === cover.uri)) return null;

  return (
    <View className={className} style={{ aspectRatio: COVER_ASPECT, borderRadius: radii.tile, overflow: "hidden", backgroundColor: clip ? colors.text : colors.muted }}>
      {photo ? (
        <Image source={photo} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(cover.uri ?? null)} />
      ) : play ? (
        // Keyed so picking another video starts a fresh player.
        <LoopingClip key={cover.uri ?? cover.mediaId} source={clip!} />
      ) : (
        <>
          <ClipStill source={clip!} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
            <Icon name="play-circle" size={44} color={colors.white} />
          </View>
        </>
      )}
      {children}
    </View>
  );
}

/** Muted and looping while its screen is in front; stays on the first frame with reduce-motion on. */
function LoopingClip({ source }: { source: VideoSource }) {
  const focused = useIsFocused();
  const still = useReducedMotion();
  const player = useVideoPlayer(source, (p) => {
    p.muted = true;
    p.loop = true;
  });
  useEffect(() => {
    if (focused && !still) player.play();
    else player.pause();
  }, [focused, still, player]);
  return <VideoView player={player} style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} playsInline pointerEvents="none" />;
}
