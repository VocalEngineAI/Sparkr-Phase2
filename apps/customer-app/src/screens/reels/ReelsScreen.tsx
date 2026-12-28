import React, { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Modal, Pressable, RefreshControl, useWindowDimensions, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useIsFocused } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, ReduceMotion, SlideInLeft, SlideInRight, SlideOutLeft, SlideOutRight } from "react-native-reanimated";
import type { Place, PlacePost, PlaceVoucher } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, EmptyState, GUTTER, Icon, Screen } from "@sparkr/ui/components/kit";
import { Input } from "@sparkr/ui/components/ui/input";
import { EmbeddedReel } from "../../components/EmbeddedReel";
import { PostGridCard } from "../../components/PostGridCard";
import { Reel } from "../../components/Reel";
import { SlidingTabs } from "../../components/SlidingTabs";
import { VoucherSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { distanceMi } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// The Reels tab: every business's posts (Feature 8), split by the switch at the top.
// Reels: video posts play embedded in the feed, one card at a time, with their own transport
// chrome (10s skip, scrubber); an expand button on each card opens the same clip full screen,
// Instagram style, for anyone who wants that instead. Scrolling up moves to the next reel.
// Posts: the photo posts as a two-column discover grid.
// Both share one bar under the Reels/Posts switch: search, the Discover / Members / Nearby
// filter and notifications — Discover is every business, Members only the ones the customer
// has joined, Nearby sorts by distance; Discover also guarantees a sponsored card somewhere in
// the first four. No comments: Sparkr has none.

type Mode = "reels" | "posts";
type PostFilter = "discover" | "members" | "nearby";

const MODES = [
  ["reels", "Reels"],
  ["posts", "Posts"],
] as const;

const FILTERS = [
  ["discover", "Discover"],
  ["members", "Members"],
  ["nearby", "Nearby"],
] as const;

const EASE = Easing.inOut(Easing.cubic);
const GRID_GAP = 14;

/** Followed businesses first, sponsored next, then the rest, as posted. */
function feedOrder(posts: PlacePost[], following: string[]) {
  return [...posts].sort(
    (a, b) => Number(following.includes(b.placeId)) - Number(following.includes(a.placeId)) || Number(!!b.sponsored) - Number(!!a.sponsored)
  );
}

/** Discover / Members / Nearby, then (Discover only) a sponsored item somewhere in the first
 * four — `slot` is picked once per mount/refresh by the caller so it doesn't reshuffle on
 * every render. */
function applyFilter(list: PlacePost[], filter: PostFilter, memberIds: Set<string>, placeOf: (id: string) => Place, slot: number) {
  let base = list;
  if (filter === "members") base = base.filter((p) => memberIds.has(p.placeId));
  else if (filter === "nearby") base = [...base].sort((a, b) => distanceMi(placeOf(a.placeId)) - distanceMi(placeOf(b.placeId)));
  if (filter !== "discover") return base;
  const sponsoredIdx = base.findIndex((p) => p.sponsored);
  if (sponsoredIdx < 0) return base;
  const rest = base.filter((_, i) => i !== sponsoredIdx);
  const at = Math.min(slot, rest.length);
  return [...rest.slice(0, at), base[sponsoredIdx], ...rest.slice(at)];
}

export default function ReelsScreen() {
  const nav = useAppNavigation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const focused = useIsFocused();
  const { posts, following, memberships, placeOf, vouchersOnSale } = useCustomer();
  const [mode, setMode] = useState<Mode>("reels");
  // Which way the incoming mode should slide in from: 1 = Posts is to the right of Reels.
  const [dir, setDir] = useState<1 | -1>(1);
  const [filter, setFilter] = useState<PostFilter>("discover");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [voucher, setVoucher] = useState<PlaceVoucher | null>(null);
  const [fullscreen, setFullscreen] = useState<PlacePost | null>(null);
  const [reelSlot] = useState(() => Math.floor(Math.random() * 4));
  const [gridSlot] = useState(() => Math.floor(Math.random() * 4));
  const [refreshing, setRefreshing] = useState(false);

  const memberIds = useMemo(() => new Set(memberships.map((m) => m.placeId)), [memberships]);
  // Order is fixed when the tab opens, so following someone doesn't reshuffle the reel you're on.
  const ordered = useMemo(() => feedOrder(posts, following), [posts, following]);
  const q = query.trim().toLowerCase();
  const matches = (p: PlacePost) => !q || p.caption.toLowerCase().includes(q) || placeOf(p.placeId).name.toLowerCase().includes(q);

  const reels = useMemo(
    () => applyFilter(ordered.filter((p) => p.kind === "video" && p.video && matches(p)), filter, memberIds, placeOf, reelSlot),
    [ordered, filter, memberIds, placeOf, reelSlot, q]
  );
  const photos = useMemo(
    () => applyFilter(ordered.filter((p) => p.kind === "photo" && matches(p)), filter, memberIds, placeOf, gridSlot),
    [ordered, filter, memberIds, placeOf, gridSlot, q]
  );

  // One reel fills the page at a time, like the original full-screen feed — swiping up moves
  // to the next, just in the embedded card rather than true device-edge video.
  const [reelIndex, setReelIndex] = useState(0);
  const [reelAreaHeight, setReelAreaHeight] = useState(0);
  const reelList = useRef<FlatList<PlacePost>>(null);
  // Changing the filter or search reshuffles the list under the reel on screen, so it jumps
  // back to the top rather than landing on whatever now sits at the old scroll position.
  useEffect(() => {
    setReelIndex(0);
    reelList.current?.scrollToOffset({ offset: 0, animated: false });
  }, [filter, q]);

  const openPlace = (placeId: string) => nav.navigate("Place", { placeId });
  const openVoucher = (id: string) => setVoucher(vouchersOnSale.find((v) => v.id === id) ?? null);
  const switchMode = (m: Mode) => {
    setDir(m === "posts" ? 1 : -1);
    setMode(m);
  };
  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 700);
  };

  // The Reels / Posts switch, then one bar shared by both: search, the Discover / Members /
  // Nearby filter and notifications.
  const header = (
    <View>
      <View className="flex-row items-center justify-center px-5 pt-1">
        <View className="w-56">
          <SlidingTabs options={MODES} value={mode} onChange={switchMode} />
        </View>
      </View>
      <View className="flex-row items-center gap-2 px-5 pt-2.5 pb-1">
        <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full active:bg-muted" onPress={() => setSearchOpen((o) => !o)} accessibilityLabel="Search">
          <Icon name="search" size={20} color={colors.text} />
        </Button>
        <View className="flex-1">
          <SlidingTabs options={FILTERS} value={filter} onChange={setFilter} />
        </View>
        <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full active:bg-muted" onPress={() => nav.navigate("Notifications")} accessibilityLabel="Notifications">
          <Icon name="notifications-outline" size={20} color={colors.text} />
        </Button>
        <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full active:bg-muted" onPress={() => nav.navigate("SavedPosts")} accessibilityLabel="Saved">
          <Icon name="bookmark-outline" size={20} color={colors.text} />
        </Button>
      </View>
      {searchOpen ? (
        <View className="px-5 pb-2.5">
          <View className="flex-row items-center bg-muted rounded-full pl-4 pr-1" style={{ height: 42 }}>
            <Icon name="search" size={16} color={colors.text} />
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder={mode === "reels" ? "Search reels" : "Search posts"}
              className="flex-1 h-9 px-2.5 py-0 bg-transparent border-transparent text-sm"
              autoFocus
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel={mode === "reels" ? "Search reels" : "Search posts"}
            />
            {query ? (
              <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full" onPress={() => setQuery("")} accessibilityLabel="Clear search">
                <Icon name="close-circle" size={16} color={colors.textMuted} />
              </Button>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );

  const colWidth = (width - GUTTER * 2 - GRID_GAP) / 2;

  return (
    <View className="flex-1">
      <Animated.View
        key={mode}
        style={{ flex: 1 }}
        entering={(dir === 1 ? SlideInRight : SlideInLeft).duration(420).easing(EASE).reduceMotion(ReduceMotion.System)}
        exiting={(dir === 1 ? SlideOutLeft : SlideOutRight).duration(380).easing(EASE).reduceMotion(ReduceMotion.System)}
      >
        {mode === "posts" ? (
          <Screen
            flat
            hub
            sticky
            bandContent={header}
            overlap={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primaryDeep} />}
          >
            {photos.length ? (
              <View className="flex-row flex-wrap" style={{ gap: GRID_GAP }}>
                {photos.map((p) => (
                  <PostGridCard key={p.id} post={p} width={colWidth} onPress={(id) => nav.navigate("Post", { postId: id })} onOpenPlace={openPlace} onOpenVoucher={openVoucher} />
                ))}
              </View>
            ) : (
              <EmptyState icon="images-outline" title="No posts match" detail={q ? `Nothing found for "${query.trim()}".` : "Nothing here yet from this filter."} />
            )}
          </Screen>
        ) : (
          <View className="flex-1" style={{ backgroundColor: colors.paper }}>
            <StatusBar style="dark" />
            <View style={{ paddingTop: insets.top }}>{header}</View>
            {reels.length ? (
              <View className="flex-1" onLayout={(e) => setReelAreaHeight(e.nativeEvent.layout.height)}>
                {reelAreaHeight ? (
                  <FlatList
                    ref={reelList}
                    data={reels}
                    keyExtractor={(p) => p.id}
                    renderItem={({ item }) => (
                      <View style={{ height: reelAreaHeight }} className="px-5 py-3">
                        <EmbeddedReel
                          post={item}
                          active={focused && !fullscreen && reels[reelIndex]?.id === item.id}
                          onOpenPlace={openPlace}
                          onOpenVoucher={openVoucher}
                          onExpand={() => setFullscreen(item)}
                        />
                      </View>
                    )}
                    pagingEnabled
                    snapToInterval={reelAreaHeight}
                    decelerationRate="fast"
                    disableIntervalMomentum
                    getItemLayout={(_, i) => ({ length: reelAreaHeight, offset: reelAreaHeight * i, index: i })}
                    onScroll={(e) => {
                      const i = Math.round(e.nativeEvent.contentOffset.y / reelAreaHeight);
                      if (i !== reelIndex) setReelIndex(i);
                    }}
                    scrollEventThrottle={16}
                    showsVerticalScrollIndicator={false}
                    overScrollMode="never"
                    bounces={false}
                  />
                ) : null}
              </View>
            ) : (
              <EmptyState icon="film-outline" title="No reels match" detail={q ? `Nothing found for "${query.trim()}".` : "Nothing here yet from this filter."} />
            )}
          </View>
        )}
      </Animated.View>

      <VoucherSheet voucher={voucher} onClose={() => setVoucher(null)} onBought={(id) => nav.navigate("Voucher", { voucherId: id })} />

      {fullscreen ? (
        <Modal visible animationType="fade" statusBarTranslucent onRequestClose={() => setFullscreen(null)}>
          <StatusBar style="light" />
          <View style={{ flex: 1, backgroundColor: colors.text }}>
            <FullscreenLayer post={fullscreen} active={focused} onOpenPlace={openPlace} onOpenVoucher={openVoucher} onClose={() => setFullscreen(null)} />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

/** The existing full-screen Reel player, opened from an embedded card's expand button; a
 * collapse button over it hands control back to the feed. */
function FullscreenLayer({
  post,
  active,
  onOpenPlace,
  onOpenVoucher,
  onClose,
}: {
  post: PlacePost;
  active: boolean;
  onOpenPlace: (id: string) => void;
  onOpenVoucher: (id: string) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <View style={{ flex: 1 }}>
      <Reel post={post} height={height} active={active} onOpenPlace={onOpenPlace} onOpenVoucher={onOpenVoucher} />
      <Pressable
        onPress={onClose}
        accessibilityLabel="Collapse"
        style={{ position: "absolute", top: insets.top + 8, left: 8, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.35)" }}
      >
        <Icon name="contract-outline" size={22} color={colors.white} />
      </Pressable>
    </View>
  );
}
