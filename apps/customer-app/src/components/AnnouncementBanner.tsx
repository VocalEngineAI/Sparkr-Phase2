import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image, ScrollView, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from "react-native";
import { mockAnnouncements, type Announcement } from "@sparkr/shared";
import { shadows } from "@sparkr/ui";
import { Dots, GUTTER } from "@sparkr/ui/components/kit";
import { todayIso } from "../lib/format";

// Sparkr's own announcements (Feature 24), at the top of Discover: the proposal's "announcement
// carousel", posted from the admin panel. Shown only while something's actually live for
// customers. Each live announcement's own `image` (admin's Announcements page — "Banner photo
// URL") is the slide shown; the two ready-made graphics are only a fallback for when nothing
// live has a photo set, so the carousel never shows blank. Plain rounded cards, no text drawn
// over them, switching from one to the next on a timer with dots marking which one is showing;
// a swipe moves it on its own.

const FALLBACK_BANNERS = [require("../../assets/discover/win-free-rewards.jpg"), require("../../assets/discover/play-win-big.jpg")];
const BANNER_ASPECT = 1920 / 980;
const HEIGHT_RATIO = 1 / BANNER_ASPECT;
const INTERVAL_MS = 5000;

function isLive(a: Announcement, today: string) {
  return a.active && a.audiences.includes("customer") && a.start <= today && (!a.end || today <= a.end);
}

export function AnnouncementBanner() {
  const { width } = useWindowDimensions();
  const slide = width - GUTTER * 2;
  const height = Math.round(slide * HEIGHT_RATIO);
  const live = useMemo(() => mockAnnouncements.filter((a) => isLive(a, todayIso())), []);
  const slides = useMemo(() => {
    const photos = live.map((a) => a.image).filter((uri): uri is string => !!uri);
    return photos.length ? photos.map((uri) => ({ uri })) : FALLBACK_BANNERS;
  }, [live]);

  const scroll = useRef<ScrollViewInstance>(null);
  const [at, setAt] = useState(0);
  const paused = useRef(false);

  useEffect(() => {
    if (!live.length || slides.length < 2) return;
    const id = setInterval(() => {
      if (paused.current) return;
      const next = (at + 1) % slides.length;
      scroll.current?.scrollTo({ x: next * slide, animated: true });
      setAt(next);
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, [live.length, slides.length, at, slide]);

  if (!live.length) return null;
  const onSettle = (e: NativeSyntheticEvent<NativeScrollEvent>) => setAt(Math.round(e.nativeEvent.contentOffset.x / slide));

  return (
    <View>
      <View style={[shadows.card, { width: slide, height, borderRadius: 24, overflow: "hidden" }]}>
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
          {slides.map((source, i) => (
            <Image key={i} source={source} style={{ width: slide, height }} resizeMode="cover" accessibilityLabel="Sparkr promotion" />
          ))}
        </ScrollView>
      </View>
      {slides.length > 1 ? (
        <View className="mt-2.5">
          <Dots count={slides.length} index={at} />
        </View>
      ) : null}
    </View>
  );
}
