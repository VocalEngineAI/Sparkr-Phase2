import React, { useCallback, useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, TextStyle, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { colors } from "@sparkr/ui";
import FlipLetters, { LETTER_TAIL } from "./FlipLetters";
import { ScatterShapes, SHAPE_COUNT } from "./Shapes";

/*
 * In-app half of the splash, after the first screen of sample.jpeg: a cream page with
 * playful shapes scattered around a centred logo. The native splash (app.json) is the plain
 * cream page; this component takes over with the same blank frame, then plays:
 *
 *   a blue ball drops in from the top → lands at the centre, squashes and bounces once →
 *   on landing it bursts: triangles, rings, a pie, quarter circles, dots and a wave spring
 *   out from the centre to their places on the page (the big ones bleed off the edges),
 *   while the ball itself rounds off into the blue logo tile with the S mark → "SPARKR"
 *   flips in letter by letter beneath it → fade into the app.
 *
 * Tap anywhere to skip.
 */

const BALL = 72; // diameter, px
const TILE = 88; // the logo tile the ball becomes
const TILE_RADIUS = 26;
const WORD_GAP = 24; // space between the tile's bottom edge and the top of "SPARKR"

// assets/splash-s.png is a dark silhouette, so it tints white to read on the blue tile.
const S_LOGO_WIDTH = 44;
const S_LOGO_HEIGHT = Math.round((S_LOGO_WIDTH * 437) / 480);

const TIMING = {
  hold: 250, // plain cream, exactly like the native splash
  drop: 650,
  bounceUp: 280,
  bounceDown: 300,
  burstStagger: 55, // between shapes
  morph: 450, // ball → tile
  lettersIn: 800, // base per letter; each letter spins a bit faster or slower
  letterScatter: 900, // window the letters' start times are scattered over
  holdEnd: 900, // finished page stays still before the fade into the welcome screen
  fadeOut: 650,
};

const TITLE = "SPARKR";

export default function AnimatedSplash({ onFinishing, onFinish }: { onFinishing?: () => void; onFinish: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const [ready, setReady] = useState(false);
  const [burst, setBurst] = useState(false);
  const [showWord, setShowWord] = useState(false);
  const finished = useRef(false);

  const ballY = useSharedValue(-(H / 2 + BALL)); // starts just above the top edge
  const ballScaleX = useSharedValue(1);
  const ballScaleY = useSharedValue(1);
  const morph = useSharedValue(0); // 0 = ball, 1 = logo tile
  const screenOpacity = useSharedValue(1);
  const screenScale = useSharedValue(1);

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

  // First frame is plain cream, identical to the native splash, so swap it in right away.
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

      // Second landing: burst the shapes out and round the ball off into the logo tile.
      setBurst(true);
      morph.value = withDelay(120, withSpring(1, { damping: 14, stiffness: 140 }));
      await wait(TIMING.morph + 150);
      if (!alive()) return;

      setShowWord(true);
      const burstTotal = SHAPE_COUNT * TIMING.burstStagger;
      const lettersTotal = TIMING.letterScatter + TIMING.lettersIn * LETTER_TAIL;
      await wait(Math.max(burstTotal, lettersTotal) + TIMING.holdEnd);
      if (alive()) finish();
    })();

    return () => {
      cancelled = true;
    };
  }, [ready]);

  const ballStyle = useAnimatedStyle(() => {
    const size = BALL + (TILE - BALL) * morph.value;
    return {
      width: size,
      height: size,
      borderRadius: BALL / 2 + (TILE_RADIUS - BALL / 2) * morph.value,
      transform: [{ translateY: ballY.value }, { scaleX: ballScaleX.value }, { scaleY: ballScaleY.value }],
    };
  });
  const markStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, morph.value - 0.4) / 0.6,
    transform: [{ scale: 0.7 + 0.3 * morph.value }],
  }));
  const screenStyle = useAnimatedStyle(() => ({ opacity: screenOpacity.value, transform: [{ scale: screenScale.value }] }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, screenStyle]}>
      <StatusBar style="dark" />
      <Pressable style={StyleSheet.absoluteFill} onPress={finish}>
        {/* Shapes burst out from the centre once the ball has landed */}
        <ScatterShapes width={W} height={H} burst={burst} stagger={TIMING.burstStagger} />

        {/* The ball / logo tile */}
        <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          <Animated.View style={[styles.ball, ballStyle]}>
            <Animated.View style={[styles.center, StyleSheet.absoluteFill, markStyle]}>
              <Image
                source={require("../../../assets/splash-s.png")}
                style={styles.logo}
                resizeMode="contain"
                fadeDuration={0} // Android fades images in over 300ms by default
              />
            </Animated.View>
          </Animated.View>
        </View>

        {/* Wordmark: starts a clear gap below the tile's bottom edge (tile is centred on H/2) */}
        {showWord && (
          <View style={[styles.wordRow, { top: H / 2 + TILE / 2 + WORD_GAP }]} pointerEvents="none">
            <FlipLetters text={TITLE} style={styles.title} scatter={TIMING.letterScatter} duration={TIMING.lettersIn} />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.background, zIndex: 100 },
  center: { alignItems: "center", justifyContent: "center" },
  ball: {
    width: BALL,
    height: BALL,
    borderRadius: BALL / 2,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: S_LOGO_WIDTH,
    height: S_LOGO_HEIGHT,
    tintColor: colors.white,
  },
  wordRow: { position: "absolute", left: 0, right: 0, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  // FlipLetters applies this to every letter, so spacing belongs on the row, not here.
  title: {
    color: colors.text,
    fontFamily: "DMSans_800ExtraBold",
    fontSize: 30,
    lineHeight: 40,
    letterSpacing: 5,
  } as TextStyle,
});
