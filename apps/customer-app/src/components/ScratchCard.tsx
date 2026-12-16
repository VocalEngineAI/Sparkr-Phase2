import React, { useEffect, useMemo, useRef, useState } from "react";
import { Modal, PanResponder, Pressable, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import Svg, { Circle, Defs, G, Line, LinearGradient as SvgGradient, Mask, Path, Rect, Stop, Text as SvgText } from "react-native-svg";
import type { PlaceDeal } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, Icon, Text } from "@sparkr/ui/components/kit";
import { DEAL_KIND } from "../lib/places";

// Scratch to reveal: flash deals and secret menu items a business has hidden (`deal.scratch`)
// pop up as a scratch card each time the customer opens that business's profile. The foil is
// an SVG layer masked by the finger's path, so scratching wipes it away where you rub. Under
// it sits only the offer (its headline and name, no details); once 80% of the foil is really cleared (measured on a
// fine grid, cell by cell under the finger) the rest fades off, and tapping the card again
// opens the deal's details.

/** Fits the narrowest phones (360dp less the scrim's 24px padding each side). */
const CARD_W = 300;
/** A little short of square. */
const CARD_H = 260;
const RADIUS = 24;
const BRUSH = 40;
/** Coverage grid: ~15px cells; a cell counts once its centre has been under the brush. */
const COLS = 20;
const ROWS = 13;
const REVEAL_AT = 0.8;

export function ScratchPopup({
  deal,
  placeName,
  onClose,
  onOpen,
}: {
  deal: PlaceDeal | null;
  placeName: string;
  /** Closed, with whether the deal was revealed and whether it closed to open the deal. */
  onClose: (revealed: boolean, opening: boolean) => void;
  /** Tapped again after revealing: show the deal's details. */
  onOpen: (deal: PlaceDeal) => void;
}) {
  const [revealed, setRevealed] = useState(false);
  if (!deal) return null;
  const close = (opening = false) => {
    onClose(revealed, opening);
    setRevealed(false);
  };
  const open = () => {
    close(true);
    // iOS can't present the deal sheet while this modal is still fading out.
    setTimeout(() => onOpen(deal), 350);
  };
  // No container: just the card over the dimmed app, like the Wallet's card pop-up, with a
  // close button above it and one line of white text under it.
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => close()}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
        {/* Backdrop scrim: tapping outside the card closes it. It sits behind the card as a
            sibling, not around it, so a scratch or tap on the card never reaches it (on web a
            click would otherwise bubble up and close the pop-up). */}
        <Pressable onPress={() => close()} accessibilityLabel="Close" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, backgroundColor: "rgba(10,20,35,0.72)" }} />
        <Animated.View entering={ZoomIn.duration(280).reduceMotion(ReduceMotion.System)} style={{ width: CARD_W }}>
          <View className="items-end mb-3">
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full bg-white/15 active:bg-white/25" onPress={() => close()} accessibilityLabel="Close">
              <Icon name="close" size={20} color={colors.white} />
            </Button>
          </View>
          <ScratchCard deal={deal} placeName={placeName} onReveal={() => setRevealed(true)} onOpen={open} />
          <Text className="text-[13px] font-semibold text-white/85 text-center mt-5">{revealed ? "Tap the card to see the details" : "Scratch the card to reveal"}</Text>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** The card: the headline underneath, the foil on top, scratched away by dragging across it. */
function ScratchCard({
  deal,
  placeName,
  onReveal,
  onOpen,
}: {
  deal: PlaceDeal;
  placeName: string;
  onReveal: () => void;
  onOpen: () => void;
}) {
  const k = DEAL_KIND[deal.kind];
  const [path, setPath] = useState("");
  const [done, setDone] = useState(false);
  const foil = useSharedValue(1);
  const foilStyle = useAnimatedStyle(() => ({ opacity: foil.value }));
  const pop = useSharedValue(0.85);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  // A soft band of light sweeps across the foil every few seconds until it's scratched.
  const sheen = useSharedValue(-1);
  const sheenStyle = useAnimatedStyle(() => ({ transform: [{ translateX: sheen.value * CARD_W * 1.4 }, { rotate: "20deg" }] }));
  useEffect(() => {
    sheen.value = withRepeat(withDelay(900, withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System })), -1, false);
  }, [sheen]);

  const hit = useRef(new Set<number>());
  const last = useRef<{ x: number; y: number } | null>(null);
  const finished = useRef(false);
  const maskId = useMemo(() => `scratch-${deal.id}`, [deal.id]);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    setDone(true);
    foil.value = withTiming(0, { duration: 420, reduceMotion: ReduceMotion.System });
    pop.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.back(2)), reduceMotion: ReduceMotion.System });
    onReveal();
  };

  /** Mark every grid cell whose centre lies under the brush at (x, y). */
  const stamp = (x: number, y: number) => {
    const r = BRUSH / 2;
    const cw = CARD_W / COLS;
    const ch = CARD_H / ROWS;
    for (let cx = Math.max(0, Math.floor((x - r) / cw)); cx <= Math.min(COLS - 1, Math.floor((x + r) / cw)); cx++) {
      for (let cy = Math.max(0, Math.floor((y - r) / ch)); cy <= Math.min(ROWS - 1, Math.floor((y + r) / ch)); cy++) {
        if (Math.hypot((cx + 0.5) * cw - x, (cy + 0.5) * ch - y) <= r) hit.current.add(cy * COLS + cx);
      }
    }
  };
  /** Brush along the segment from the last point, so a fast swipe leaves no unmarked gaps. */
  const scratchTo = (x: number, y: number, from: { x: number; y: number } | null) => {
    if (from) {
      const steps = Math.ceil(Math.hypot(x - from.x, y - from.y) / (BRUSH / 4));
      for (let i = 1; i <= steps; i++) stamp(from.x + ((x - from.x) * i) / steps, from.y + ((y - from.y) * i) / steps);
    } else stamp(x, y);
    if (hit.current.size / (COLS * ROWS) >= REVEAL_AT) finish();
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !finished.current,
        onMoveShouldSetPanResponder: () => !finished.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const { locationX: x, locationY: y } = e.nativeEvent;
          last.current = { x, y };
          setPath((p) => `${p} M ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + 0.1).toFixed(1)} ${y.toFixed(1)}`);
          scratchTo(x, y, null);
        },
        onPanResponderMove: (e) => {
          const { locationX: x, locationY: y } = e.nativeEvent;
          const prev = last.current;
          // Skip tiny moves so the path stays short.
          if (prev && Math.hypot(x - prev.x, y - prev.y) < 4) return;
          last.current = { x, y };
          setPath((p) => `${p} L ${x.toFixed(1)} ${y.toFixed(1)}`);
          scratchTo(x, y, prev);
        },
        onPanResponderRelease: () => {
          last.current = null;
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const box = { position: "absolute" as const, left: 0, top: 0, width: CARD_W, height: CARD_H };

  return (
    <View style={[shadows.card, { width: CARD_W, height: CARD_H, borderRadius: RADIUS }]}>
      <View style={{ width: CARD_W, height: CARD_H, borderRadius: RADIUS, overflow: "hidden" }}>
        {/* Underneath: only the headline, on a deep brand burst with confetti. */}
        <LinearGradient colors={[colors.primaryDeep, colors.deepBlue]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={box} />
        <Svg width={CARD_W} height={CARD_H} style={box}>
          {RAYS.map((a) => (
            <Line
              key={a}
              x1={CARD_W / 2}
              y1={CARD_H / 2}
              x2={CARD_W / 2 + Math.cos(a) * CARD_W}
              y2={CARD_H / 2 + Math.sin(a) * CARD_W}
              stroke="rgba(255,255,255,0.07)"
              strokeWidth={22}
            />
          ))}
          {CONFETTI.map(([x, y, r, c], i) => (
            <Circle key={i} cx={x * CARD_W} cy={y * CARD_H} r={r} fill={c} />
          ))}
        </Svg>
        <Animated.View style={[box, { alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }, popStyle]}>
          <Text className="text-[11px] font-bold tracking-[3px] text-gold">YOU UNLOCKED</Text>
          {/* Long headlines ("SECRET MENU") drop a size so they stay on one line. */}
          <Text
            className={deal.highlight.length > 9 ? "text-[34px] font-extrabold text-white text-center mt-1" : "text-[44px] font-extrabold text-white text-center mt-1"}
            style={{ lineHeight: deal.highlight.length > 9 ? 38 : 48 }}
            numberOfLines={2}
            adjustsFontSizeToFit
          >
            {deal.highlight}
          </Text>
          {/* The offer itself, nothing more: schedule, limits and terms wait for the tap. */}
          <Text className="text-base font-bold text-white/90 text-center mt-2" numberOfLines={2}>
            {deal.title}
          </Text>
        </Animated.View>

        {/* The foil, with the finger's path cut out of it. */}
        <Animated.View pointerEvents="none" style={[box, foilStyle]}>
          <Svg width={CARD_W} height={CARD_H}>
            <Defs>
              <SvgGradient id={`${maskId}-foil`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={colors.cyan} />
                <Stop offset="0.45" stopColor={colors.primary} />
                <Stop offset="1" stopColor={colors.deepBlue} />
              </SvgGradient>
              <Mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={CARD_W} height={CARD_H}>
                <Rect x="0" y="0" width={CARD_W} height={CARD_H} fill="white" />
                {path ? <Path d={path} stroke="black" strokeWidth={BRUSH} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
              </Mask>
            </Defs>
            <G mask={`url(#${maskId})`}>
              <Rect x="0" y="0" width={CARD_W} height={CARD_H} fill={`url(#${maskId}-foil)`} />
              {/* Fine diagonal grain, like a real foil. */}
              {Array.from({ length: Math.ceil((CARD_W + CARD_H) / 18) + 1 }).map((_, i) => (
                <Line key={i} x1={i * 18 - CARD_H} y1={CARD_H} x2={i * 18} y2={0} stroke="rgba(255,255,255,0.08)" strokeWidth={6} />
              ))}
              {SPARKLES.map(([x, y, s], i) => (
                <Path key={i} d={sparkle(x * CARD_W, y * CARD_H, s)} fill="rgba(255,255,255,0.45)" />
              ))}
              {/* Inset dashed rim. */}
              <Rect x="10" y="10" width={CARD_W - 20} height={CARD_H - 20} rx={RADIUS - 8} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={1.5} strokeDasharray="6 5" />
              <SvgText x={CARD_W / 2} y={CARD_H / 2 - 2} fill={colors.white} fontSize="20" fontWeight="800" textAnchor="middle" letterSpacing="2.5">
                SCRATCH TO REVEAL
              </SvgText>
              <SvgText x={CARD_W / 2} y={CARD_H / 2 + 24} fill="rgba(255,255,255,0.85)" fontSize="12" fontWeight="600" textAnchor="middle">
                {`A ${k.label.toLowerCase()} from ${placeName}`}
              </SvgText>
            </G>
          </Svg>
          {/* The moving sheen (clipped by the card). */}
          {!done ? (
            <Animated.View style={[{ position: "absolute", top: -CARD_H / 2, left: CARD_W / 2 - 40, width: 80, height: CARD_H * 2 }, sheenStyle]}>
              <LinearGradient colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.28)", "rgba(255,255,255,0)"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
            </Animated.View>
          ) : null}
        </Animated.View>

        {/* Touch surface on top of everything: it has no children, so locationX/Y are card coordinates. */}
        {!done ? (
          <View {...responder.panHandlers} style={box} />
        ) : (
          // Revealed: tapping the card again opens the deal's details.
          <Button
            variant="ghost"
            // Transparent over the revealed offer: no grey fill on press or (web) hover.
            className="h-auto p-0 rounded-none bg-transparent active:bg-white/10 hover:bg-transparent"
            style={box}
            onPress={onOpen}
            accessibilityLabel={`${deal.highlight}, ${deal.title}. Tap for details`}
          >
            <View />
          </Button>
        )}
      </View>
    </View>
  );
}

/** Angles of the burst behind the headline. */
const RAYS = Array.from({ length: 12 }, (_, i) => (i * Math.PI * 2) / 12);
/** Confetti dots under the foil: [x, y] as fractions of the card, radius, colour. */
const CONFETTI: [number, number, number, string][] = [
  [0.1, 0.18, 4, colors.gold],
  [0.22, 0.82, 3, colors.coral],
  [0.86, 0.2, 5, colors.cyan],
  [0.92, 0.7, 3, colors.gold],
  [0.68, 0.9, 4, colors.green],
  [0.35, 0.12, 3, colors.cyan],
  [0.06, 0.58, 3, colors.green],
  [0.76, 0.1, 2.5, colors.coral],
];
/** Little four-point stars scattered on the foil: [x, y] as fractions of the card, size in px. */
const SPARKLES: [number, number, number][] = [
  [0.1, 0.22, 8],
  [0.2, 0.78, 5],
  [0.84, 0.26, 9],
  [0.9, 0.76, 6],
  [0.72, 0.86, 4],
  [0.32, 0.16, 4],
];
function sparkle(x: number, y: number, s: number) {
  const t = s * 0.28;
  return `M ${x} ${y - s} L ${x + t} ${y - t} L ${x + s} ${y} L ${x + t} ${y + t} L ${x} ${y + s} L ${x - t} ${y + t} L ${x - s} ${y} L ${x - t} ${y - t} Z`;
}
