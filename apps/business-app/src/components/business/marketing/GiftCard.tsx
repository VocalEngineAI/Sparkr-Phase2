import React, { useRef, useState } from "react";
import { Animated, PanResponder, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { mockBusiness, type GiftCardProduct } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { GiftCardArt } from "@sparkr/ui/components/GiftCardArt";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { Dots, GUTTER, money, Text } from "@sparkr/ui/components/kit";
import type { HelpItem } from "@sparkr/ui/components/Help";
import { useCustomers } from "../../../context/CustomersContext";

// The business's gift cards, drawn by the shared `GiftCardArt` (the wrapped present, also on
// the customer app). `GiftCardCarousel` pages through every amount on sale; holding a card
// and pulling it down removes it.

const PAGE_GAP = 12;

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

export const GIFT_CARD_HELP: HelpItem[] = [
  { title: "Browse", text: "Swipe sideways to see every amount you have on sale." },
  { title: "Remove a card", text: "Hold a card until it lifts, then pull it down and let go. You'll be asked to confirm before it comes off sale." },
  { title: "Add an amount", text: "Pick a preset below the cards, or Custom for your own amount, then tap Put on sale." },
  { title: "How friends use one", text: "They claim it by link, QR or code after downloading Sparkr, and can only spend it in store with you." },
];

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
  const { card } = useCustomers();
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
        style={{ marginHorizontal: -GUTTER, marginBottom: -14 }}
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 28, paddingBottom: 20, gap: PAGE_GAP }}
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
              <GiftCardArt amount={g.amount} name={mockBusiness.name} logoUri={card.logoUri} />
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
