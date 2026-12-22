import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type ImageStyle, type ViewStyle } from "react-native";
import { useVideoPlayer, VideoView, type VideoPlayer, type VideoSource } from "expo-video";
import type { MediaLayout } from "@sparkr/shared";

// Media shown the way it will be displayed: feed cards and grid tiles use a fixed frame
// (square for posts, 4:5 for reels) so every post is the same size; with no `aspect` a photo
// shows whole at its own shape (the composer's preview). Media can be zoomed and shifted by
// the `layout` the business chose in the Adjust step. Everything that shows post media goes through this so the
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
  fit = "cover",
  style,
  children,
}: {
  /** With a fixed `aspect`: "contain" shows the whole photo inside it instead of filling it. */
  fit?: "cover" | "contain";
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
  // Photos show whole, at their own shape, unless the caller asks for a fixed frame.
  const natural = usePhotoAspect(kind === "photo" && aspect === undefined ? uri : undefined, kind === "photo" && aspect === undefined && !uri ? image : undefined);
  const frameAspect = aspect ?? (kind === "photo" && natural ? natural : aspectFor(kind));
  return (
    <View style={[{ aspectRatio: frameAspect, overflow: "hidden" }, style]} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {kind === "video" && player ? (
        <VideoView player={player} style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }, media]} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} playsInline />
      ) : kind === "video" && clip ? (
        <ClipStill source={clip} style={media} />
      ) : kind === "photo" && (uri || image) ? (
        <Image source={uri ? { uri } : image!} style={[StyleSheet.absoluteFill, media]} resizeMode={fit} />
      ) : null}
      {children}
    </View>
  );
}

/** Width ÷ height of a photo (device uri or bundled image), or 0 until known. */
export function usePhotoAspect(uri?: string, image?: ImageSourcePropType) {
  const bundled = image ? Image.resolveAssetSource(image) : null;
  const bw = bundled?.width ?? 0;
  const bh = bundled?.height ?? 0;
  const fromBundle = bw > 0 && bh > 0 ? bw / bh : 0;
  const [measured, setMeasured] = useState<{ uri: string; aspect: number } | null>(null);
  useEffect(() => {
    if (!uri) return;
    let alive = true;
    Image.getSize(uri, (w, h) => alive && h > 0 && setMeasured({ uri, aspect: w / h }), () => {});
    return () => {
      alive = false;
    };
  }, [uri]);
  if (fromBundle) return fromBundle;
  return uri && measured?.uri === uri ? measured.aspect : 0;
}

/** A muted player that never starts, so the frame shows the clip's first frame. */
export function ClipStill({ source, style }: { source: VideoSource; style?: Pick<ViewStyle, "transform"> }) {
  const player = useVideoPlayer(source, (p) => {
    p.muted = true;
  });
  return <VideoView player={player} style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }, style]} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} playsInline pointerEvents="none" />;
}
