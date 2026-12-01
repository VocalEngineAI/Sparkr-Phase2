import React, { useEffect, useRef, useState } from "react";
import { Modal, PanResponder, StyleSheet, useWindowDimensions, View, type GestureResponderEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer } from "expo-video";
import { Ionicons } from "@expo/vector-icons";
import type { MediaLayout } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, Text } from "../kit";
import { aspectFor, DEFAULT_LAYOUT, MediaFrame } from "./MediaFrame";
import type { PickedMedia } from "../../../lib/media";

// Instagram's crop step: the picked photo or video sits in the frame it will be displayed in
// (square for a post, 4:5 for a reel), full width on a dark screen. Drag to position, pinch to
// zoom (1×–3×); the media always keeps the frame covered. Done hands back the layout, which
// `MediaFrame` applies wherever the post is shown.

const MAX_SCALE = 3;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
/** Keep the frame covered: at scale s the media can shift at most (s−1)/2 of the frame. */
const settle = (l: MediaLayout): MediaLayout => {
  const scale = clamp(l.scale, 1, MAX_SCALE);
  const lim = (scale - 1) / 2;
  return { scale, x: clamp(l.x, -lim, lim), y: clamp(l.y, -lim, lim) };
};
const dist = (t: readonly { pageX: number; pageY: number }[]) => Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
const mid = (t: readonly { pageX: number; pageY: number }[]) => ({ x: (t[0].pageX + t[1].pageX) / 2, y: (t[0].pageY + t[1].pageY) / 2 });

export function MediaLayoutEditor({
  media,
  initial,
  visible,
  onCancel,
  onDone,
}: {
  media: PickedMedia | null;
  initial?: MediaLayout;
  visible: boolean;
  onCancel: () => void;
  onDone: (layout: MediaLayout) => void;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const aspect = media ? aspectFor(media.kind) : 1;
  const frame = { w: width, h: width / aspect };
  const [layout, setLayout] = useState<MediaLayout>(initial ?? DEFAULT_LAYOUT);
  const live = useRef(layout);
  live.current = layout;

  useEffect(() => {
    if (visible) setLayout(initial ?? DEFAULT_LAYOUT);
  }, [visible, initial]);

  // Video preview loops muted while framing.
  const player = useVideoPlayer(null, (p) => {
    p.loop = true;
    p.muted = true;
  });
  useEffect(() => {
    if (visible && media?.kind === "video") {
      player.replace({ uri: media.uri });
      player.play();
    } else {
      player.pause();
    }
  }, [visible, media?.uri, media?.kind]);

  // One finger drags, two pinch (and drag by their midpoint). When the finger count changes
  // the gesture re-anchors so nothing jumps.
  const anchor = useRef({ layout: DEFAULT_LAYOUT, count: 0, x: 0, y: 0, d: 1 });
  const rebase = (e: GestureResponderEvent) => {
    const t = e.nativeEvent.touches;
    const m = t.length >= 2 ? mid(t) : { x: t[0]?.pageX ?? 0, y: t[0]?.pageY ?? 0 };
    anchor.current = { layout: live.current, count: t.length, x: m.x, y: m.y, d: t.length >= 2 ? dist(t) : 1 };
  };
  const pan = useRef(
    PanResponder.create({
      // Capture at this view so the image / native video view underneath never takes the touch.
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: rebase,
      onPanResponderMove: (e) => {
        const t = e.nativeEvent.touches;
        if (t.length === 0) return;
        if (t.length !== anchor.current.count) rebase(e);
        const a = anchor.current;
        const m = t.length >= 2 ? mid(t) : { x: t[0].pageX, y: t[0].pageY };
        const scale = t.length >= 2 ? a.layout.scale * (dist(t) / a.d) : a.layout.scale;
        setLayout(
          settle({
            scale,
            x: a.layout.x + (m.x - a.x) / frame.w,
            y: a.layout.y + (m.y - a.y) / frame.h,
          })
        );
      },
      onPanResponderRelease: (e) => rebase(e),
    })
  ).current;

  if (!media) return null;
  const changed = layout.scale !== 1 || layout.x !== 0 || layout.y !== 0;

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onCancel}>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: colors.text }}>
        {/* Top bar */}
        <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Button variant="ghost" className="px-3 h-10 active:bg-white/15" onPress={onCancel}>
            <Text className="text-white font-semibold">Cancel</Text>
          </Button>
          <Text className="text-white font-bold text-[15px]">Adjust</Text>
          <Button size="sm" className="px-4 h-9 bg-white active:bg-white/90" onPress={() => onDone(layout)}>
            <Text className="text-primary">Done</Text>
          </Button>
        </View>

        {/* The frame, as it will show in the feed */}
        <View style={{ flex: 1, justifyContent: "center" }}>
          {/* collapsable={false}: Android would otherwise flatten this layout-only view and it
              would never receive the gesture. The media below ignores touches. */}
          <View {...pan.panHandlers} collapsable={false} style={{ width: frame.w, height: frame.h }}>
            <View pointerEvents="none">
              <MediaFrame uri={media.uri} kind={media.kind} layout={layout} player={media.kind === "video" ? player : undefined} aspect={aspect} style={{ width: frame.w }} />
            </View>
            {/* Rule-of-thirds grid */}
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {[1, 2].map((i) => (
                <React.Fragment key={i}>
                  <View style={{ position: "absolute", top: 0, bottom: 0, left: (frame.w * i) / 3, width: StyleSheet.hairlineWidth, backgroundColor: "rgba(255,255,255,0.5)" }} />
                  <View style={{ position: "absolute", left: 0, right: 0, top: (frame.h * i) / 3, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(255,255,255,0.5)" }} />
                </React.Fragment>
              ))}
            </View>
          </View>
        </View>

        {/* Hint and reset */}
        <View style={{ paddingBottom: insets.bottom + 16, alignItems: "center", gap: 8 }}>
          <View className="flex-row items-center gap-2">
            <Ionicons name="move-outline" size={15} color="rgba(255,255,255,0.7)" />
            <Text className="text-white/70 text-xs">Drag to position · pinch to zoom</Text>
          </View>
          <Text className="text-white/50 text-xs">{media.kind === "video" ? "Reels show at 4:5" : "Posts show as a square"}</Text>
          <Button variant="ghost" size="sm" className="h-8 px-3 active:bg-white/15" disabled={!changed} onPress={() => setLayout(DEFAULT_LAYOUT)}>
            <Text className={changed ? "text-white" : "text-white/40"}>Reset</Text>
          </Button>
        </View>
      </View>
    </Modal>
  );
}
