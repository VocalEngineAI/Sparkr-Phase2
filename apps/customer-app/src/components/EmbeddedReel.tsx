import React, { useEffect, useState } from "react";
import { Pressable, Share, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import type { PlacePost } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, compact, Icon, money, Text, type IconName } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { ABS, Photo } from "./Photo";
import { PlaceMark } from "./PlaceCards";
import { SideAction } from "./Reel";
import { placeLink } from "../lib/places";
import { useCustomer } from "../context/CustomerContext";

// One reel embedded in the Reels feed as a bounded card (not full screen): the clip in a 4:5
// frame with visible transport chrome (10s back/forward, play/pause, a scrubber), like / save /
// share down the right edge, the business + caption + voucher below that, and an expand button
// that hands the same post to the full-screen player. Only the card nearest the middle of the
// screen (`active`) plays; the rest sit paused on their cover frame.

const TOP_FADE = ["rgba(22,48,74,0.5)", "rgba(22,48,74,0)"] as [string, string];
const BOTTOM_FADE = ["rgba(22,48,74,0)", "rgba(22,48,74,0.55)", "rgba(22,48,74,0.95)"] as [string, string, string];

function fmtTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.max(0, Math.floor(s % 60));
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function TransportButton({ icon, size = 44, badge, label, onPress }: { icon: IconName; size?: number; badge?: string; label: string; onPress: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="rounded-full active:bg-white/15"
      style={{ width: size, height: size, backgroundColor: "rgba(0,0,0,0.35)" }}
      onPress={onPress}
      accessibilityLabel={label}
    >
      <Icon name={icon} size={Math.round(size * 0.42)} color={colors.white} />
      {badge ? (
        <Text className="absolute text-[9px] font-extrabold text-white" style={{ bottom: Math.round(size * 0.14) }}>
          {badge}
        </Text>
      ) : null}
    </Button>
  );
}

export function EmbeddedReel({
  post,
  active,
  onOpenPlace,
  onOpenVoucher,
  onExpand,
}: {
  post: PlacePost;
  /** On screen, near the middle of the list: the only card that plays. */
  active: boolean;
  onOpenPlace: (id: string) => void;
  onOpenVoucher: (id: string) => void;
  onExpand: () => void;
}) {
  const { placeOf, likedPosts, toggleLike, savedPosts, toggleSavePost, vouchersOnSale } = useCustomer();
  const toast = useToast();
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const place = placeOf(post.placeId);
  const liked = likedPosts.includes(post.id);
  const saved = savedPosts.includes(post.id);
  const voucher = post.voucherId ? vouchersOnSale.find((v) => v.id === post.voucherId) : undefined;

  const player = useVideoPlayer(post.video ?? null, (p) => {
    p.loop = true;
  });

  useEffect(() => {
    if (active && !paused) player.play();
    else player.pause();
    if (!active) {
      player.currentTime = 0;
      setPaused(false);
      setProgress(0);
    }
  }, [active, paused, player]);

  useEffect(() => {
    setDuration(player.duration || 0);
  }, [player, active]);

  useEventListener(player, "timeUpdate", ({ currentTime }) => setProgress(currentTime));

  const seek = (delta: number) => {
    const at = player.currentTime ?? 0;
    player.currentTime = Math.max(0, duration ? Math.min(duration, at + delta) : at + delta);
  };

  const pct = duration ? Math.min(1, progress / duration) : 0;

  return (
    <View className="rounded-3xl overflow-hidden" style={{ aspectRatio: 4 / 5, backgroundColor: colors.text }}>
      <Photo uri={post.image} fill />
      {post.video ? <VideoView player={player} style={ABS} contentFit="cover" nativeControls={false} /> : null}
      <LinearGradient colors={TOP_FADE} style={[ABS, { bottom: undefined, height: 90 }]} pointerEvents="none" />
      <LinearGradient colors={BOTTOM_FADE} style={[ABS, { top: "50%" }]} pointerEvents="none" />

      {/* Raw Pressable on purpose: the whole clip is the tap-to-pause surface, with no look of its own. */}
      <Pressable style={ABS} onPress={() => setPaused((p) => !p)} accessibilityLabel={paused ? "Play" : "Pause"} />

      <View pointerEvents="box-none" className="absolute left-0 right-0 flex-row items-center justify-center gap-7" style={{ top: "40%" }}>
        <TransportButton icon="play-back" badge="10" label="Back 10 seconds" onPress={() => seek(-10)} />
        <TransportButton icon={paused ? "play" : "pause"} size={60} label={paused ? "Play" : "Pause"} onPress={() => setPaused((p) => !p)} />
        <TransportButton icon="play-forward" badge="10" label="Forward 10 seconds" onPress={() => seek(10)} />
      </View>

      <Button variant="ghost" size="icon" className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full active:bg-white/15" onPress={onExpand} accessibilityLabel="Full-screen playback">
        <Icon name="expand-outline" size={18} color={colors.white} />
      </Button>

      <View className="absolute right-3 items-center gap-3" style={{ bottom: 52 }}>
        <SideAction icon={liked ? "heart" : "heart-outline"} color={liked ? colors.cherry : colors.white} label={liked ? "Unlike" : "Like"} count={compact(post.likes + (liked ? 1 : 0))} onPress={() => toggleLike(post.id)} />
        <SideAction icon={saved ? "bookmark" : "bookmark-outline"} label={saved ? "Unsave" : "Save"} onPress={() => toast.success(toggleSavePost(post.id) ? "Reel saved" : "Removed from saved")} />
        <SideAction icon="paper-plane-outline" label="Share" onPress={() => Share.share({ message: `${place.name}: ${post.caption} ${placeLink(place)}` })} />
      </View>

      <View className="absolute left-4" style={{ right: 64, bottom: 40 }}>
        <Button variant="ghost" className="h-auto p-0 flex-row items-center gap-2.5 self-start active:opacity-80 active:bg-transparent" onPress={() => onOpenPlace(place.id)} accessibilityLabel={place.name}>
          <PlaceMark place={place} size={30} />
          <Text className="font-bold text-sm text-white" numberOfLines={1}>
            {place.name}
          </Text>
        </Button>
        <Text className="text-[13px] leading-5 text-white mt-1.5" numberOfLines={3}>
          {post.caption}
        </Text>
        {voucher ? (
          <Button size="sm" className="self-start mt-2.5" onPress={() => onOpenVoucher(voucher.id)}>
            <Icon name="pricetag-outline" size={14} color={colors.onPrimary} />
            <Text>
              {voucher.title} · {voucher.price ? money(voucher.price) : "Free"}
            </Text>
          </Button>
        ) : null}
      </View>

      <View className="absolute left-4 right-4 flex-row items-center gap-2" style={{ bottom: 12 }}>
        <Text className="text-[11px] text-white/80" style={{ width: 36 }}>
          {fmtTime(progress)}
        </Text>
        <View className="flex-1 h-1 rounded-full bg-white/25 overflow-hidden">
          <View style={{ width: `${pct * 100}%`, height: "100%", backgroundColor: colors.white }} />
        </View>
        <Text className="text-[11px] text-white/80 text-right" style={{ width: 36 }}>
          -{fmtTime(Math.max(0, duration - progress))}
        </Text>
      </View>
    </View>
  );
}
