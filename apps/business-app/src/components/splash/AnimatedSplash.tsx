import React, { useCallback, useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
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
 *   a cream ball drops in from the top → lands at the centre, squashes and bounces once →
 *   on landing it splashes: the ball swells until cream floods the whole screen → the
 *   Sparkr logo tile (the app icon) pulses in at the centre → rests → fade into the app.
 *
 * Tap anywhere to skip.
 */

const BALL = 80; // diameter, px
const TILE = 112; // the logo tile
const TILE_RADIUS = Math.round(TILE * 0.24); // the icon's own corner rounding

// The app icon itself (assets/icon.png at 512), so the splash and the home screen match.
const LOGO = require("../../../assets/brand/sparkr-tile.png");

const TIMING = {
  hold: 250, // plain periwinkle, exactly like the native splash
  drop: 650,
  bounceUp: 280,
  bounceDown: 300,
  flood: 620, // ball → full-screen cream
  logoIn: 520, // the one-beat pulse that brings the tile in
  holdEnd: 1000, // the logo rests before the fade into the welcome screen
  fadeOut: 650,
};

export default function AnimatedSplash({ onFinishing, onFinish }: { onFinishing?: () => void; onFinish: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const [ready, setReady] = useState(false);
  const [flooded, setFlooded] = useState(false); // status bar flips to dark once the cream is up
  const finished = useRef(false);

  const ballY = useSharedValue(-(H / 2 + BALL)); // starts just above the top edge
  const ballScaleX = useSharedValue(1);
  const ballScaleY = useSharedValue(1);
  const flood = useSharedValue(1); // uniform scale of the ball; grows until it covers the corners
  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.7);
  const screenOpacity = useSharedValue(1);
  const screenScale = useSharedValue(1);

  // The ball is centred, so it must reach the corners: the diagonal as a multiple of its
  // diameter, with a little spare so no blue peeks out while it is still squashed.
  const floodScale = (Math.hypot(W, H) / BALL) * 1.08;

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

      // Drop under gravity, squash on impact, one bounce, settle.
      const bounceHeight = -H * 0.14;
      ballY.value = withSequence(
        withTiming(0, { duration: TIMING.drop, easing: Easing.in(Easing.quad) }),
        withTiming(bounceHeight, { duration: TIMING.bounceUp, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: TIMING.bounceDown, easing: Easing.in(Easing.quad) })
      );
      const squash = (amount: number, at: number) => {
        ballScaleX.value = withDelay(
          at,
          withSequence(
            withTiming(1 + amount, { duration: 90, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) })
          )
        );
        ballScaleY.value = withDelay(
          at,
          withSequence(
            withTiming(1 - amount, { duration: 90, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) })
          )
        );
      };
      squash(0.22, TIMING.drop);
      squash(0.1, TIMING.drop + TIMING.bounceUp + TIMING.bounceDown);
      await wait(TIMING.drop + TIMING.bounceUp + TIMING.bounceDown);
      if (!alive()) return;

      // Second landing: the splash. The ball swells fast then eases as the cream reaches
      // the corners, like a drop spreading across the page.
      flood.value = withDelay(60, withTiming(floodScale, { duration: TIMING.flood, easing: Easing.out(Easing.cubic) }));
      await wait(60 + TIMING.flood * 0.45);
      if (!alive()) return;
      setFlooded(true);
      await wait(TIMING.flood * 0.55);
      if (!alive()) return;

      // The logo pulses in: one beat, swelling just past full size and easing back to rest.
      // A single sequence on the UI thread, so nothing restarts it mid-motion.
      logoOpacity.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) });
      logoScale.value = withSequence(
        withTiming(1.1, { duration: 260, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 260, easing: Easing.inOut(Easing.quad) })
      );
      await wait(TIMING.logoIn + TIMING.holdEnd);
      if (alive()) finish();
    })();

    return () => {
      cancelled = true;
    };
  }, [ready]);

  const ballStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: ballY.value },
      { scaleX: ballScaleX.value * flood.value },
      { scaleY: ballScaleY.value * flood.value },
    ],
  }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));
  const screenStyle = useAnimatedStyle(() => ({ opacity: screenOpacity.value, transform: [{ scale: screenScale.value }] }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, screenStyle]}>
      <StatusBar style={flooded ? "dark" : "light"} />
      <Pressable style={StyleSheet.absoluteFill} onPress={finish}>
        {/* The ball, which becomes the page */}
        <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          <Animated.View style={[styles.ball, ballStyle]} />
        </View>

        {/* The logo tile */}
        <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          <Animated.View style={[styles.tile, logoStyle]}>
            <Image
              source={LOGO}
              // Explicit size: with only absoluteFill, RN sizes a bundled image to its own
              // pixels (512) and the tile would clip to a plain gradient corner.
              style={styles.logo}
              resizeMode="cover"
              fadeDuration={0} // Android fades images in over 300ms by default
            />
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.primary, zIndex: 100 },
  center: { alignItems: "center", justifyContent: "center" },
  ball: {
    width: BALL,
    height: BALL,
    borderRadius: BALL / 2,
    backgroundColor: colors.background,
  },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: TILE_RADIUS,
    overflow: "hidden",
    backgroundColor: colors.background,
  },
  logo: { width: TILE, height: TILE },
});
