import React, { useContext, useEffect, useRef, useState } from "react";
import { Pressable, Share, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useVideoPlayer, VideoView } from "expo-video";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import type { PlacePost } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Badge, BottomSpaceContext, Button, compact, Icon, money, Text, type IconName } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { HeartBurst } from "./HeartBurst";
import { ABS, Photo } from "./Photo";
import { PlaceMark } from "./PlaceCards";
import { placeLink } from "../lib/places";
import { useCustomer } from "../context/CustomerContext";

// One reel, full screen like Instagram Reels: it plays on a loop while `active`; tap to pause,
// double-tap to like (a heart pops). The business and caption sit bottom-left, like / save /
// share run down the right edge, and a reel that sells a voucher carries it as a button.
// Used by the Reels tab's feed and by PostScreen for a single saved reel.

const TOP_FADE = ["rgba(22,48,74,0.55)", "rgba(22,48,74,0)"] as [string, string];
const BOTTOM_FADE = ["rgba(22,48,74,0)", "rgba(22,48,74,0.5)", "rgba(22,48,74,0.92)"] as [string, string, string];
const DOUBLE_TAP_MS = 280;

/** One icon down the right edge, with its count (if any) under it. */
function SideAction({ icon, color = colors.white, label, count, onPress, pulse }: { icon: IconName; color?: string; label: string; count?: string; onPress: () => void; pulse?: number }) {
  // `pulse` counts likes landing: each one pops the icon once, the same pulse as a post's heart.
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (pulse && !reduce) scale.value = withSequence(withTiming(1.3, { duration: 110 }), withTiming(1, { duration: 150 }));
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <View className="items-center">
      <Button variant="ghost" size="icon" className="w-12 h-12 rounded-full active:bg-white/15" onPress={onPress} accessibilityLabel={label}>
        <Animated.View style={style}>
          <Icon name={icon} size={30} color={color} />
        </Animated.View>
      </Button>
      {count ? <Text className="text-xs font-bold text-white -mt-1">{count}</Text> : null}
    </View>
  );
}

export function Reel({
  post,
  height,
  active,
  onOpenPlace,
  onOpenVoucher,
}: {
  post: PlacePost;
  height: number;
  /** On screen, on a focused tab: the only reel that plays. */
  active: boolean;
  onOpenPlace: (id: string) => void;
  onOpenVoucher: (id: string) => void;
}) {
  const { placeOf, likedPosts, toggleLike, savedPosts, toggleSavePost, vouchersOnSale, isFollowing, toggleFollow } = useCustomer();
  const toast = useToast();
  // The tab bar overlays the reel, so its caption and actions sit above it.
  const bottomSpace = useContext(BottomSpaceContext);
  const [more, setMore] = useState(false);
  const [paused, setPaused] = useState(false);
  const [burst, setBurst] = useState(0);
  const [likePulse, setLikePulse] = useState(0);
  // A like landing (tap or double-tap) pops the side heart; taking it back doesn't.
  const likeIt = () => {
    if (!liked) setLikePulse((p) => p + 1);
    toggleLike(post.id);
  };
  const lastTap = useRef(0);
  const singleTap = useRef<ReturnType<typeof setTimeout> | null>(null);
  const place = placeOf(post.placeId);
  const liked = likedPosts.includes(post.id);
  const saved = savedPosts.includes(post.id);
  const following = isFollowing(place.id);
  const voucher = post.voucherId ? vouchersOnSale.find((v) => v.id === post.voucherId) : undefined;

  const player = useVideoPlayer(post.video ?? null, (p) => {
    p.loop = true;
  });

  // Only the reel on screen plays; scrolling away pauses it and rewinds, as on Instagram.
  useEffect(() => {
    if (active && !paused) player.play();
    else player.pause();
    if (!active) {
      player.currentTime = 0;
      setPaused(false);
    }
  }, [active, paused, player]);

  useEffect(() => () => void (singleTap.current && clearTimeout(singleTap.current)), []);

  // One tap pauses / resumes; a second tap within DOUBLE_TAP_MS turns it into a like instead.
  const onTap = () => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      if (singleTap.current) clearTimeout(singleTap.current);
      singleTap.current = null;
      if (!liked) likeIt();
      setBurst((b) => b + 1);
      return;
    }
    lastTap.current = now;
    singleTap.current = setTimeout(() => {
      singleTap.current = null;
      setPaused((p) => !p);
    }, DOUBLE_TAP_MS);
  };

  return (
    <View style={{ height, backgroundColor: colors.text }}>
      <Photo uri={post.image} fill />
      {post.video ? <VideoView player={player} style={ABS} contentFit="cover" nativeControls={false} /> : null}
      <LinearGradient colors={TOP_FADE} style={[ABS, { bottom: undefined, height: 140 }]} pointerEvents="none" />
      <LinearGradient colors={BOTTOM_FADE} style={[ABS, { top: "45%" }]} pointerEvents="none" />

      {/* Raw Pressable on purpose: the whole reel is the tap / double-tap surface, with no look of its own. */}
      <Pressable style={ABS} onPress={onTap} accessibilityLabel={paused ? "Play" : "Pause"} accessibilityHint="Double-tap to like" />

      {paused ? (
        <View pointerEvents="none" style={[ABS, { alignItems: "center", justifyContent: "center" }]}>
          <View className="w-20 h-20 rounded-full bg-black/35 items-center justify-center">
            <Icon name="play" size={40} color={colors.white} />
          </View>
        </View>
      ) : null}
      <HeartBurst burst={burst} />

      <View className="absolute right-2 items-center gap-3" style={{ bottom: 24 + bottomSpace }}>
        <SideAction icon={liked ? "heart" : "heart-outline"} color={liked ? colors.cherry : colors.white} label={liked ? "Unlike" : "Like"} count={compact(post.likes + (liked ? 1 : 0))} onPress={likeIt} pulse={likePulse} />
        <SideAction
          icon={saved ? "bookmark" : "bookmark-outline"}
          label={saved ? "Unsave" : "Save"}
          onPress={() => toast.success(toggleSavePost(post.id) ? "Reel saved" : "Removed from saved")}
        />
        <SideAction icon="paper-plane-outline" label="Share" onPress={() => Share.share({ message: `${place.name}: ${post.caption} ${placeLink(place)}` })} />
      </View>

      <View className="absolute left-4" style={{ right: 72, bottom: 24 + bottomSpace }}>
        <View className="flex-row items-center gap-2.5">
          <Button variant="ghost" className="h-auto p-0 flex-row items-center gap-2.5 shrink active:opacity-80 active:bg-transparent" onPress={() => onOpenPlace(place.id)} accessibilityLabel={place.name}>
            <PlaceMark place={place} size={36} />
            <Text className="font-bold text-[15px] text-white shrink" numberOfLines={1}>
              {place.name}
            </Text>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-3 bg-transparent border-white/80 active:bg-white/15"
            onPress={() => {
              const on = toggleFollow(place.id);
              toast.success(on ? `Following ${place.name}` : `Unfollowed ${place.name}`);
            }}
          >
            <Text className="text-white text-xs font-bold">{following ? "Following" : "Follow"}</Text>
          </Button>
        </View>
        {post.sponsored ? (
          <View className="flex-row mt-2">
            <Badge label="Sponsored" tone="accent" />
          </View>
        ) : null}
        <Text className="text-sm leading-5 text-white mt-1.5" numberOfLines={more ? undefined : 2} onPress={() => setMore((m) => !m)} suppressHighlighting>
          {post.caption}
        </Text>
        {voucher ? (
          <Button size="sm" className="self-start mt-3" onPress={() => onOpenVoucher(voucher.id)}>
            <Icon name="pricetag-outline" size={15} color={colors.onPrimary} />
            <Text>
              {voucher.title} · {voucher.price ? money(voucher.price) : "Free"}
            </Text>
          </Button>
        ) : null}
      </View>
    </View>
  );
}
