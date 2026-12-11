import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "@sparkr/ui";
import { mockBusiness, type BusinessPost } from "@sparkr/shared";
import { Avatar, Badge, Button, Card, compact, mix, Text, TILE_TONES, toneColors } from "@sparkr/ui/components/kit";
import { samplePhoto, sampleReel } from "../../../lib/sampleMedia";
import { aspectFor, MediaFrame } from "./MediaFrame";

// One post the way it reads in a feed, always the same shape: header (avatar, name, time),
// the media, a stats row (views, likes, saves) with share, then the caption. The ⋯ menu
// holds Share and Sponsor. The Posts grid opens into a pager of these.

/** Gradient stand-in for media we can't show (no photo yet, or a video with no thumbnail). */
export function postGradient(index: number): [string, string] {
  const tone = TILE_TONES[index % TILE_TONES.length];
  const from = toneColors(tone).fg;
  const to = mix(from, toneColors(TILE_TONES[(index + 1) % TILE_TONES.length]).fg, 0.45);
  return [from, to];
}

export function PostCard({
  p,
  index,
  onMenu,
  onShare,
  onOpen,
}: {
  p: BusinessPost;
  /** Position in its list; picks the stand-in gradient. */
  index: number;
  onMenu: () => void;
  onShare: () => void;
  /** Reels: tapping the media opens the full-screen player. */
  onOpen?: () => void;
}) {
  const reel = p.kind === "video";
  const [from, to] = postGradient(index);
  const image = samplePhoto(p);
  const clip = sampleReel(p);
  const placeholder = reel ? !clip : !p.mediaUri && !image;

  return (
    <Card className="p-0 overflow-hidden">
      {/* Header */}
      <View className="flex-row items-center gap-3 px-4 pt-3 pb-3">
        <Avatar name={mockBusiness.name} size={36} />
        <View className="flex-1">
          <Text className="text-[14px] font-bold">{mockBusiness.name}</Text>
          <Text className="text-xs text-textMuted">
            {p.time}
            {p.sponsoredDaysLeft ? <Text className="text-xs text-peach font-semibold"> · Sponsored · {p.sponsoredDaysLeft}d left</Text> : null}
          </Text>
        </View>
        <Button variant="ghost" size="icon" className="w-9 h-9 -mr-2" onPress={onMenu} accessibilityLabel="Post options">
          <Ionicons name="ellipsis-horizontal" size={20} color={colors.text} />
        </Button>
      </View>

      {/* Media: square for posts, portrait for reels (tappable to play full screen) */}
      <Button
        variant="ghost"
        className="h-auto p-0 rounded-none flex-col items-stretch active:bg-transparent active:opacity-90"
        disabled={!onOpen}
        onPress={onOpen}
        accessibilityLabel={reel ? "Play reel" : undefined}
      >
        {/* Media renders through MediaFrame so the framing chosen in Adjust is what shows. Every
            card is the same size: photos fill a square, reels a 4:5 frame, whatever shape the
            original is. Sample posts use the bundled photos and clips; only media we can't show
            gets the gradient. */}
        <MediaFrame uri={p.mediaUri} image={image} clip={clip} kind={p.kind} layout={p.layout} aspect={aspectFor(p.kind)} fit="cover">
          {placeholder ? (
            <LinearGradient colors={[from, to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
          ) : null}
          <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
            {reel ? (
              <Ionicons name="play-circle" size={64} color={colors.white} />
            ) : placeholder ? (
              <Ionicons name="image-outline" size={56} color="rgba(255,255,255,0.7)" />
            ) : null}
          </View>
          {reel ? (
            <View className="absolute top-3 right-3 flex-row items-center gap-1 rounded-full px-2 py-1" style={{ backgroundColor: "rgba(31,42,72,0.45)" }}>
              <Ionicons name="videocam" size={12} color={colors.white} />
              <Text className="text-white text-[11px] font-bold">Reel</Text>
            </View>
          ) : null}
        </MediaFrame>
      </Button>

      {/* Stats row: views · likes · saves, share on the right */}
      <View className="flex-row items-center px-4 pt-3">
        <View className="flex-row items-center gap-4 flex-1">
          <Stat icon="eye-outline" value={p.views} label="views" />
          <Stat icon="heart-outline" value={p.likes} label="likes" />
          <Stat icon="bookmark-outline" value={p.saves} label="saves" />
        </View>
        <Button variant="ghost" size="icon" className="w-9 h-9 -mr-2" onPress={onShare} accessibilityLabel="Share">
          <Ionicons name="paper-plane-outline" size={21} color={colors.text} />
        </Button>
      </View>

      {/* Caption */}
      <View className="px-4 pt-1.5 pb-4">
        <Text className="text-sm leading-5">
          <Text className="text-sm font-bold">{mockBusiness.name} </Text>
          {p.caption}
        </Text>
        {p.linkedVoucher ? (
          <View className="mt-2">
            <Badge label={`Links to: ${p.linkedVoucher}`} icon="gift-outline" />
          </View>
        ) : null}
      </View>
    </Card>
  );
}

function Stat({ icon, value, label }: { icon: React.ComponentProps<typeof Ionicons>["name"]; value: number; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5" accessibilityLabel={`${value} ${label}`}>
      <Ionicons name={icon} size={20} color={colors.text} />
      <Text className="text-[13px] font-semibold">{compact(value)}</Text>
    </View>
  );
}
