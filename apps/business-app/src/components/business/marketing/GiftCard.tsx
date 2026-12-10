import React, { useRef, useState } from "react";
import { Animated, PanResponder, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Ellipse, Path } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import type { GiftCardProduct } from "@sparkr/shared";
import { colors, radii, shadows } from "@sparkr/ui";
import { BottomSheet } from "../BottomSheet";
import { Dots, GUTTER, mix, money, Text } from "../kit";

// The business's gift cards, drawn like wrapped presents: a peach-to-coral card with a
// darker coral ribbon crossing it and a bow (SVG) where the ribbons meet, the amount
// top-right and "GIFT CARD" bottom-right. `GiftCardCarousel` pages through every amount on
// sale; holding a card and pulling it down removes it.

const RIBBON = 16;
const RIBBON_X = 0.3; // vertical ribbon, fraction of the width
const RIBBON_Y = 0.46; // horizontal ribbon, fraction of the height
const ASPECT = 1.6;
const PAGE_GAP = 12;

const washFrom = mix(colors.peach, colors.coral, 0.35);
const washTo = mix(colors.coral, colors.text, 0.12);
const ribbon = mix(colors.coral, colors.text, 0.3);
const ribbonDark = mix(colors.coral, colors.text, 0.5);
const ribbonLight = mix(colors.coral, colors.white, 0.3);

/** A satin bow: two loops with an inner sheen, two tails and a knot. 120×88 viewBox. */
function Bow({ width }: { width: number }) {
  const height = (width * 88) / 120;
  return (
    <Svg width={width} height={height} viewBox="0 0 120 88">
      {/* tails */}
      <Path d="M57 46 L38 84 L52 78 L60 54 Z" fill={ribbon} stroke={ribbonDark} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d="M63 46 L82 84 L68 78 L60 54 Z" fill={ribbon} stroke={ribbonDark} strokeWidth={1.5} strokeLinejoin="round" />
      {/* loops */}
      <Path d="M60 40 C34 4, 2 14, 10 38 C16 58, 44 58, 60 40 Z" fill={ribbon} stroke={ribbonDark} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M60 40 C86 4, 118 14, 110 38 C104 58, 76 58, 60 40 Z" fill={ribbon} stroke={ribbonDark} strokeWidth={2} strokeLinejoin="round" />
      {/* sheen inside the loops */}
      <Path d="M56 40 C40 22, 20 24, 22 36 C25 48, 44 48, 56 40 Z" fill={ribbonLight} opacity={0.55} />
      <Path d="M64 40 C80 22, 100 24, 98 36 C95 48, 76 48, 64 40 Z" fill={ribbonLight} opacity={0.55} />
      {/* knot */}
      <Ellipse cx={60} cy={40} rx={10} ry={9} fill={ribbonDark} />
      <Ellipse cx={58} cy={37} rx={4} ry={3} fill={ribbonLight} opacity={0.6} />
    </Svg>
  );
}

export function GiftCardArt({ amount, name = "Tang Sushie" }: { amount?: number; name?: string }) {
  const [w, setW] = useState(0);
  const h = w / ASPECT;
  const bowW = Math.max(72, w * 0.3);
  const bowH = (bowW * 88) / 120;
  const cx = RIBBON_X * w + RIBBON / 2;
  const cy = RIBBON_Y * h + RIBBON / 2;

  return (
    <View style={[shadows.card, { borderRadius: radii.card }]}>
      <LinearGradient
        colors={[washFrom, washTo]}
        start={{ x: 0, y: 0.2 }}
        end={{ x: 1, y: 0.8 }}
        style={{ aspectRatio: ASPECT, borderRadius: radii.card, overflow: "hidden" }}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
      >
        {/* Ribbons */}
        <View style={{ position: "absolute", top: 0, bottom: 0, left: `${RIBBON_X * 100}%`, width: RIBBON, backgroundColor: ribbon }} />
        <View style={{ position: "absolute", left: 0, right: 0, top: `${RIBBON_Y * 100}%`, height: RIBBON, backgroundColor: ribbon }} />

        {/* Bow on the crossing (positioned once the card has measured itself) */}
        {w > 0 ? (
          <View pointerEvents="none" style={{ position: "absolute", left: cx - bowW / 2, top: cy - bowH * 0.46 }}>
            <Bow width={bowW} />
          </View>
        ) : null}

        {/* Text */}
        <View className="absolute top-4 left-5">
          <Text className="text-white/90 text-[11px] font-bold tracking-[2px]">{name.toUpperCase()}</Text>
        </View>
        {amount ? (
          <View className="absolute top-3 right-5">
            <Text className="text-white text-[30px] font-extrabold leading-[36px]">{money(amount)}</Text>
          </View>
        ) : null}
        <View className="absolute bottom-4 right-5">
          <Text className="text-white text-[20px] font-extrabold tracking-[2px]">GIFT CARD</Text>
        </View>
      </LinearGradient>
    </View>
  );
}

const HOLD_MS = 280;
const PULL_TO_DELETE = 110;

/**
 * Hold-then-pull removal. A plain drag does nothing (the page and carousel scroll as usual);
 * holding the card for a moment "picks it up" (it lifts, scrolling is paused via
 * `onHoldChange`) and only then does pulling it down past the threshold call `onPull`. The
 * card springs back on release either way; `onPull` decides what happens (a confirm).
 */
function HoldToPull({
  onPull,
  onHoldChange,
  children,
}: {
  onPull: () => void;
  onHoldChange?: (holding: boolean) => void;
  children: React.ReactNode;
}) {
  const y = useRef(new Animated.Value(0)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const held = useRef(false);
  const dragging = useRef(false);
  const pastRef = useRef(false);
  const [past, setPast] = useState(false);
  const pull = useRef(onPull);
  pull.current = onPull;
  const holdChange = useRef(onHoldChange);
  holdChange.current = onHoldChange;

  const setHeld = (v: boolean) => {
    if (held.current === v) return;
    held.current = v;
    holdChange.current?.(v);
    Animated.spring(lift, { toValue: v ? 1 : 0, useNativeDriver: true, bounciness: 4 }).start();
  };
  const markPast = (v: boolean) => {
    if (pastRef.current === v) return;
    pastRef.current = v;
    setPast(v);
  };
  const finish = (dy: number) => {
    const hit = held.current && dragging.current && dy >= PULL_TO_DELETE;
    dragging.current = false;
    setHeld(false);
    markPast(false);
    Animated.spring(y, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
    if (hit) pull.current();
  };

  const pan = useRef(
    PanResponder.create({
      // Only take the touch once the card is held; until then the scroll views own it.
      onMoveShouldSetPanResponder: (_, g) => held.current && Math.abs(g.dy) > 2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        dragging.current = true;
      },
      onPanResponderMove: (_, g) => {
        const d = Math.max(0, g.dy);
        y.setValue(d);
        markPast(d >= PULL_TO_DELETE);
      },
      onPanResponderRelease: (_, g) => finish(g.dy),
      onPanResponderTerminate: () => finish(0),
    })
  ).current;

  return (
    <View>
      <Animated.View
        pointerEvents="none"
        style={{ position: "absolute", left: 0, right: 0, top: 0, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, opacity: lift }}
      >
        <Ionicons name="trash-outline" size={16} color={colors.coral} />
        <Text className="text-sm font-semibold text-coral">{past ? "Release to remove" : "Pull down to remove"}</Text>
      </Animated.View>
      <Animated.View
        style={{
          transform: [{ translateY: y }, { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }],
          opacity: y.interpolate({ inputRange: [0, PULL_TO_DELETE * 1.4], outputRange: [1, 0.45], extrapolate: "clamp" }),
        }}
        {...pan.panHandlers}
      >
        <Pressable
          delayLongPress={HOLD_MS}
          onLongPress={() => setHeld(true)}
          // Let go without pulling: put the card back. (Deferred so a hand-over to the pan
          // responder, which also ends the press, isn't mistaken for a release.)
          onPressOut={() => setTimeout(() => !dragging.current && setHeld(false), 0)}
          accessibilityHint="Hold, then pull down to remove"
        >
          {children}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const HELP: { title: string; text: string }[] = [
  { title: "Browse", text: "Swipe sideways to see every amount you have on sale." },
  { title: "Remove a card", text: "Hold a card until it lifts, then pull it down and let go. You'll be asked to confirm before it comes off sale." },
  { title: "Add an amount", text: "Pick a preset below the cards, or Custom for your own amount, then tap Put on sale." },
];

/** The "i" sheet beside the gift cards: how to browse, remove and add amounts. */
export function GiftCardHelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Gift cards" subtitle="How this section works">
      <View className="pb-3">
        {HELP.map((h, i) => (
          <View key={h.title} className={`py-3.5${i > 0 ? " border-t border-border" : ""}`}>
            <Text className="font-bold">{h.title}</Text>
            <Text className="text-sm text-textMuted mt-0.5 leading-5">{h.text}</Text>
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}

export function GiftCardCarousel({
  cards,
  onDelete,
  onHoldChange,
}: {
  cards: GiftCardProduct[];
  onDelete: (card: GiftCardProduct) => void;
  /** True while a card is held; the screen pauses its own scrolling. */
  onHoldChange?: (holding: boolean) => void;
}) {
  const { width } = useWindowDimensions();
  const pageW = width - GUTTER * 2;
  const [index, setIndex] = useState(0);
  const [holding, setHolding] = useState(false);
  const pages = cards.length;

  return (
    <View>
      <ScrollView
        overScrollMode="never"
        alwaysBounceHorizontal={false}
        horizontal
        scrollEnabled={!holding}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={pageW + PAGE_GAP}
        snapToAlignment="start"
        style={{ marginHorizontal: -GUTTER, overflow: "visible" }}
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 28, paddingBottom: 6, gap: PAGE_GAP }}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / (pageW + PAGE_GAP)))}
      >
        {cards.map((g) => (
          <View key={g.id} style={{ width: pageW }}>
            <HoldToPull
              onPull={() => onDelete(g)}
              onHoldChange={(h) => {
                setHolding(h);
                onHoldChange?.(h);
              }}
            >
              <GiftCardArt amount={g.amount} />
            </HoldToPull>
            <Text className="text-xs text-textMuted text-center mt-3">
              {g.sold ? `${g.sold} sold · ${g.claimed} claimed · ${money(g.revenue)}` : "On sale · none sold yet"}
            </Text>
          </View>
        ))}
      </ScrollView>
      {pages > 1 ? (
        <View className="mt-3">
          <Dots count={pages} index={Math.min(index, pages - 1)} />
        </View>
      ) : null}
    </View>
  );
}
