import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { BlurTargetView, BlurView } from "expo-blur";
import Animated, { Easing, FadeIn, FadeOut, Keyframe } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Membership } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, Icon, Text } from "@sparkr/ui/components/kit";
import { MemberCard } from "./Sheets";

// The card pop-up: tap a member card in Wallet and it zooms up over the whole app while
// everything behind it (screen and tab bar) blurs out. The card is the one the business set
// up (`MemberCard`, with its QR for the counter), with a small "Tap to view details" under
// it: tapping the card again opens the membership. Tap outside, ✕ or Android Back to close.
//
// `CardPopupProvider` wraps the tab navigator: its content sits in a `BlurTargetView` (Android's
// blur needs to be told what to blur; iOS and web blur whatever is behind), and the pop-up is
// drawn over it as a sibling, so it also covers the tab bar.

type Open = (m: Membership, onView: () => void) => void;
const PopupContext = createContext<{ open: Open } | null>(null);

export function useCardPopup() {
  const ctx = useContext(PopupContext);
  if (!ctx) throw new Error("useCardPopup outside CardPopupProvider");
  return ctx;
}

/** Grows the card from slightly smaller than it sat in the stack, with a little overshoot. */
const zoomIn = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.86 }, { translateY: 24 }] },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }, { translateY: 0 }],
    easing: Easing.out(Easing.back(1.3)),
  },
}).duration(340);

const zoomOut = new Keyframe({
  0: { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }] },
  100: { opacity: 0, transform: [{ scale: 0.9 }, { translateY: 16 }] },
}).duration(180);

export function CardPopupProvider({ children }: { children: React.ReactNode }) {
  const target = useRef<React.ComponentRef<typeof View>>(null);
  const [shown, setShown] = useState<{
    m: Membership;
    onView: () => void;
  } | null>(null);
  const close = useCallback(() => setShown(null), []);
  const value = useMemo(() => ({ open: ((m, onView) => setShown({ m, onView })) as Open }), []);

  useEffect(() => {
    if (!shown) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [shown, close]);

  return (
    <PopupContext.Provider value={value}>
      <BlurTargetView ref={target} style={{ flex: 1 }}>
        {children}
      </BlurTargetView>
      {shown ? <Popup key={shown.m.placeId} m={shown.m} target={target} onClose={close} onView={shown.onView} /> : null}
    </PopupContext.Provider>
  );
}

function Popup({ m, target, onClose, onView }: { m: Membership; target: React.RefObject<React.ComponentRef<typeof View> | null>; onClose: () => void; onView: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const cardW = Math.min(width - 24, 460);
  return (
    <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(180)} style={StyleSheet.absoluteFill}>
      <BlurView intensity={45} tint="dark" blurMethod="dimezisBlurViewSdk31Plus" blurTarget={target} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(8,20,40,0.28)" }]} />
      {/* Backdrop scrim: a tap anywhere outside the card closes the pop-up. */}
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close card" />

      <View className="absolute right-4" style={{ top: insets.top + 8 }}>
        <Button variant="ghost" size="icon" className="w-11 h-11 rounded-full bg-white/20 active:bg-white/30" onPress={onClose} accessibilityLabel="Close">
          <Icon name="close" size={22} color={colors.white} />
        </Button>
      </View>

      <View className="flex-1 items-center justify-center" pointerEvents="box-none" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <Animated.View entering={zoomIn} exiting={zoomOut} style={{ width: cardW }}>
          {/* Tapping the popped-up card again opens the membership's details. */}
          <Button
            variant="ghost"
            className="h-auto p-0 flex-col items-stretch bg-transparent active:bg-transparent active:opacity-90"
            onPress={() => {
              onClose();
              onView();
            }}
            accessibilityLabel="View membership details"
          >
            <MemberCard membership={m} />
          </Button>

          <View className="flex-row items-center justify-center gap-1.5 mt-4" pointerEvents="none">
            <Icon name="hand-left-outline" size={14} color="rgba(255,255,255,0.8)" />
            <Text className="text-[13px] font-medium text-white/80">Tap to view details</Text>
          </View>
        </Animated.View>
      </View>
    </Animated.View>
  );
}
