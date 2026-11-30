import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from "react-native-reanimated";
import Svg, { Path, Polygon } from "react-native-svg";
import { colors } from "@sparkr/ui";

// The scattered shapes from the first screen of sample.jpeg. On the splash they burst out
// from the centre to their places; drawn without `burst` they just sit still. The big ones
// are anchored to the screen edges and sized from the screen width, so they bleed off the
// corners on any phone the way they do in the sample; the small ones float at fractions of
// the screen.

type Kind = "triangle" | "ring" | "pie" | "quarter" | "half" | "dot" | "plus" | "wave";

type Shape = {
  kind: Kind;
  color: string;
  /** Width (and height, except `half`) as a fraction of the screen width. */
  size: number;
  rotate?: number;
  // Position: edge offsets as fractions of the screen (negative bleeds off the edge), or a
  // centre at fractions of the screen for the floating bits.
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
  cx?: number;
  cy?: number;
};

const SHAPES: Shape[] = [
  // Edge-anchored, like the sample's first screen
  { kind: "quarter", color: colors.coral, size: 0.36, left: -0.04, bottom: -0.03 },
  { kind: "half", color: colors.blue, size: 0.3, left: 0.56, bottom: 0 },
  { kind: "triangle", color: colors.blue, size: 0.22, left: 0.07, top: 0.055, rotate: -12 },
  { kind: "pie", color: colors.peach, size: 0.22, right: -0.07, top: 0.3, rotate: 20 },
  { kind: "ring", color: colors.peach, size: 0.12, right: 0.12, top: 0.1 },
  // Floating
  { kind: "wave", color: colors.blue, size: 0.34, cx: 0.5, cy: 0.66 },
  { kind: "plus", color: colors.coral, size: 0.05, cx: 0.3, cy: 0.72, rotate: 15 },
  { kind: "plus", color: colors.blue, size: 0.045, cx: 0.72, cy: 0.28, rotate: -10 },
  { kind: "triangle", color: colors.peach, size: 0.08, cx: 0.4, cy: 0.86, rotate: 35 },
  { kind: "dot", color: colors.peach, size: 0.03, cx: 0.24, cy: 0.4 },
  { kind: "dot", color: colors.blue, size: 0.022, cx: 0.56, cy: 0.17 },
  { kind: "dot", color: colors.coral, size: 0.034, cx: 0.66, cy: 0.9 },
  { kind: "dot", color: colors.blue, size: 0.02, cx: 0.9, cy: 0.6 },
];

export const SHAPE_COUNT = SHAPES.length;

type Placed = { shape: Shape; left: number; top: number; w: number; h: number };

function place(shape: Shape, W: number, H: number): Placed {
  const w = Math.round(shape.size * W);
  const h = shape.kind === "half" ? Math.round(w / 2) : w;
  let left: number;
  let top: number;
  if (shape.cx !== undefined && shape.cy !== undefined) {
    left = shape.cx * W - w / 2;
    top = shape.cy * H - h / 2;
  } else {
    left = shape.left !== undefined ? shape.left * W : W - w - (shape.right ?? 0) * W;
    top = shape.top !== undefined ? shape.top * H : H - h - (shape.bottom ?? 0) * H;
  }
  return { shape, left, top, w, h };
}

/**
 * All the shapes, laid out for a `width` x `height` screen. `burst` animates each one from
 * the screen centre to its place (staggered by `stagger` ms) when it turns true; without it
 * they're drawn in place.
 */
export function ScatterShapes({
  width,
  height,
  burst,
  stagger = 55,
  opacity = 1,
}: {
  width: number;
  height: number;
  burst?: boolean;
  stagger?: number;
  opacity?: number;
}) {
  if (width <= 0 || height <= 0) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width, height, opacity }}>
      {SHAPES.map((s, i) => {
        const p = place(s, width, height);
        return burst === undefined ? (
          <View key={i} style={{ position: "absolute", left: p.left, top: p.top, width: p.w, height: p.h, transform: [{ rotate: `${s.rotate ?? 0}deg` }] }}>
            <Glyph shape={s} w={p.w} h={p.h} />
          </View>
        ) : (
          <BurstShape key={i} placed={p} go={burst} delay={i * stagger} width={width} height={height} />
        );
      })}
    </View>
  );
}

// One shape: starts at the screen centre, tiny and turned; springs out to its spot.
function BurstShape({ placed, go, delay, width, height }: { placed: Placed; go: boolean; delay: number; width: number; height: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    if (go) p.value = withDelay(delay, withSpring(1, { damping: 13, stiffness: 110, mass: 0.9 }));
  }, [go]);

  const fromX = width / 2 - placed.w / 2 - placed.left;
  const fromY = height / 2 - placed.h / 2 - placed.top;
  const rot = placed.shape.rotate ?? 0;

  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.value * 2),
    transform: [
      { translateX: fromX * (1 - p.value) },
      { translateY: fromY * (1 - p.value) },
      { scale: Math.max(0.01, p.value) },
      { rotate: `${rot + (1 - p.value) * 160}deg` },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: placed.left, top: placed.top, width: placed.w, height: placed.h }, style]}>
      <Glyph shape={placed.shape} w={placed.w} h={placed.h} />
    </Animated.View>
  );
}

function Glyph({ shape, w, h }: { shape: Shape; w: number; h: number }) {
  const c = shape.color;
  switch (shape.kind) {
    case "triangle":
      return (
        <Svg width={w} height={h} viewBox="0 0 100 100">
          <Polygon points="50,6 96,88 4,88" fill={c} />
        </Svg>
      );
    case "ring":
      return <View style={{ width: w, height: h, borderRadius: w / 2, borderWidth: w * 0.24, borderColor: c }} />;
    case "pie":
      // Three-quarter disc with a wedge missing, like the orange pie on the sample.
      return (
        <Svg width={w} height={h} viewBox="0 0 100 100">
          <Path d="M50 50 L50 2 A48 48 0 1 1 2 50 Z" fill={c} />
        </Svg>
      );
    case "quarter":
      // Right angle at the bottom-left, curve towards the top-right.
      return <View style={{ width: w, height: h, backgroundColor: c, borderTopRightRadius: w }} />;
    case "half":
      // Flat side down, so it sits on the bottom edge.
      return <View style={{ width: w, height: h, backgroundColor: c, borderTopLeftRadius: w / 2, borderTopRightRadius: w / 2 }} />;
    case "dot":
      return <View style={{ width: w, height: h, borderRadius: w / 2, backgroundColor: c }} />;
    case "plus":
      return (
        <View style={{ width: w, height: h, alignItems: "center", justifyContent: "center" }}>
          <View style={{ position: "absolute", width: w, height: 3, borderRadius: 2, backgroundColor: c }} />
          <View style={{ position: "absolute", width: 3, height: h, borderRadius: 2, backgroundColor: c }} />
        </View>
      );
    case "wave":
      return (
        <Svg width={w} height={h} viewBox="0 0 130 130">
          <Path d="M6 70 q 16 -24 32 0 t 32 0 t 32 0 t 22 0" stroke={c} strokeWidth={4} fill="none" strokeLinecap="round" />
        </Svg>
      );
  }
}
