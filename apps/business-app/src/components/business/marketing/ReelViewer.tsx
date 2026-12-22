import React, { useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { Ionicons } from "@expo/vector-icons";
import { mockBusiness, type BusinessPost } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Avatar, Button, compact, Text } from "@sparkr/ui/components/kit";
import { sampleReel } from "../../../lib/sampleMedia";
import { layoutTransform } from "./MediaFrame";

// Full-screen reel player, Instagram style: one reel per screen, swipe up or down to move
// between them, and when a reel ends the next one slides up and starts on its own (the last
// one replays). Tap to pause and resume. One player is reused across pages; its
// source is swapped as the active page changes.
//
// Sample reels play the bundled clips from `assets/reels/` (lib/sampleMedia); the welcome reel is
// only a last-resort stand-in for a reel with no media at all.

const PLACEHOLDER = require("../../../../assets/welcome/welcome-reel.mp4");
const sourceOf = (p: BusinessPost) => (p.mediaUri ? { uri: p.mediaUri } : sampleReel(p) ?? PLACEHOLDER);

export function ReelViewer({
  reels,
  startIndex,
  visible,
  onClose,
  onMenu,
  onShare,
  children,
}: {
  reels: BusinessPost[];
  startIndex: number;
  visible: boolean;
  onClose: () => void;
  /** The ⋯ menu for the reel on screen (edit, sponsor, delete), as on a photo post. */
  onMenu?: (reel: BusinessPost) => void;
  onShare?: (reel: BusinessPost) => void;
  /** Sheets that act on the open reel stack inside this modal (iOS shows one modal tree at a time). */
  children?: React.ReactNode;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(startIndex);
  const [paused, setPaused] = useState(false);
  const current = reels[index];

  const player = useVideoPlayer(current ? sourceOf(current) : null, (p) => {
    p.loop = false;
    // iPhone browsers block a clip with sound from starting on a swipe.
    if (Platform.OS === "web") p.muted = true;
  });

  // Opening: jump to the tapped reel and start it.
  useEffect(() => {
    if (!visible) {
      player.pause();
      return;
    }
    setIndex(startIndex);
    setPaused(false);
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: startIndex * height, animated: false }));
  }, [visible, startIndex]);

  // Page change: swap the clip and play from the top.
  useEffect(() => {
    if (!visible || !current) return;
    if (Platform.OS === "web") {
      // `useVideoPlayer` already swaps the clip here; loading it twice in a browser cancels the
      // play. Start it once the new page's video is in place.
      setPaused(false);
      const t = setTimeout(() => {
        player.currentTime = 0;
        player.play();
      }, 150);
      return () => clearTimeout(t);
    }
    player.replace(sourceOf(current));
    player.currentTime = 0;
    player.play();
    setPaused(false);
  }, [visible, index]);

  const settle = (y: number) => setIndex(Math.round(y / height));
  // Browsers never send onMomentumScrollEnd, so there a pause in scrolling counts as the end.
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onWebScroll =
    Platform.OS === "web"
      ? (e: NativeSyntheticEvent<NativeScrollEvent>) => {
          const { y } = e.nativeEvent.contentOffset;
          if (settleTimer.current) clearTimeout(settleTimer.current);
          settleTimer.current = setTimeout(() => settle(y), 150);
        }
      : undefined;
  useEffect(() => () => void (settleTimer.current && clearTimeout(settleTimer.current)), []);

  const goTo = (i: number) => {
    scrollRef.current?.scrollTo({ y: i * height, animated: true });
    setIndex(i);
  };

  // One after another: when a reel ends, the next slides up; the last one replays.
  useEventListener(player, "playToEnd", () => {
    if (index + 1 < reels.length) goTo(index + 1);
    else player.replay();
  });

  const togglePause = () => {
    if (paused) player.play();
    else player.pause();
    setPaused(!paused);
  };

  if (!current) return null;

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: colors.text }}>
        <ScrollView
          overScrollMode="never"
          ref={scrollRef}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          bounces={false}
          onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.y)}
          onScroll={onWebScroll}
          scrollEventThrottle={16}
        >
          {reels.map((r, i) => (
            <View key={r.id} style={{ width, height }}>
              {/* Only the active page carries the player; others show a still frame. */}
              {i === index ? (
                // The reel fills the screen with the framing chosen in Adjust applied.
                <View style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
                  <VideoView player={player} style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }, layoutTransform(r.layout, width, height)]} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} playsInline />
                </View>
              ) : (
                <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.text, alignItems: "center", justifyContent: "center" }]}>
                  <Ionicons name="play-circle" size={64} color="rgba(255,255,255,0.5)" />
                </View>
              )}

              {/* Tap zone: a plain Pressable on purpose — it is the video surface, not a button. */}
              <Pressable style={StyleSheet.absoluteFill} onPress={togglePause} accessibilityRole="button" accessibilityLabel={paused ? "Play" : "Pause"} />
              {i === index && paused ? (
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
                  <Ionicons name="play" size={72} color="rgba(255,255,255,0.85)" />
                </View>
              ) : null}

              {/* Caption, bottom-left */}
              <View pointerEvents="none" style={{ position: "absolute", left: 16, right: 84, bottom: insets.bottom + 24 }}>
                <View className="flex-row items-center gap-2.5 mb-3">
                  <Avatar name={mockBusiness.name} size={34} />
                  <Text className="text-white font-bold text-[14px]">{mockBusiness.name}</Text>
                  {r.sponsoredDaysLeft ? <Text className="text-white/80 text-xs">· Sponsored</Text> : null}
                </View>
                <Text className="text-white text-sm leading-5">{r.caption}</Text>
                {r.linkedVoucher ? (
                  <View className="flex-row items-center gap-1.5 mt-2 self-start rounded-full px-2.5 py-1" style={{ backgroundColor: "rgba(255,255,255,0.18)" }}>
                    <Ionicons name="gift-outline" size={13} color={colors.white} />
                    <Text className="text-white text-xs font-semibold">{r.linkedVoucher}</Text>
                  </View>
                ) : null}
              </View>

              {/* Stats rail, bottom-right */}
              <View pointerEvents="none" style={{ position: "absolute", right: 14, bottom: insets.bottom + 28, alignItems: "center", gap: 18 }}>
                <Rail icon="eye-outline" value={r.views} />
                <Rail icon="heart-outline" value={r.likes} />
                <Rail icon="bookmark-outline" value={r.saves} />
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Close, position, share and the menu, over everything */}
        <View style={{ position: "absolute", top: insets.top + 8, left: 8, right: 8, flexDirection: "row", alignItems: "center" }}>
          <Button variant="ghost" size="icon" className="w-11 h-11 active:bg-white/15" onPress={onClose} accessibilityLabel="Close">
            <Ionicons name="close" size={28} color={colors.white} />
          </Button>
          <Text className="text-white/85 text-xs font-semibold flex-1 text-center">
            {index + 1} / {reels.length}
          </Text>
          {onShare ? (
            <Button variant="ghost" size="icon" className="w-11 h-11 active:bg-white/15" onPress={() => onShare(current)} accessibilityLabel="Share reel">
              <Ionicons name="share-outline" size={24} color={colors.white} />
            </Button>
          ) : null}
          {onMenu ? (
            <Button
              variant="ghost"
              size="icon"
              className="w-11 h-11 active:bg-white/15"
              onPress={() => {
                player.pause();
                setPaused(true);
                onMenu(current);
              }}
              accessibilityLabel="More options"
            >
              <Ionicons name="ellipsis-horizontal" size={24} color={colors.white} />
            </Button>
          ) : null}
        </View>
        {children}
      </View>
    </Modal>
  );
}

function Rail({ icon, value }: { icon: React.ComponentProps<typeof Ionicons>["name"]; value: number }) {
  return (
    <View style={{ alignItems: "center", gap: 3 }}>
      <Ionicons name={icon} size={28} color={colors.white} />
      <Text className="text-white text-xs font-semibold">{compact(value)}</Text>
    </View>
  );
}
