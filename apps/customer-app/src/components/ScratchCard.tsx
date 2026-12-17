import React, { useEffect, useMemo, useRef, useState } from "react";
import { Modal, PanResponder, Pressable, View } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient as SvgGradient, Mask, Path, RadialGradient, Rect, Stop, Text as SvgText } from "react-native-svg";
import type { PlaceDeal } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, Icon, mix, Text } from "@sparkr/ui/components/kit";
import { DEAL_KIND } from "../lib/places";

// Scratch to reveal: flash deals and secret menu items a business has hidden (`deal.scratch`)
// pop up as a scratch card each time the customer opens that business's profile. The foil is
// an SVG layer masked by the finger's path, so scratching wipes it away where you rub. Under
// it sits only the offer (its headline and name, no details); once 80% of the foil is really cleared (measured on a
// fine grid, cell by cell under the finger) the rest fades off, and tapping the card again
// opens the deal's details.
//
// Every scratch card is loud, with a pulsing glow and a slowly turning burst behind it, but the
// two kinds have their own shape and look: a flash deal is a ticket with zig-zag "electric"
// sides, gold-to-coral with a lightning bolt; a secret menu item is a stamp-edged "VIP pass"
// (scalloped all round), ink and gold with a keyhole.

/** Fits the narrowest phones (360dp less the scrim's 24px padding each side). */
const CARD_W = 300;
/** A little short of square. */
const CARD_H = 260;
const BRUSH = 40;
/** Coverage grid: ~15px cells; a cell counts once its centre has been under the brush. */
const COLS = 20;
const ROWS = 13;
const REVEAL_AT = 0.8;
/** Flash card: depth and count of the zig-zag teeth down each side. */
const TOOTH = 11;
const TEETH = 9;

const AnimatedRect = Animated.createAnimatedComponent(Rect);

/** The card's outline: straight top and bottom, zig-zag sides. */
function flashShape(w: number, h: number) {
  const step = h / TEETH;
  let d = `M ${TOOTH} 0 L ${w - TOOTH} 0`;
  for (let i = 0; i < TEETH; i++) d += ` L ${w} ${step * i + step / 2} L ${w - TOOTH} ${step * (i + 1)}`;
  d += ` L ${TOOTH} ${h}`;
  for (let i = TEETH; i > 0; i--) d += ` L 0 ${step * i - step / 2} L ${TOOTH} ${step * (i - 1)}`;
  return `${d} Z`;
}
const FLASH_SHAPE = flashShape(CARD_W, CARD_H);

/** Secret menu card's outline: a stamp, every edge scalloped outward in half-circles. */
const SCALLOP = 10;
function secretShape(w: number, h: number) {
  const m = SCALLOP;
  const nx = Math.max(1, Math.round((w - 2 * m) / (2 * m)));
  const ny = Math.max(1, Math.round((h - 2 * m) / (2 * m)));
  const lx = (w - 2 * m) / nx;
  const ly = (h - 2 * m) / ny;
  // Clockwise; each arc (sweep 1) bulges outward from the edge it runs along.
  let d = `M ${m} ${m}`;
  for (let i = 1; i <= nx; i++) d += ` A ${lx / 2} ${lx / 2} 0 0 1 ${(m + lx * i).toFixed(2)} ${m}`;
  for (let i = 1; i <= ny; i++) d += ` A ${ly / 2} ${ly / 2} 0 0 1 ${w - m} ${(m + ly * i).toFixed(2)}`;
  for (let i = 1; i <= nx; i++) d += ` A ${lx / 2} ${lx / 2} 0 0 1 ${(w - m - lx * i).toFixed(2)} ${h - m}`;
  for (let i = 1; i <= ny; i++) d += ` A ${ly / 2} ${ly / 2} 0 0 1 ${m} ${(h - m - ly * i).toFixed(2)}`;
  return `${d} Z`;
}
const SECRET_SHAPE = secretShape(CARD_W, CARD_H);

/** Palettes: the underneath (behind the headline) and the foil, per card. */
const LOOK = {
  flash: {
    under: [mix(colors.coral, colors.ink, 0.15), mix(colors.coral, colors.ink, 0.55)] as const,
    foil: [colors.gold, mix(colors.gold, colors.coral, 0.45), colors.coral] as const,
    foilInk: colors.ink,
    foilSoft: mix(colors.ink, colors.gold, 0.25),
    eyebrow: colors.gold,
  },
  secret: {
    under: [mix(colors.ink, colors.deepBlue, 0.25), colors.ink] as const,
    foil: [mix(colors.ink, colors.slate, 0.55), colors.ink, mix(colors.ink, "#000000", 0.35)] as const,
    foilInk: colors.gold,
    foilSoft: mix(colors.gold, colors.white, 0.45),
    eyebrow: colors.gold,
  },
};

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
  const flash = deal.kind === "flash";
  const look = flash ? LOOK.flash : LOOK.secret;
  const shape = flash ? FLASH_SHAPE : SECRET_SHAPE;
  // The dashed rim inside the edge, in the card's own shape.
  const rim = flash ? flashShape(CARD_W - 28, CARD_H - 28) : secretShape(CARD_W - 28, CARD_H - 28);
  // A soft band of light sweeps across the foil every few seconds until it's scratched. It is
  // drawn inside the foil's SVG so the card's shape (and the scratches) clip it.
  const sheen = useSharedValue(-1);
  const sheenProps = useAnimatedProps(() => ({ x: CARD_W / 2 - 40 + sheen.value * CARD_W * 1.4 }));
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

  // One touch surface for the card's whole life. Swapping it for a button at the moment of the
  // reveal (mid-gesture) left the responder system pointing at a view that had gone, so the
  // first tap after revealing was swallowed. Now a touch that starts on the revealed card and
  // barely moves is a tap, and opens the deal.
  const tapFrom = useRef<{ x: number; y: number } | null>(null);
  const openRef = useRef(onOpen);
  openRef.current = onOpen;
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const { locationX: x, locationY: y } = e.nativeEvent;
          if (finished.current) {
            tapFrom.current = { x, y };
            return;
          }
          tapFrom.current = null;
          last.current = { x, y };
          setPath((p) => `${p} M ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + 0.1).toFixed(1)} ${y.toFixed(1)}`);
          scratchTo(x, y, null);
        },
        onPanResponderMove: (e) => {
          if (finished.current) return;
          const { locationX: x, locationY: y } = e.nativeEvent;
          const prev = last.current;
          // Skip tiny moves so the path stays short.
          if (prev && Math.hypot(x - prev.x, y - prev.y) < 4) return;
          last.current = { x, y };
          setPath((p) => `${p} L ${x.toFixed(1)} ${y.toFixed(1)}`);
          scratchTo(x, y, prev);
        },
        onPanResponderRelease: (_, g) => {
          last.current = null;
          // Only a touch that began after the reveal counts, so the scratch that reveals it doesn't also open it.
          if (tapFrom.current && Math.hypot(g.dx, g.dy) < 10) openRef.current();
          tapFrom.current = null;
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const box = { position: "absolute" as const, left: 0, top: 0, width: CARD_W, height: CARD_H };

  const clipId = `${maskId}-shape`;
  // The card is clipped to its zig-zag outline inside the SVGs (a View can only round its
  // corners), so it has no rectangular shadow; its glow stands in for one.
  const card = (
    <View style={{ width: CARD_W, height: CARD_H }}>
      <View style={{ width: CARD_W, height: CARD_H, overflow: "hidden" }}>
        {/* Underneath: only the headline, on a deep burst with confetti. */}
        <Svg width={CARD_W} height={CARD_H} style={box}>
          <Defs>
            <SvgGradient id={`${maskId}-under`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={look.under[0]} />
              <Stop offset="1" stopColor={look.under[1]} />
            </SvgGradient>
            <ClipPath id={clipId}>
              <Path d={shape} />
            </ClipPath>
          </Defs>
          <G clipPath={`url(#${clipId})`}>
            <Rect x="0" y="0" width={CARD_W} height={CARD_H} fill={`url(#${maskId}-under)`} />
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
          </G>
        </Svg>
        <Animated.View style={[box, { alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }, popStyle]}>
          <Text className="text-[11px] font-bold tracking-[3px]" style={{ color: look.eyebrow }}>
            {`${k.label.toUpperCase()} UNLOCKED`}
          </Text>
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
                <Stop offset="0" stopColor={look.foil[0]} />
                <Stop offset="0.45" stopColor={look.foil[1]} />
                <Stop offset="1" stopColor={look.foil[2]} />
              </SvgGradient>
              <SvgGradient id={`${maskId}-sheen`} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.45} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </SvgGradient>
              <ClipPath id={`${clipId}-foil`}>
                <Path d={shape} />
              </ClipPath>
              <Mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={CARD_W} height={CARD_H}>
                <Rect x="0" y="0" width={CARD_W} height={CARD_H} fill="white" />
                {path ? <Path d={path} stroke="black" strokeWidth={BRUSH} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
              </Mask>
            </Defs>
            <G clipPath={`url(#${clipId}-foil)`}>
              <G mask={`url(#${maskId})`}>
                <Rect x="0" y="0" width={CARD_W} height={CARD_H} fill={`url(#${maskId}-foil)`} />
                {/* Fine diagonal grain, like a real foil. */}
                {Array.from({ length: Math.ceil((CARD_W + CARD_H) / 18) + 1 }).map((_, i) => (
                  <Line key={i} x1={i * 18 - CARD_H} y1={CARD_H} x2={i * 18} y2={0} stroke="rgba(255,255,255,0.08)" strokeWidth={6} />
                ))}
                {SPARKLES.map(([x, y, s], i) => (
                  <Path key={i} d={sparkle(x * CARD_W, y * CARD_H, s)} fill={flash ? "rgba(255,255,255,0.45)" : "rgba(242,179,61,0.55)"} />
                ))}
                {/* The kind's mark over the words (a bolt for a flash deal, a gold keyhole for a
                    secret menu item), and a dashed rim following the card's edge. */}
                {flash ? (
                  <Path d={bolt(CARD_W / 2, CARD_H / 2 - 52, 30)} fill={colors.white} stroke={look.foilInk} strokeWidth={2} strokeLinejoin="round" />
                ) : (
                  <Path d={keyhole(CARD_W / 2, CARD_H / 2 - 52, 30)} fill={colors.gold} />
                )}
                <Path d={rim} transform="translate(14 14)" fill="none" stroke={flash ? "rgba(255,255,255,0.6)" : mix(colors.gold, colors.ink, 0.25)} strokeWidth={1.5} strokeDasharray="6 5" />
                <SvgText x={CARD_W / 2} y={CARD_H / 2 + 14} fill={look.foilInk} fontSize="20" fontWeight="800" textAnchor="middle" letterSpacing="2.5">
                  {k.label.toUpperCase()}
                </SvgText>
                <SvgText x={CARD_W / 2} y={CARD_H / 2 + 38} fill={look.foilSoft} fontSize="12" fontWeight="600" textAnchor="middle">
                  {`Scratch to reveal · ${placeName}`}
                </SvgText>
                {/* The moving sheen. */}
                {!done ? (
                  <G transform={`rotate(20 ${CARD_W / 2} ${CARD_H / 2})`}>
                    <AnimatedRect animatedProps={sheenProps} y={-CARD_H / 2} width={80} height={CARD_H * 2} fill={`url(#${maskId}-sheen)`} />
                  </G>
                ) : null}
            </G>
            </G>
          </Svg>
        </Animated.View>

        {/* Touch surface on top of everything: it has no children, so locationX/Y are card
            coordinates. Scratches before the reveal, a tap after it opens the deal. */}
        <View
          {...responder.panHandlers}
          style={box}
          accessible={done}
          accessibilityRole={done ? "button" : undefined}
          accessibilityLabel={done ? `${deal.highlight}, ${deal.title}. Tap for details` : "Scratch card"}
          onAccessibilityTap={done ? onOpen : undefined}
        />
      </View>
    </View>
  );
  return <FlashGlow burst={flash ? [colors.gold, colors.coral] : [colors.gold, colors.cyan]}>{card}</FlashGlow>;
}

/** Behind the card: a gold glow that pulses and a burst of light that slowly turns. */
function FlashGlow({ children, burst }: { children: React.ReactNode; burst: [string, string] }) {
  const pulse = useSharedValue(0);
  const spin = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }), -1, true);
    spin.value = withRepeat(withTiming(1, { duration: 14000, easing: Easing.linear, reduceMotion: ReduceMotion.System }), -1, false);
  }, [pulse, spin]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: 0.55 + pulse.value * 0.45, transform: [{ scale: 0.94 + pulse.value * 0.1 }] }));
  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 360}deg` }] }));
  const G_SIZE = CARD_W * 1.6;
  const at = { position: "absolute" as const, left: (CARD_W - G_SIZE) / 2, top: (CARD_H - G_SIZE) / 2, width: G_SIZE, height: G_SIZE };
  return (
    <View style={{ width: CARD_W, height: CARD_H }}>
      <Animated.View pointerEvents="none" style={[at, spinStyle]}>
        <Svg width={G_SIZE} height={G_SIZE}>
          {RAYS.map((a, i) => (
            <Path
              key={a}
              d={`M ${G_SIZE / 2} ${G_SIZE / 2} L ${G_SIZE / 2 + Math.cos(a - 0.09) * G_SIZE / 2} ${G_SIZE / 2 + Math.sin(a - 0.09) * G_SIZE / 2} L ${G_SIZE / 2 + Math.cos(a + 0.09) * G_SIZE / 2} ${G_SIZE / 2 + Math.sin(a + 0.09) * G_SIZE / 2} Z`}
              fill={i % 2 ? burst[0] : burst[1]}
              opacity={0.22}
            />
          ))}
        </Svg>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[at, glowStyle]}>
        <Svg width={G_SIZE} height={G_SIZE}>
          <Defs>
            <RadialGradient id="flash-glow" cx="50%" cy="50%" r="50%">
              <Stop offset="0.35" stopColor={colors.gold} stopOpacity={0.75} />
              <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={G_SIZE / 2} cy={G_SIZE / 2} r={G_SIZE / 2} fill="url(#flash-glow)" />
        </Svg>
      </Animated.View>
      {children}
    </View>
  );
}

/** A keyhole centred on (x, y), `s` px from its middle to its top and bottom. */
function keyhole(x: number, y: number, s: number) {
  const r = s * 0.45;
  const cy = y - s * 0.35;
  // Round head, then the tapering slot below it.
  return `M ${x - r} ${cy} A ${r} ${r} 0 1 1 ${x + r * 0.55} ${cy + r * 0.83} L ${x + s * 0.4} ${y + s} L ${x - s * 0.4} ${y + s} L ${x - r * 0.55} ${cy + r * 0.83} A ${r} ${r} 0 0 1 ${x - r} ${cy} Z`;
}

/** A lightning bolt centred on (x, y), `s` px from its middle to its tips. */
function bolt(x: number, y: number, s: number) {
  const p = (dx: number, dy: number) => `${(x + dx * s).toFixed(1)} ${(y + dy * s).toFixed(1)}`;
  return `M ${p(0.15, -1)} L ${p(-0.55, 0.12)} L ${p(-0.05, 0.12)} L ${p(-0.2, 1)} L ${p(0.55, -0.15)} L ${p(0.05, -0.15)} L ${p(0.3, -1)} Z`;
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
