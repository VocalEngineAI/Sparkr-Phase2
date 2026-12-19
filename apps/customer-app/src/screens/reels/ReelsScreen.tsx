import React, { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, PanResponder, Pressable, Share, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer, VideoView } from "expo-video";
import { useIsFocused } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  Easing,
  ReduceMotion,
  SlideInLeft,
  SlideInRight,
  SlideOutLeft,
  SlideOutRight,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import type { PlacePost, PlaceVoucher } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Badge, Button, compact, EmptyState, Icon, money, Screen, Segmented, Text, type IconName } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { ABS, Photo } from "../../components/Photo";
import { PlaceMark } from "../../components/PlaceCards";
import { PostCard } from "../../components/PostCard";
import { VoucherSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { placeLink } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// The Reels tab: every business's posts (Feature 8), split by the switch at the top.
// Reels: the video posts, full screen like Instagram Reels. One fills the screen and plays
// on a loop, a swipe up brings the next; tap to pause, double-tap to like (a heart pops). The
// business and caption sit bottom-left, like / save / share run down the right edge, and a
// reel that sells a voucher carries it as a button.
// Posts: the photo posts as an ordinary scrolling feed of post cards.
// No comments: Sparkr has none.

type Mode = "reels" | "posts";

const MODES = [
  ["reels", "Reels"],
  ["posts", "Posts"],
] as const;

const EASE = Easing.inOut(Easing.cubic);

/** Followed businesses first, sponsored next, then the rest, as posted. */
export function feedOrder(posts: PlacePost[], following: string[]) {
  return [...posts].sort(
    (a, b) => Number(following.includes(b.placeId)) - Number(following.includes(a.placeId)) || Number(!!b.sponsored) - Number(!!a.sponsored)
  );
}

const TOP_FADE = ["rgba(22,48,74,0.55)", "rgba(22,48,74,0)"] as [string, string];
const BOTTOM_FADE = ["rgba(22,48,74,0)", "rgba(22,48,74,0.5)", "rgba(22,48,74,0.92)"] as [string, string, string];
const DOUBLE_TAP_MS = 280;

/** One icon down the right edge, with its count (if any) under it. */
function SideAction({ icon, color = colors.white, label, count, onPress }: { icon: IconName; color?: string; label: string; count?: string; onPress: () => void }) {
  return (
    <View className="items-center">
      <Button variant="ghost" size="icon" className="w-12 h-12 rounded-full active:bg-white/15" onPress={onPress} accessibilityLabel={label}>
        <Icon name={icon} size={30} color={color} />
      </Button>
      {count ? <Text className="text-xs font-bold text-white -mt-1">{count}</Text> : null}
    </View>
  );
}

/** The big heart that pops in the middle on a double-tap. `burst` counts the taps. */
function HeartBurst({ burst }: { burst: number }) {
  const reduce = useReducedMotion();
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);
  useEffect(() => {
    if (!burst) return;
    if (reduce) {
      scale.value = 1;
      opacity.value = withSequence(withTiming(1, { duration: 0 }), withDelay(500, withTiming(0, { duration: 150 })));
      return;
    }
    scale.value = withSequence(withTiming(0.4, { duration: 0 }), withSpring(1.1, { damping: 7, stiffness: 260 }), withDelay(250, withTiming(1.4, { duration: 200 })));
    opacity.value = withSequence(withTiming(1, { duration: 80 }), withDelay(450, withTiming(0, { duration: 200 })));
  }, [burst]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));
  return (
    <View pointerEvents="none" style={[ABS, { alignItems: "center", justifyContent: "center" }]}>
      <Animated.View style={style}>
        <Icon name="heart" size={110} color={colors.white} />
      </Animated.View>
    </View>
  );
}

function Reel({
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
  const [more, setMore] = useState(false);
  const [paused, setPaused] = useState(false);
  const [burst, setBurst] = useState(0);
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
      if (!liked) toggleLike(post.id);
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

      <View className="absolute right-2 bottom-6 items-center gap-3">
        <SideAction icon={liked ? "heart" : "heart-outline"} color={liked ? colors.coral : colors.white} label={liked ? "Unlike" : "Like"} count={compact(post.likes + (liked ? 1 : 0))} onPress={() => toggleLike(post.id)} />
        <SideAction
          icon={saved ? "bookmark" : "bookmark-outline"}
          label={saved ? "Unsave" : "Save"}
          onPress={() => toast.success(toggleSavePost(post.id) ? "Reel saved" : "Removed from saved")}
        />
        <SideAction icon="paper-plane-outline" label="Share" onPress={() => Share.share({ message: `${place.name}: ${post.caption} ${placeLink(place)}` })} />
      </View>

      <View className="absolute left-4 bottom-6" style={{ right: 72 }}>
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
        <View className="flex-row items-center gap-2 mt-2">
          <Text className="text-xs text-white/75">{post.time}</Text>
          {post.sponsored ? <Badge label="Sponsored" tone="accent" /> : null}
        </View>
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

export default function ReelsScreen() {
  const nav = useAppNavigation();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { posts, following, vouchersOnSale } = useCustomer();
  const [mode, setMode] = useState<Mode>("reels");
  // Which way the incoming mode should slide in from: 1 = Posts is to the right of Reels.
  const [dir, setDir] = useState<1 | -1>(1);
  // Order is fixed when the tab opens, so following someone doesn't reshuffle the reel you're on.
  const ordered = useMemo(() => feedOrder(posts, following), [posts]);
  const reels = ordered.filter((p) => p.kind === "video" && p.video);
  const photos = ordered.filter((p) => p.kind === "photo");
  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(0);
  const [voucher, setVoucher] = useState<PlaceVoucher | null>(null);

  const openPlace = (placeId: string) => nav.navigate("Place", { placeId });
  const openVoucher = (id: string) => setVoucher(vouchersOnSale.find((v) => v.id === id) ?? null);
  const switchMode = (m: Mode) => {
    setDir(m === "posts" ? 1 : -1);
    setMode(m);
    setIndex(0); // the reel list remounts at the top
  };
  const toggle = <Segmented options={MODES} value={mode} onChange={switchMode} className="w-56 self-center" />;

  // A horizontal swipe anywhere switches modes too, same as tapping the toggle — left to
  // Posts, right back to Reels. Only takes over from the vertical scroll/paging once a drag is
  // clearly more sideways than up/down, so it doesn't eat normal scrolling or reel paging.
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderRelease: (_, g) => {
        if (g.dx <= -60 && modeRef.current === "reels") switchMode("posts");
        else if (g.dx >= 60 && modeRef.current === "posts") switchMode("reels");
      },
    })
  ).current;

  return (
    <View className="flex-1" {...swipe.panHandlers}>
      <Animated.View
        key={mode}
        style={{ flex: 1 }}
        entering={(dir === 1 ? SlideInRight : SlideInLeft).duration(420).easing(EASE).reduceMotion(ReduceMotion.System)}
        exiting={(dir === 1 ? SlideOutLeft : SlideOutRight).duration(380).easing(EASE).reduceMotion(ReduceMotion.System)}
      >
      {mode === "posts" ? (
        <Screen flat hub sticky bandContent={toggle} overlap={false}>
          {photos.length ? (
            <View className="gap-4">
              {photos.map((p) => (
                <PostCard key={p.id} post={p} onOpenPlace={openPlace} onOpenVoucher={openVoucher} />
              ))}
            </View>
          ) : (
            <EmptyState icon="images-outline" title="No posts yet" />
          )}
        </Screen>
      ) : (
        <View className="flex-1" style={{ backgroundColor: colors.text }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
          <StatusBar style="light" />
          {height ? (
            <FlatList
              data={reels}
              keyExtractor={(p) => p.id}
              renderItem={({ item, index: i }) => <Reel post={item} height={height} active={focused && i === index} onOpenPlace={openPlace} onOpenVoucher={openVoucher} />}
              extraData={`${index}|${focused}`}
              onScroll={(e) => {
                const i = Math.round(e.nativeEvent.contentOffset.y / height);
                if (i !== index) setIndex(i);
              }}
              scrollEventThrottle={16}
              pagingEnabled
              snapToInterval={height}
              snapToAlignment="start"
              decelerationRate="fast"
              disableIntervalMomentum
              getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
              windowSize={3}
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              bounces={false}
            />
          ) : null}
          {/* Same top offset the Posts tab's band gives this toggle (`insets.top`, no extra
              padding), so it doesn't visibly jump when switching modes. */}
          <View className="absolute left-0 right-0" style={{ top: insets.top }} pointerEvents="box-none">
            {toggle}
          </View>
        </View>
      )}
      </Animated.View>

      <VoucherSheet voucher={voucher} onClose={() => setVoucher(null)} onBought={(id) => nav.navigate("Voucher", { voucherId: id })} />
    </View>
  );
}
