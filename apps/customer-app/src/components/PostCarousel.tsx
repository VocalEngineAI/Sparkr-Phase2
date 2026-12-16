import React, { useRef, useState } from "react";
import { ScrollView, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from "react-native";
import type { PlacePost } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, compact, Dots, GUTTER, Icon, Text } from "@sparkr/ui/components/kit";
import { ScrimPhoto } from "./Photo";

// A business's posts on its profile as a carousel: one photo post per slide, swiped or browsed
// with the ‹ › buttons over its edges (each hides at its end), dots under it. A tap opens the
// post. Slides are the page's content width, so it snaps a whole post at a time.

const GAP = 12;

export function PostCarousel({ posts, onOpen }: { posts: PlacePost[]; onOpen: (p: PlacePost) => void }) {
  const { width } = useWindowDimensions();
  const slide = width - GUTTER * 2;
  const scroll = useRef<ScrollViewInstance>(null);
  const [at, setAt] = useState(0);
  const go = (i: number) => {
    const next = Math.max(0, Math.min(posts.length - 1, i));
    setAt(next);
    scroll.current?.scrollTo({ x: next * (slide + GAP), animated: true });
  };
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => setAt(Math.round(e.nativeEvent.contentOffset.x / (slide + GAP)));
  return (
    <View>
      <View>
        <ScrollView
          ref={scroll}
          horizontal
          overScrollMode="never"
          alwaysBounceHorizontal={false}
          showsHorizontalScrollIndicator={false}
          snapToInterval={slide + GAP}
          decelerationRate="fast"
          onMomentumScrollEnd={onEnd}
          // Web has no momentum event, so it settles the index from the scroll itself.
          onScroll={onEnd}
          scrollEventThrottle={64}
          style={{ marginHorizontal: -GUTTER }}
          contentContainerStyle={{ paddingHorizontal: GUTTER, gap: GAP }}
        >
          {posts.map((p) => (
            <View key={p.id} style={[shadows.card, { width: slide, borderRadius: 22 }]}>
              <Button variant="ghost" className="h-auto p-0 rounded-[22px] overflow-hidden active:opacity-90 hover:bg-transparent" onPress={() => onOpen(p)} accessibilityLabel={p.caption}>
                <ScrimPhoto uri={p.image} from={0.5} style={{ width: slide, height: Math.round(slide * 0.8) }}>
                  {p.kind === "video" ? (
                    <View pointerEvents="none" className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 items-center justify-center">
                      <Icon name="play" size={15} color={colors.white} />
                    </View>
                  ) : null}
                  <View pointerEvents="none" className="absolute left-4 right-4 bottom-4">
                    <Text className="text-[15px] font-semibold text-white leading-5" numberOfLines={2}>
                      {p.caption}
                    </Text>
                    <View className="flex-row items-center gap-3 mt-1.5">
                      <View className="flex-row items-center gap-1">
                        <Icon name="heart" size={13} color={colors.white} />
                        <Text className="text-xs font-bold text-white">{compact(p.likes)}</Text>
                      </View>
                      <Text className="text-xs text-white/80">{p.time}</Text>
                    </View>
                  </View>
                </ScrimPhoto>
              </Button>
            </View>
          ))}
        </ScrollView>
        {posts.length > 1 ? (
          <>
            {at > 0 ? <Arrow side="left" onPress={() => go(at - 1)} /> : null}
            {at < posts.length - 1 ? <Arrow side="right" onPress={() => go(at + 1)} /> : null}
          </>
        ) : null}
      </View>
      {posts.length > 1 ? (
        <View className="items-center mt-3">
          <Dots count={posts.length} index={at} />
        </View>
      ) : null}
    </View>
  );
}

function Arrow({ side, onPress }: { side: "left" | "right"; onPress: () => void }) {
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", top: 0, bottom: 0, justifyContent: "center", [side]: 10 }}>
      <Button
        variant="ghost"
        size="icon"
        className="w-10 h-10 rounded-full active:opacity-80"
        // A solid white disc so the arrow reads over any photo.
        style={[shadows.card, { backgroundColor: colors.white }]}
        onPress={onPress}
        accessibilityLabel={side === "left" ? "Previous post" : "Next post"}
      >
        <Icon name={side === "left" ? "chevron-back" : "chevron-forward"} size={20} color={colors.text} />
      </Button>
    </View>
  );
}
