import React, { useCallback, useEffect, useRef, useState } from "react";
import { Dimensions, Image, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { colors } from "@sparkr/ui";

/*
 * In-app half of the splash. The native splash (app.json) is a plain periwinkle page; this
 * component takes over with the same blank frame, then plays:
 *
 *   the Sparkr mascot drops in from the top → lands at the centre, squashes and bounces once →
 *   on the second landing it pops and spins away while the full-screen Sparkr splash art
 *   (logo on the teal-to-blue gradient) opens out of it as a growing circle → rests → fade
 *   into the app.
 *
 * Tap anywhere to skip.
 */

const MASCOT_W = 118; // the mascot cut-out is 479×512
const MASCOT_H = Math.round(MASCOT_W * (512 / 479));

// Transparent cut-out of the star mascot (photos/Teal-Capped Smiling Star Mascot.png).
const MASCOT = require("../../../assets/brand/mascot.png");
// Full-screen splash art (photos/25745.PNG, resized): logo, doodles and gradient in one image.
const ART = require("../../../assets/splash/sparkr-splash.jpg");

const TIMING = {
  hold: 250, // plain periwinkle, exactly like the native splash
  drop: 650,
  bounceUp: 300,
  bounceDown: 320,
  reveal: 720, // the art opens out of the mascot to fill the screen
  holdEnd: 1300, // the art rests before the fade into the welcome screen
  fadeOut: 650,
};

export default function AnimatedSplash({ onFinishing, onFinish }: { onFinishing?: () => void; onFinish: () => void }) {
  // Size from the splash's own measured frame, not the window: with Android's edge-to-edge
  // layout the window can be shorter than what is drawn (status + navigation bars), which
  // left a strip of plain blue below the art. Start from the full screen size until measured.
  const win = useWindowDimensions();
  const screen = Dimensions.get("screen");
  const [frame, setFrame] = useState({ w: win.width, h: Math.max(win.height, screen.height) });
  const W = frame.w;
  const H = frame.h;
  const [ready, setReady] = useState(false);
  const finished = useRef(false);

  const dropY = useSharedValue(-(H / 2 + MASCOT_H)); // starts just above the top edge
  const squashX = useSharedValue(1);
  const squashY = useSharedValue(1);
  const mascotScale = useSharedValue(1);
  const mascotTurn = useSharedValue(0); // degrees
  const mascotOpacity = useSharedValue(1);
  const reveal = useSharedValue(0); // 0 → 1: the art's circular reveal, centred on the screen
  const artScale = useSharedValue(1.08);
  const screenOpacity = useSharedValue(1);
  const screenScale = useSharedValue(1);

  // The reveal is centred, so it has to reach the corners.
  const fullRadius = Math.hypot(W, H) / 2 + 4;

  // Exit: the whole page zooms gently towards the viewer while it fades, so the welcome
  // reel (already playing underneath) appears as if the camera pushed through the splash.
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onFinishing?.();
    screenOpacity.value = withTiming(0, { duration: TIMING.fadeOut, easing: Easing.in(Easing.quad) });
    screenScale.value = withTiming(1.08, { duration: TIMING.fadeOut, easing: Easing.out(Easing.cubic) });
    setTimeout(onFinish, TIMING.fadeOut);
  }, [onFinish, onFinishing]);

  // First frame is plain periwinkle, identical to the native splash, so swap it in right away.
  useEffect(() => {
    requestAnimationFrame(() => {
      SplashScreen.hide();
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const alive = () => !cancelled && !finished.current;

    (async () => {
      await wait(TIMING.hold);
      if (!alive()) return;

      // Drop under gravity, squash on impact, one bounce, land again.
      const bounceHeight = -H * 0.14;
      dropY.value = withSequence(
        withTiming(0, { duration: TIMING.drop, easing: Easing.in(Easing.quad) }),
        withTiming(bounceHeight, { duration: TIMING.bounceUp, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: TIMING.bounceDown, easing: Easing.in(Easing.quad) })
      );
      const squash = (amount: number, at: number) => {
        squashX.value = withDelay(
          at,
          withSequence(
            withTiming(1 + amount, { duration: 90, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) })
          )
        );
        squashY.value = withDelay(
          at,
          withSequence(
            withTiming(1 - amount, { duration: 90, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) })
          )
        );
      };
      squash(0.18, TIMING.drop);
      squash(0.1, TIMING.drop + TIMING.bounceUp + TIMING.bounceDown);
      await wait(TIMING.drop + TIMING.bounceUp + TIMING.bounceDown + 120);
      if (!alive()) return;

      // Second landing: the mascot pops and spins away as the art opens out of it.
      mascotScale.value = withSequence(
        withTiming(1.18, { duration: 160, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 340, easing: Easing.in(Easing.back(1.6)) })
      );
      mascotTurn.value = withDelay(160, withTiming(200, { duration: 340, easing: Easing.in(Easing.quad) }));
      mascotOpacity.value = withDelay(320, withTiming(0, { duration: 180 }));
      reveal.value = withDelay(120, withTiming(1, { duration: TIMING.reveal, easing: Easing.inOut(Easing.cubic) }));
      artScale.value = withDelay(120, withTiming(1, { duration: TIMING.reveal + 500, easing: Easing.out(Easing.cubic) }));

      await wait(120 + TIMING.reveal + TIMING.holdEnd);
      if (alive()) finish();
    })();

    return () => {
      cancelled = true;
    };
  }, [ready]);

  const mascotStyle = useAnimatedStyle(() => ({
    opacity: mascotOpacity.value,
    transform: [
      { translateY: dropY.value },
      // Squash from the feet: shift down by the height lost so it stays on the "floor".
      { translateY: (MASCOT_H * (1 - squashY.value * mascotScale.value)) / 2 },
      { rotate: `${mascotTurn.value}deg` },
      { scaleX: squashX.value * mascotScale.value },
      { scaleY: squashY.value * mascotScale.value },
    ],
  }));

  // A circle centred on the screen that grows to cover it; the art inside stays put (it is
  // counter-offset by the circle's own position) so the circle reads as a window opening.
  // Once fully open the circle is dropped altogether, so the art is a plain full-frame image.
  const revealStyle = useAnimatedStyle(() => {
    const r = reveal.value * fullRadius;
    return reveal.value >= 1
      ? { left: 0, top: 0, width: W, height: H, borderRadius: 0 }
      : { left: W / 2 - r, top: H / 2 - r, width: r * 2, height: r * 2, borderRadius: r };
  });
  const artStyle = useAnimatedStyle(() => {
    const r = reveal.value >= 1 ? 0 : reveal.value * fullRadius;
    return {
      left: reveal.value >= 1 ? 0 : r - W / 2,
      top: reveal.value >= 1 ? 0 : r - H / 2,
      transform: [{ scale: artScale.value }],
    };
  });
  const screenStyle = useAnimatedStyle(() => ({ opacity: screenOpacity.value, transform: [{ scale: screenScale.value }] }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.root, screenStyle]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (Math.abs(width - frame.w) > 0.5 || Math.abs(height - frame.h) > 0.5) setFrame({ w: width, h: height });
      }}
    >
      <StatusBar style="light" />
      <Pressable style={StyleSheet.absoluteFill} onPress={finish}>
        {/* The full-screen art, opening out of the mascot */}
        <Animated.View style={[styles.reveal, revealStyle]} pointerEvents="none">
          <Animated.View style={[{ position: "absolute", width: W, height: H }, artStyle]}>
            <Image
              source={ART}
              style={{ width: W, height: H }}
              resizeMode="cover"
              fadeDuration={0} // Android fades images in over 300ms by default
            />
          </Animated.View>
        </Animated.View>

        {/* The mascot, which drops in and bounces */}
        <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          <Animated.View style={mascotStyle}>
            <Image source={MASCOT} style={{ width: MASCOT_W, height: MASCOT_H }} resizeMode="contain" fadeDuration={0} />
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.primary, zIndex: 100 },
  center: { alignItems: "center", justifyContent: "center" },
  reveal: { position: "absolute", overflow: "hidden" },
});
