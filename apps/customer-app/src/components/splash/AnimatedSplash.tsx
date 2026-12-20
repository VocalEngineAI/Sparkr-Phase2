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
 *   the sparks pop over the "r" and the doodles come out from behind the word one after
 *   another as it grows to full size, each on one unbroken arc: out, over the top, and back in
 *   as the word sinks away → it springs back as the splash fades into the app.
 *
 * The wordmark is the one in the splash art (photos/25745.PNG), cut into a layer per letter
 * (assets/splash/sparkr/): every layer is the full wordmark frame, so they stack exactly, and
 * each letter is moved by its own offset. The doodles are the art's shapes, cut out one by one
 * (assets/splash/sparkr/doodles/) and scattered as a filled cloud around the word, the art's
 * own spots plus more at other distances and sizes, so they burst out as a ball like the
 * Rakuten launch; the soft wash in the art's top corner is its own static layer. Tap anywhere
 * to skip.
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
const GLOW = require("../../../assets/splash/sparkr/doodles/glow.png");
// The art's shapes, each with its crop size in art pixels. `spark` marks the little four-point
// stars, which spin rather than lean.
const SPRITE = {
  cutlery: { source: require("../../../assets/splash/sparkr/doodles/cutlery.png"), w: 137, h: 142 },
  tag: { source: require("../../../assets/splash/sparkr/doodles/tag.png"), w: 134, h: 110 },
  pin: { source: require("../../../assets/splash/sparkr/doodles/pin.png"), w: 92, h: 108 },
  bag: { source: require("../../../assets/splash/sparkr/doodles/bag.png"), w: 129, h: 138 },
  camera: { source: require("../../../assets/splash/sparkr/doodles/camera.png"), w: 143, h: 131 },
  calendar: { source: require("../../../assets/splash/sparkr/doodles/calendar.png"), w: 135, h: 137 },
  search: { source: require("../../../assets/splash/sparkr/doodles/search.png"), w: 104, h: 108 },
  spark1: { source: require("../../../assets/splash/sparkr/doodles/spark1.png"), w: 63, h: 64, spark: true },
  spark2: { source: require("../../../assets/splash/sparkr/doodles/spark2.png"), w: 64, h: 64, spark: true },
  spark3: { source: require("../../../assets/splash/sparkr/doodles/spark3.png"), w: 63, h: 61, spark: true },
  spark4: { source: require("../../../assets/splash/sparkr/doodles/spark4.png"), w: 63, h: 63, spark: true },
} as const;
type SpriteKind = keyof typeof SPRITE;
// Where each doodle rests: its centre's offset from the logo spot, in art pixels, and its size
// as a fraction of the sprite. The first eleven are the art's own placement; the rest fill the
// disc in, closer to the word and further out, smaller as they go. Nothing sits within the
// word's own box (about ±260 × ±150 around the logo at full size), and nothing further out
// than ±340 sideways, which is the edge of a tall phone's screen.
const DOODLES: { kind: SpriteKind; x: number; y: number; size?: number }[] = [
  // the art's ring
  { kind: "cutlery", x: -89, y: -234 },
  { kind: "tag", x: 242, y: -216 },
  { kind: "pin", x: -304, y: -95 },
  { kind: "bag", x: 312, y: 179 },
  { kind: "camera", x: -291, y: 206 },
  { kind: "calendar", x: 107, y: 274 },
  { kind: "search", x: -124, y: 324 },
  { kind: "spark1", x: 98, y: -294 },
  { kind: "spark2", x: -217, y: -155 },
  { kind: "spark3", x: 355, y: 36 },
  { kind: "spark4", x: 220, y: 315 },
  // close in, around the word
  { kind: "tag", x: -40, y: -162, size: 0.5 },
  { kind: "spark3", x: 150, y: -170, size: 0.8 },
  { kind: "search", x: 20, y: 185, size: 0.55 },
  { kind: "spark1", x: -190, y: 200, size: 0.7 },
  { kind: "calendar", x: 330, y: -80, size: 0.5 },
  { kind: "camera", x: -320, y: 60, size: 0.5 },
  { kind: "pin", x: 190, y: 160, size: 0.55 },
  { kind: "spark2", x: 280, y: -70, size: 0.8 },
  // further out
  { kind: "bag", x: -300, y: -400, size: 0.7 },
  { kind: "pin", x: 60, y: -470, size: 0.75 },
  { kind: "search", x: 300, y: -400, size: 0.65 },
  { kind: "spark4", x: -120, y: -420, size: 0.9 },
  { kind: "calendar", x: -330, y: -250, size: 0.7 },
  { kind: "cutlery", x: 300, y: 420, size: 0.7 },
  { kind: "tag", x: -300, y: 450, size: 0.7 },
  { kind: "camera", x: -60, y: 480, size: 0.7 },
  { kind: "spark1", x: 160, y: 520, size: 0.8 },
  { kind: "calendar", x: -230, y: 560, size: 0.6 },
  { kind: "spark2", x: 330, y: -520, size: 0.8 },
  { kind: "search", x: -300, y: -560, size: 0.6 },
  { kind: "spark3", x: 20, y: -610, size: 0.7 },
  { kind: "pin", x: -350, y: 330, size: 0.6 },
  { kind: "spark4", x: -130, y: 620, size: 0.7 },
  { kind: "bag", x: 90, y: 640, size: 0.6 },
  { kind: "cutlery", x: -200, y: -620, size: 0.6 },
];
// Burst order: nearest the word first, so the cloud grows outward like a ball.
const RANK: number[] = [];
DOODLES.map((d, i) => ({ i, r: Math.hypot(d.x, d.y) }))
  .sort((a, b) => a.r - b.r)
  .forEach((d, rank) => (RANK[d.i] = rank));
const GLOW_BOX = { x: 0, y: 0, w: 371, h: 504 };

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
// `start` is the native splash's S (1 = the size app.json draws it, so the hand-off is seamless);
// `full` is the word a touch under that, and the pop overshoots it by the same tenth.
const SCALE = { start: 1, drawn: 0.62, full: 0.88, sunk: 0.3, popped: 0.97 };
// The doodles' own choreography. Each travels one unbroken arc, like something tossed: out
// from behind the word (starting `from` of the way to its spot), slowing as it reaches it,
// turning over the top and coming back in along the same line, faster as it goes. Each arc
// takes `duration`; they leave one `stagger` apart in order of distance (nearest first), first
// out first back, timed so the last is back as the word finishes sinking. `hang` shapes the
// arc: 2 is a plain parabola, higher spends longer near the top. `tilt` is how far a shape
// leans while on the move, upright at the top.
const DOODLE = { from: 0.25, stagger: 14, duration: 950, hang: 2.4, tilt: 18 };
const IMAGE_COUNT = 8 + DOODLES.length + 1; // shadow, 5 letters, sparks, S + the doodles + glow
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
  // When the doodles set off and when the last must be back, in ms after the timeline starts;
  // set as it starts so every <Doodle> schedules itself off the same clock.
  const [cues, setCues] = useState<{ outAt: number; inBy: number } | null>(null);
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
    // `doodles` only fades the glow (and, with reduced motion, the shapes); each shape's own
    // arc runs in <Doodle> between these cues.
    doodles.value = withDelay(
      unfoldAt + 60,
      withSequence(
        withTiming(1, t(T.grow, GLIDE)),
        withDelay(sinkAt - (unfoldAt + 60 + T.grow), withTiming(0, t(T.sink - 80, SINK))),
      ),
    );
    setCues({ outAt: unfoldAt + 60, inBy: sinkAt + T.sink - 80 });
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
  const glowStyle = useAnimatedStyle(() => ({ opacity: doodles.value }));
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
          {/* The art, piece by piece, each placed from the screen centre (the art's logo spot). */}
          <View style={full}>
            <Animated.Image
              source={GLOW}
              style={[artBox(GLOW_BOX, fullW, fullH, cover), glowStyle]}
              fadeDuration={0} // Android fades images in over 300ms by default
              onLoad={onImageLoad}
            />
            {DOODLES.map((d, i) => (
              <Doodle
                key={i}
                index={i}
                doodle={d}
                centre={{ x: fullW / 2, y: fullH / 2 }}
                cover={cover}
                cues={cues}
                still={reduceMotion}
                fade={doodles}
                onLoad={onImageLoad}
              />
            ))}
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

/**
 * Where a crop of the art sits on screen: the art is scaled to cover the screen and placed so
 * its logo spot is the screen centre, the same way the wordmark is centred.
 */
function artBox(box: { x: number; y: number; w: number; h: number }, fullW: number, fullH: number, cover: number) {
  return {
    position: "absolute" as const,
    left: fullW / 2 + (box.x - ART.w / 2 - ART.logoDx) * cover,
    top: fullH / 2 + (box.y - ART.h / 2 - ART.logoDy) * cover,
    width: box.w * cover,
    height: box.h * cover,
  };
}

/**
 * One doodle. `arc` runs 0 → 1 once, linearly, from the moment it sets off to the moment it is
 * back; the style turns that into the out-and-in path, so there is no hold at the top and no
 * seam between going out and coming back. With reduced motion it only fades, with the glow.
 */
function Doodle({
  index,
  doodle,
  centre,
  cover,
  cues,
  still,
  fade,
  onLoad,
}: {
  index: number;
  doodle: (typeof DOODLES)[number];
  centre: { x: number; y: number }; // the screen centre (the logo spot) in the layer's coordinates
  cover: number;
  cues: { outAt: number; inBy: number } | null;
  still: boolean;
  fade: SharedValue<number>;
  onLoad: () => void;
}) {
  const arc = useSharedValue(0);
  const sprite = SPRITE[doodle.kind];
  const spark = "spark" in sprite;
  const size = doodle.size ?? 1;
  const w = sprite.w * size * cover;
  const h = sprite.h * size * cover;
  // Its resting offset from the screen centre: the line it travels out and back along.
  const dx = doodle.x * cover;
  const dy = doodle.y * cover;
  const box = { position: "absolute" as const, left: centre.x + dx - w / 2, top: centre.y + dy - h / 2, width: w, height: h };
  const dir = index % 2 === 0 ? 1 : -1; // alternate the lean so they don't all tip one way

  useEffect(() => {
    if (!cues || still) return;
    // Counted back from when the last must be in, so a quicker arc starts later, not earlier.
    const outAt = Math.max(cues.outAt, cues.inBy - DOODLE.duration - (DOODLES.length - 1 - RANK[index]) * DOODLE.stagger);
    arc.value = withDelay(outAt, withTiming(1, { duration: DOODLE.duration, easing: Easing.linear }));
  }, [cues, still]);

  const style = useAnimatedStyle(() => {
    if (still) return { opacity: fade.value };
    // 0 at both ends, 1 at the top of the arc: fast off the mark, slowing to the turn, then
    // gathering speed on the way back in.
    const b = 1 - Math.pow(Math.abs(2 * arc.value - 1), DOODLE.hang);
    const away = 1 - b;
    const travel = 1 - DOODLE.from;
    if (spark) {
      // Sparks spin as they travel and are upright at the top.
      return {
        opacity: Math.min(1, b * 1.6),
        transform: [
          { translateX: -dx * travel * away },
          { translateY: -dy * travel * away },
          { rotate: `${dir * 90 * away}deg` },
          { scale: Math.max(0, b) },
        ],
      };
    }
    return {
      opacity: Math.min(1, b * 2),
      transform: [
        { translateX: -dx * travel * away },
        { translateY: -dy * travel * away },
        { rotate: `${dir * DOODLE.tilt * away}deg` },
        { scale: 0.35 + 0.65 * b },
      ],
    };
  });
  return <Animated.Image source={sprite.source} style={[box, style]} fadeDuration={0} onLoad={onLoad} />;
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
