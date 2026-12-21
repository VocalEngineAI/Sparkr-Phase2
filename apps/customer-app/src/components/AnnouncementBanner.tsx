import React, { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { mockAnnouncements, type Announcement } from "@sparkr/shared";
import { shadows } from "@sparkr/ui";
import { Dots, GUTTER, Text, type IconName } from "@sparkr/ui/components/kit";
import { ABS, Photo } from "./Photo";
import { todayIso } from "../lib/format";

// Sparkr's own announcements (Feature 24), at the top of Discover: the proposal's "announcement
// carousel", posted from the admin panel — now the admin's own photo (`Announcement.image`), a
// hosted stock photo until a real upload pipeline exists, with a Shein/Temu-style dark-to-clear
// scrim over the left side carrying the text. No photo on the record falls back to `Photo`'s own
// brand gradient + glyph, the same as everywhere else a picture can be missing. It's a rounded
// card within the page's own gutter, switching from one announcement to the next on a timer
// (not a continuously drifting strip), with dots marking which one is showing; a swipe moves it
// on its own.

const TAGS: { tag: string; icon: IconName }[] = [
  { tag: "SPARKR NEWS", icon: "megaphone-outline" },
  { tag: "JUST DROPPED", icon: "sparkles-outline" },
  { tag: "DON'T MISS IT", icon: "gift-outline" },
];

const HEIGHT = 190;
const INTERVAL_MS = 5000;
// Dark-to-clear, left to right: the text sits on the dark end, the photo still shows past it.
const SCRIM_H: [string, string, string] = ["rgba(22,48,74,0.78)", "rgba(22,48,74,0.3)", "rgba(22,48,74,0)"];

function isLive(a: Announcement, today: string) {
  return a.active && a.audiences.includes("customer") && a.start <= today && (!a.end || today <= a.end);
}

function Card({ a, slide, tag, icon }: { a: Announcement; slide: number; tag: string; icon: IconName }) {
  return (
    <View style={{ width: slide, height: HEIGHT }}>
      <Photo uri={a.image} fill icon={icon} />
      <LinearGradient colors={SCRIM_H} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={ABS} />
      <View className="flex-1 justify-center pl-5" style={{ maxWidth: Math.round(slide * 0.72) }}>
        <View className="self-start rounded-full px-2.5 py-1" style={{ backgroundColor: "rgba(255,255,255,0.22)" }}>
          <Text className="text-[10px] font-extrabold tracking-[1.5px] text-white">{tag}</Text>
        </View>
        <Text className="text-[19px] font-extrabold text-white mt-2 leading-[24px]" numberOfLines={1}>
          {a.title}
        </Text>
        <Text className="text-[13px] text-white/90 mt-1 leading-[18px]" numberOfLines={2}>
          {a.body}
        </Text>
      </View>
    </View>
  );
}

export function AnnouncementBanner() {
  const { width } = useWindowDimensions();
  const slide = width - GUTTER * 2;
  const items = useMemo(() => mockAnnouncements.filter((a) => isLive(a, todayIso())), []);

  const scroll = useRef<ScrollViewInstance>(null);
  const [at, setAt] = useState(0);
  const paused = useRef(false);

  useEffect(() => {
    if (items.length < 2) return;
    const id = setInterval(() => {
      if (paused.current) return;
      const next = (at + 1) % items.length;
      scroll.current?.scrollTo({ x: next * slide, animated: true });
      setAt(next);
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, [at, items.length, slide]);

  if (!items.length) return null;
  const onSettle = (e: NativeSyntheticEvent<NativeScrollEvent>) => setAt(Math.round(e.nativeEvent.contentOffset.x / slide));

  return (
    <View>
      <View style={[shadows.card, { width: slide, height: HEIGHT, borderRadius: 24, overflow: "hidden" }]}>
        <ScrollView
          ref={scroll}
          horizontal
          overScrollMode="never"
          alwaysBounceHorizontal={false}
          showsHorizontalScrollIndicator={false}
          pagingEnabled
          onScrollBeginDrag={() => (paused.current = true)}
          onMomentumScrollEnd={onSettle}
          onScroll={onSettle}
          scrollEventThrottle={64}
        >
          {items.map((a, i) => {
            const t = TAGS[i % TAGS.length];
            return <Card key={a.id} a={a} slide={slide} {...t} />;
          })}
        </ScrollView>
      </View>
      {items.length > 1 ? (
        <View className="mt-2.5">
          <Dots count={items.length} index={at} />
        </View>
      ) : null}
    </View>
  );
}
