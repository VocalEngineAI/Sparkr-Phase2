import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Dimensions,
  type ImageStyle,
  Platform,
  Pressable,
  type StyleProp,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
  type WithTimingConfig,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import * as NavigationBar from "expo-navigation-bar";

/*
 * In-app half of the splash, timed after the Rakuten launch animation. The native splash
 * (app.json) is the lone "S" on the gradient's centre colour; this component takes over with
 * the same frame and plays:
 *
 *   the "S" rests → shrinks a little → "parkr" slides out from behind it letter by letter,
 *   the sparks pop over the "r" and the doodles drift in around the word as it grows to full
 *   size → rests → the word sinks away, the doodles go → it springs back as the splash fades
 *   into the app.
 *
 * The wordmark is the one in the splash art (photos/25745.PNG), cut into a layer per letter
 * (assets/splash/sparkr/): every layer is the full wordmark frame, so they stack exactly, and
 * each letter is moved by its own offset. Tap anywhere to skip.
 *
 * It covers the whole display: the app is edge-to-edge, the backgrounds are sized from the
 * physical screen (plus a bleed), and on Android the navigation bar is hidden while the splash
 * plays, since Android otherwise draws its bar (with a contrast scrim on 3-button navigation)
 * over the bottom of the art. It comes back as the splash leaves. The
 * native splash stays up until every layer has decoded, and the whole timeline, exit included,
 * runs on the UI thread, so a busy JS thread (fonts, the welcome reel) can't make it stutter.
 */

const L = {
  s: require("../../../assets/splash/sparkr/logo-s.png"),
  p: require("../../../assets/splash/sparkr/logo-p.png"),
  a: require("../../../assets/splash/sparkr/logo-a.png"),
  r: require("../../../assets/splash/sparkr/logo-r.png"),
  k: require("../../../assets/splash/sparkr/logo-k.png"),
  r2: require("../../../assets/splash/sparkr/logo-r2.png"),
  sparks: require("../../../assets/splash/sparkr/logo-sparks.png"),
  shadow: require("../../../assets/splash/sparkr/logo-shadow.png"),
};
const DOODLES = require("../../../assets/splash/sparkr/doodles.png");

// Sampled from the centre of the splash art's gradient; app.json's native splash uses the same
// value so the hand-off is seamless. Not a theme token: it only exists inside the art.
const NATIVE_BG = "#01A6E4";
// The art's background, sampled along its diagonal (top-left → bottom-right). Drawn as a real
// gradient rather than a stretched image so it always fills the screen exactly, at any size.
const GRADIENT = {
  colors: ["#38FFED", "#13EEDF", "#03BDE0", "#01A6E4", "#0090E9", "#016DF7", "#0059FF"] as const,
  locations: [0, 0.2, 0.4, 0.5, 0.6, 0.8, 1] as const,
};

// Geometry of the wordmark layers, in source pixels (each layer is 541×262).
const SRC = { w: 541, h: 262 };
const S_CENTER = { x: 66, y: 153.5 }; // the S on its own; the native splash image is this crop
const S_SRC_W = 120;
const SHADOW = { x: -40, y: -30, w: 621, h: 342 };
// The rest of the word, in reading order, with each letter's horizontal centre.
const LETTERS: { key: keyof typeof L; cx: number }[] = [
  { key: "p", cx: 158.5 },
  { key: "a", cx: 257 },
  { key: "r", cx: 336 },
  { key: "k", cx: 413 },
  { key: "r2", cx: 492 },
];
const SPARKS_ORIGIN = { x: 432, y: 122 }; // the point the three sparks fan out from

// On-screen size: the S matches the native splash image (app.json imageWidth: 54).
const K = 54 / S_SRC_W;
const WORD_W = SRC.w * K;
const WORD_H = SRC.h * K;
const S_DX = (S_CENTER.x - SRC.w / 2) * K; // the S's offset from the word's centre
const S_DY = (S_CENTER.y - SRC.h / 2) * K;

// The art (941×1672) has the logo 48px above its centre; the doodles are shifted down by that
// much so the word, centred on the screen, still sits in their middle.
const ART = { w: 941, h: 1672, logoDx: -5, logoDy: -48 };

const T = {
  bgIn: 600, // flat native colour → the full gradient, eased in during the hold
  hold: 650, // the S on its own
  shrink: 320, // the S draws back before the word unfolds
  unfold: 420, // the letters slide out
  stagger: 45, // between letters
  grow: 640, // the word grows to full size, one continuous move from the drawn-back S
  rest: 520,
  sink: 440, // the word sinks away
  pop: 300, // and springs back as the splash leaves
  fadeOut: 420,
  skip: 320, // fade when tapped
};
const SCALE = { start: 1, drawn: 0.62, full: 1, sunk: 0.3, popped: 1.1 };
const IMAGE_COUNT = 9; // doodles, shadow, 5 letters, sparks, S
const LOAD_TIMEOUT = 1200; // start anyway if an image never reports in
// Curves: a soft ease for moves that start and stop at rest, a long-tailed ease-out for the
// unfold so the word glides into place without a stall, and an ease-in for the sink.
const EASE = Easing.bezier(0.45, 0, 0.25, 1);
const GLIDE = Easing.bezier(0.16, 1, 0.3, 1);
const SINK = Easing.bezier(0.55, 0, 0.75, 0.2);

export default function AnimatedSplash({ onFinishing, onFinish }: { onFinishing?: () => void; onFinish: () => void }) {
  // Size from the splash's own measured frame, not the window: with Android's edge-to-edge
  // layout the window can be shorter than what is drawn (status + navigation bars).
  const win = useWindowDimensions();
  const screen = Dimensions.get("screen");
  const [frame, setFrame] = useState({ w: win.width, h: Math.max(win.height, screen.height) });
  const W = frame.w;
  const H = frame.h;
  const reduceMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  const loaded = useRef(0);
  const started = useRef(false);
  const finished = useRef(false);

  const bgIn = useSharedValue(0); // the gradient over the flat native colour
  const scale = useSharedValue(SCALE.start);
  const unfold = useSharedValue(0); // 0: only the S, centred · 1: the whole word, centred
  const letters = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const sparks = useSharedValue(0);
  const doodles = useSharedValue(0);
  const bgOpacity = useSharedValue(1);
  const wordOpacity = useSharedValue(1);

  // Both called from the UI thread when the timeline reaches them (or from a tap).
  const finishing = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    showNavigationBar();
    onFinishing?.();
  }, [onFinishing]);

  // Full screen on Android: hide the navigation bar for as long as the splash is up.
  useEffect(() => {
    if (Platform.OS === "android") NavigationBar.setVisibilityAsync("hidden").catch(() => {});
    return showNavigationBar;
  }, []);
  const finish = useCallback(() => {
    finishing();
    onFinish();
  }, [finishing, onFinish]);

  // Hand over from the native splash once every layer has decoded, so the first frame we show
  // is complete (the S on the flat blue, exactly like the native splash).
  const begin = useCallback(() => {
    if (started.current) return;
    started.current = true;
    requestAnimationFrame(() => {
      SplashScreen.hide();
      setReady(true);
    });
  }, []);
  const onImageLoad = useCallback(() => {
    loaded.current += 1;
    if (loaded.current >= IMAGE_COUNT) begin();
  }, [begin]);
  useEffect(() => {
    const t = setTimeout(begin, LOAD_TIMEOUT);
    return () => clearTimeout(t);
  }, [begin]);

  // Tap to skip: everything fades together from wherever it is.
  const skip = useCallback(() => {
    if (finished.current) return;
    finishing();
    const out = { duration: T.skip, easing: EASE };
    bgOpacity.value = withTiming(0, out);
    wordOpacity.value = withTiming(0, out, (done) => {
      if (done) runOnJS(onFinish)();
    });
  }, [finishing, onFinish]);

  useEffect(() => {
    if (!ready || finished.current) return; // already skipped
    const t = (duration: number, easing: WithTimingConfig["easing"] = EASE): WithTimingConfig => ({ duration, easing });
    bgIn.value = withTiming(1, t(T.bgIn));

    if (reduceMotion) {
      // No travel: the word fades in whole, rests, and the splash fades out.
      unfold.value = 1;
      letters.forEach((l) => (l.value = withTiming(1, t(T.unfold))));
      sparks.value = withTiming(1, t(T.unfold));
      doodles.value = withTiming(1, t(T.unfold));
      const leaveAt = T.unfold + T.rest * 2;
      bgOpacity.value = withDelay(
        leaveAt,
        withTiming(0, t(T.fadeOut), (done) => {
          if (done) runOnJS(finishing)();
        }),
      );
      wordOpacity.value = withDelay(
        leaveAt,
        withTiming(0, t(T.fadeOut), (done) => {
          if (done) runOnJS(finish)();
        }),
      );
      return;
    }

    const unfoldAt = T.hold + T.shrink;
    const sinkAt = unfoldAt + T.grow + T.rest;
    const leaveAt = sinkAt + T.sink;
    scale.value = withDelay(
      T.hold,
      withSequence(
        withTiming(SCALE.drawn, t(T.shrink)),
        // One move from the drawn-back S to the full word: no stop between unfold and grow.
        withTiming(SCALE.full, t(T.grow, GLIDE)),
        withDelay(T.rest, withTiming(SCALE.sunk, t(T.sink, SINK))),
        withTiming(SCALE.popped, t(T.pop, Easing.out(Easing.back(1.3)))),
      ),
    );
    unfold.value = withDelay(unfoldAt, withTiming(1, t(T.unfold + 120, GLIDE)));
    letters.forEach((l, i) => {
      l.value = withDelay(unfoldAt + i * T.stagger, withTiming(1, t(T.unfold, GLIDE)));
    });
    sparks.value = withDelay(unfoldAt + T.unfold + 40, withTiming(1, t(360, Easing.out(Easing.back(2)))));
    doodles.value = withDelay(
      unfoldAt + 60,
      withSequence(
        withTiming(1, t(T.grow, GLIDE)),
        withDelay(sinkAt - (unfoldAt + 60 + T.grow), withTiming(0, t(T.sink - 80, SINK))),
      ),
    );
    // Exit. As the word starts to sink, the welcome reel starts underneath (still hidden), so
    // it is already moving when the background clears; then the word springs back and fades.
    bgOpacity.value = withDelay(
      sinkAt,
      withSequence(
        withTiming(1, t(1), (done) => {
          if (done) runOnJS(finishing)();
        }),
        withDelay(T.sink, withTiming(0, t(T.fadeOut))),
      ),
    );
    wordOpacity.value = withDelay(
      leaveAt + T.pop - 100,
      withTiming(0, t(T.fadeOut - 100, Easing.in(Easing.quad)), (done) => {
        if (done) runOnJS(finish)();
      }),
    );
  }, [ready]);

  // The word is a fixed-size box centred on the screen. While folded, it is shifted so the S
  // (not the word) sits at the centre; the shift unwinds as the word unfolds.
  const wordStyle = useAnimatedStyle(() => {
    const away = 1 - unfold.value;
    return {
      opacity: wordOpacity.value,
      transform: [
        { translateX: -S_DX * scale.value * away },
        { translateY: -S_DY * scale.value * away },
        { scale: scale.value },
      ],
    };
  });
  const shadowStyle = useAnimatedStyle(() => ({ opacity: unfold.value }));
  const sparksStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, sparks.value * 2),
    transform: [{ scale: sparks.value }],
  }));

  // Scaled like the art (cover), offset so the art's logo spot is the screen centre.
  const cover = Math.max(W / ART.w, H / ART.h);
  const doodlesStyle = useAnimatedStyle(() => ({
    opacity: doodles.value,
    transform: [
      { translateX: -ART.logoDx * cover },
      { translateY: -ART.logoDy * cover },
      { scale: interpolate(doodles.value, [0, 1], [0.86, 1]) },
    ],
  }));
  const gradientStyle = useAnimatedStyle(() => ({ opacity: bgIn.value }));
  const bgStyle = useAnimatedStyle(() => ({ opacity: bgOpacity.value }));

  const layer = { position: "absolute" as const, left: 0, top: 0, width: WORD_W, height: WORD_H };

  // Sized from the larger of the measured frame and the physical screen, so the art reaches the
  // very bottom even if the root view is laid out short of the navigation bar area.
  const fullW = Math.max(W, screen.width) + BLEED * 2;
  const fullH = Math.max(H, screen.height) + BLEED * 2;
  const full = { position: "absolute" as const, left: 0, top: 0, width: fullW, height: fullH };

  return (
    <View
      style={styles.root}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (Math.abs(width - frame.w) > 0.5 || Math.abs(height - frame.h) > 0.5) setFrame({ w: width, h: height });
      }}
    >
      <StatusBar style="light" />
      {/* Backdrop scrim: tapping anywhere skips the splash. */}
      <Pressable style={styles.fill} onPress={skip}>
        {/* The backgrounds bleed past every edge so no sliver of the app can show at a
              rounded corner, a cut-out or a bar that a device draws differently. */}
        <Animated.View
          style={[
            styles.flat,
            { position: "absolute", left: -BLEED, top: -BLEED, width: fullW, height: fullH },
            bgStyle,
          ]}
          pointerEvents="none"
        >
          <Animated.View style={[full, gradientStyle]}>
            <LinearGradient
              colors={GRADIENT.colors}
              locations={GRADIENT.locations}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={full}
            />
          </Animated.View>
          <View style={[full, styles.center]}>
            <Animated.Image
              source={DOODLES}
              style={[{ width: ART.w * cover, height: ART.h * cover }, doodlesStyle]}
              fadeDuration={0} // Android fades images in over 300ms by default
              onLoad={onImageLoad}
            />
          </View>
        </Animated.View>

        <View style={[styles.fillAbs, styles.center]} pointerEvents="none">
          <Animated.View style={[{ width: WORD_W, height: WORD_H }, wordStyle]}>
            <Animated.Image
              source={L.shadow}
              style={[
                {
                  position: "absolute",
                  left: SHADOW.x * K,
                  top: SHADOW.y * K,
                  width: SHADOW.w * K,
                  height: SHADOW.h * K,
                },
                shadowStyle,
              ]}
              fadeDuration={0}
              onLoad={onImageLoad}
            />
            {LETTERS.map((l, i) => (
              <Letter
                key={l.key}
                source={L[l.key]}
                from={(S_CENTER.x - l.cx) * K}
                progress={letters[i]}
                style={[layer, { transformOrigin: `${(l.cx / SRC.w) * 100}% 50%` }]}
                onLoad={onImageLoad}
              />
            ))}
            <Animated.Image
              source={L.sparks}
              style={[
                layer,
                { transformOrigin: `${(SPARKS_ORIGIN.x / SRC.w) * 100}% ${(SPARKS_ORIGIN.y / SRC.h) * 100}%` },
                sparksStyle,
              ]}
              fadeDuration={0}
              onLoad={onImageLoad}
            />
            {/* The S is drawn last so the letters slide out from behind it. */}
            <Animated.Image source={L.s} style={layer} fadeDuration={0} onLoad={onImageLoad} />
          </Animated.View>
        </View>
      </Pressable>
    </View>
  );
}

function showNavigationBar() {
  if (Platform.OS === "android") NavigationBar.setVisibilityAsync("visible").catch(() => {});
}

/** One letter of "parkr": starts tucked behind the S, slides out to its place as it fades up. */
function Letter({
  source,
  from,
  progress,
  style,
  onLoad,
}: {
  source: number;
  from: number;
  progress: SharedValue<number>;
  style: StyleProp<ImageStyle>;
  onLoad: () => void;
}) {
  const animated = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.15, 0.7, 1], [0, 0.45, 0.6, 1]),
    transform: [{ translateX: from * (1 - progress.value) }, { scaleX: interpolate(progress.value, [0, 1], [0.7, 1]) }],
  }));
  return <Animated.Image source={source} style={[style, animated]} fadeDuration={0} onLoad={onLoad} />;
}

const BLEED = 40;
const styles = StyleSheet.create({
  fill: { flex: 1 },
  fillAbs: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 },
  root: { ...StyleSheet.absoluteFill, zIndex: 100, elevation: 100 },
  flat: { backgroundColor: NATIVE_BG },
  center: { alignItems: "center", justifyContent: "center" },
});
