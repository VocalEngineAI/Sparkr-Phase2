import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image, ScrollView, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from "react-native";
import { mockAnnouncements, type Announcement, type AnnouncementAudience } from "@sparkr/shared";
import { shadows } from "@sparkr/ui";
import { Dots, GUTTER } from "@sparkr/ui/components/kit";

// Sparkr's own announcements (Feature 24), posted from the admin panel: a plain rounded photo
// banner at the top of the business and influencer dashboards. Each dashboard's board is
// controlled separately (an announcement targets one audience) and only appears while at
// least one is actually live for it — nothing live and the board disappears entirely rather
// than leaving an empty band. Switches from one live announcement to the next on a timer, with
// dots marking which is showing, same as the customer app's carousel.

const BANNER_ASPECT = 1920 / 980;
const HEIGHT_RATIO = 1 / BANNER_ASPECT;
const INTERVAL_MS = 5000;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function isLive(a: Announcement, audience: AnnouncementAudience, today: string) {
  return a.active && a.audiences.includes(audience) && a.start <= today && (!a.end || today <= a.end);
}

export function AnnouncementBanner({ audience }: { audience: AnnouncementAudience }) {
  const { width } = useWindowDimensions();
  const slide = width - GUTTER * 2;
  const height = Math.round(slide * HEIGHT_RATIO);
  const live = useMemo(() => mockAnnouncements.filter((a) => isLive(a, audience, todayIso())), [audience]);
  const slides = useMemo(() => live.map((a) => a.image).filter((image): image is string => !!image), [live]);

  const scroll = useRef<ScrollViewInstance>(null);
  const [at, setAt] = useState(0);
  const paused = useRef(false);

  useEffect(() => {
    if (slides.length < 2) return;
    const id = setInterval(() => {
      if (paused.current) return;
      const next = (at + 1) % slides.length;
      scroll.current?.scrollTo({ x: next * slide, animated: true });
      setAt(next);
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, [slides.length, at, slide]);

  if (!slides.length) return null;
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
          {slides.map((uri, i) => (
            <Image key={i} source={{ uri }} style={{ width: slide, height }} resizeMode="cover" accessibilityLabel="Sparkr announcement" />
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
