import React, { useState } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type ImageStyle, type ViewStyle } from "react-native";
import { useVideoPlayer, VideoView, type VideoPlayer, type VideoSource } from "expo-video";
import type { MediaLayout } from "@sparkr/shared";

// Media shown the way it will be displayed: a fixed-aspect frame (1:1 for photos, 4:5 for
// reels) with the photo or video covering it, zoomed and shifted by the `layout` the business
// chose in the Adjust step. Everything that shows post media goes through this so the
// composer preview, the feed and the full-screen player all agree.

export const POST_ASPECT = 1;
export const REEL_ASPECT = 4 / 5;
export const aspectFor = (kind: "photo" | "video") => (kind === "video" ? REEL_ASPECT : POST_ASPECT);
export const DEFAULT_LAYOUT: MediaLayout = { scale: 1, x: 0, y: 0 };

/** Transform for media that already covers a `w`×`h` frame. */
export function layoutTransform(layout: MediaLayout | undefined, w: number, h: number): Pick<ViewStyle & ImageStyle, "transform"> | undefined {
  if (!layout) return undefined;
  return { transform: [{ translateX: layout.x * w }, { translateY: layout.y * h }, { scale: layout.scale }] };
}

export function MediaFrame({
  uri,
  kind,
  layout,
  player,
  image,
  clip,
  aspect,
  style,
  children,
}: {
  uri?: string;
  kind: "photo" | "video";
  layout?: MediaLayout;
  /** For video: the player to show inside the frame (the caller owns it). */
  player?: VideoPlayer;
  /** A bundled photo, for sample posts with no `uri`. */
  image?: ImageSourcePropType;
  /** A bundled clip shown paused on its first frame (reel thumbnails), when there's no `player`. */
  clip?: VideoSource;
  /** Defaults to the kind's display aspect. */
  aspect?: number;
  style?: ViewStyle;
  /** Overlays (badges, buttons) drawn on top of the media. */
  children?: React.ReactNode;
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const media = layoutTransform(layout, size.w, size.h);
  return (
    <View style={[{ aspectRatio: aspect ?? aspectFor(kind), overflow: "hidden" }, style]} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {kind === "video" && player ? (
        <VideoView player={player} style={[StyleSheet.absoluteFill, media]} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} />
      ) : kind === "video" && clip ? (
        <ClipStill source={clip} style={media} />
      ) : kind === "photo" && (uri || image) ? (
        <Image source={uri ? { uri } : image!} style={[StyleSheet.absoluteFill, media]} resizeMode="cover" />
      ) : null}
      {children}
    </View>
  );
}

/** A muted player that never starts, so the frame shows the clip's first frame. */
export function ClipStill({ source, style }: { source: VideoSource; style?: Pick<ViewStyle, "transform"> }) {
  const player = useVideoPlayer(source, (p) => {
    p.muted = true;
  });
  return <VideoView player={player} style={[StyleSheet.absoluteFill, style]} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} pointerEvents="none" />;
}
