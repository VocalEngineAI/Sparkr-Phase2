import React, { useMemo, useRef, useState } from "react";
import { FlatList, PanResponder, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useIsFocused } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, ReduceMotion, SlideInLeft, SlideInRight, SlideOutLeft, SlideOutRight } from "react-native-reanimated";
import type { PlacePost, PlaceVoucher } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, EmptyState, Icon, Screen, Text } from "@sparkr/ui/components/kit";
import { PostCard } from "../../components/PostCard";
import { Reel } from "../../components/Reel";
import { SlidingTabs } from "../../components/SlidingTabs";
import { VoucherSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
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
  // The reel list ends on a "you're all caught up" slide, as Instagram's does.
  const items: (PlacePost | "end")[] = [...reels, "end"];
  const photos = ordered.filter((p) => p.kind === "photo");
  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(0);
  // On the closing slide: it's light, so the tabs and status bar switch to their dark variants.
  const atEnd = index === items.length - 1;
  const [voucher, setVoucher] = useState<PlaceVoucher | null>(null);

  const openPlace = (placeId: string) => nav.navigate("Place", { placeId });
  const openVoucher = (id: string) => setVoucher(vouchersOnSale.find((v) => v.id === id) ?? null);
  const switchMode = (m: Mode) => {
    setDir(m === "posts" ? 1 : -1);
    setMode(m);
    setIndex(0); // the reel list remounts at the top
  };
  // The Reels / Posts switch: the same underlined sliding tabs as Discover, centred; white
  // over the video, ink on the Posts page.
  const toggle = (onDark?: boolean) => (
    <View className={onDark ? "px-5 flex-row items-center justify-center" : "flex-row items-center justify-center"}>
      <View className="w-56">
        <SlidingTabs options={MODES} value={mode} onChange={switchMode} onDark={onDark} />
      </View>
      {/* Everything saved (deals and posts), from the corner. */}
      <Button
        variant="ghost"
        size="icon"
        className={onDark ? "absolute right-5 w-10 h-10 rounded-full active:bg-white/15" : "absolute right-0 w-10 h-10 rounded-full active:bg-muted"}
        onPress={() => nav.navigate("SavedPosts")}
        accessibilityLabel="Saved"
      >
        <Icon name="bookmark-outline" size={22} color={onDark ? colors.white : colors.text} />
      </Button>
    </View>
  );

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
        <Screen flat hub sticky bandContent={toggle()} overlap={false}>
          {photos.length ? (
            <>
              {/* Instagram-style feed: no cards; posts run edge to edge with a hairline between. */}
              <View className="-mx-5">
                {photos.map((p, i) => (
                  <PostCard key={p.id} post={p} feed last={i === photos.length - 1} onOpenPlace={openPlace} onOpenVoucher={openVoucher} />
                ))}
              </View>
              {/* The end of the feed, as Instagram marks it. */}
              <View className="items-center py-6 gap-2">
                <Icon name="checkmark-circle-outline" size={40} color={colors.primaryDeep} />
                <Text className="text-base font-bold">You're all caught up</Text>
                <Text className="text-sm text-textMuted text-center">You've seen every new post from Sparkr businesses.</Text>
              </View>
            </>
          ) : (
            <EmptyState icon="images-outline" title="No posts yet" />
          )}
        </Screen>
      ) : (
        <View className="flex-1" style={{ backgroundColor: colors.text }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
          <StatusBar style={atEnd ? "dark" : "light"} />
          {height ? (
            <FlatList
              data={items}
              keyExtractor={(p) => (p === "end" ? "end" : p.id)}
              renderItem={({ item, index: i }) =>
                item === "end" ? (
                  <View style={{ height, backgroundColor: colors.paper }} className="items-center justify-center px-8 gap-3">
                    <Icon name="checkmark-circle-outline" size={56} color={colors.primaryDeep} />
                    <Text className="text-xl font-bold text-text">You're all caught up</Text>
                    <Text className="text-sm text-textMuted text-center">You've seen every new reel from Sparkr businesses.</Text>
                  </View>
                ) : (
                  <Reel post={item} height={height} active={focused && i === index} onOpenPlace={openPlace} onOpenVoucher={openVoucher} />
                )
              }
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
            {toggle(!atEnd)}
          </View>
        </View>
      )}
      </Animated.View>

      <VoucherSheet voucher={voucher} onClose={() => setVoucher(null)} onBought={(id) => nav.navigate("Voucher", { voucherId: id })} />
    </View>
  );
}
