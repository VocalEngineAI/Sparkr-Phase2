import React, { useEffect, useRef, useState } from "react";
import { Animated, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radii, shadows } from "../theme";
import { TextClassContext } from "./ui/text";
import { Button, mix, Text, TILE_TONES, toneColors } from "./kit";
import { cn } from "../lib/utils";

// A voucher drawn as a two-sided coupon ticket, the same in both apps. The front shows only
// what matters at a glance: the value, what it costs (or "free") and the name. Tapping flips
// it over to the details and the actions. Both faces share the ticket shape: a coloured slip,
// the kind written sideways on a left stub, a perforation and notches punched in both edges.
// Colours rotate through the theme tones by `index`; each slip fades from its tone into the
// next so neighbouring tickets differ without leaving the palette. Callers supply the words:
// the business app shows sales and Edit / Pause, the customer app validity and Buy / Claim.

const NOTCH = 22;
const STUB = 44;
const LABEL_W = 80; // rotated label box: becomes its height on screen
const LABEL_H = 20;
const MIN_H = 112;
const ACTION = "h-8 px-2.5 active:bg-white/20";
/** A face-sized ghost button: no padding, fill or pressed tint of its own. */
const FLIP = "h-auto p-0 rounded-card flex-col items-stretch justify-start bg-transparent active:bg-transparent active:opacity-95";
const ACTION_TEXT = "text-white group-active:text-white text-[11px] font-bold tracking-[1.5px]";

/** One face of the ticket: the slip, its stub and perforation, then the face's own body. */
function Slip({ from, to, stub, children }: { from: string; to: string; stub: string; children: React.ReactNode }) {
  return (
    <LinearGradient
      colors={[from, to]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: radii.card, overflow: "hidden", flexDirection: "row", minHeight: MIN_H }}
    >
      {/* Stub with the kind written sideways. A fixed-size box is rotated (not the text), so
          the label is laid out at LABEL_W wide and never clamped to the stub's width. */}
      <View style={{ width: STUB }}>
        <View
          style={{
            position: "absolute",
            width: LABEL_W,
            height: LABEL_H,
            left: (STUB - LABEL_W) / 2,
            top: "50%",
            marginTop: -LABEL_H / 2,
            alignItems: "center",
            justifyContent: "center",
            transform: [{ rotate: "-90deg" }],
          }}
        >
          <Text className="text-white text-[12px] font-bold tracking-[4px]">{stub}</Text>
        </View>
      </View>

      {/* Perforation: a dashed hairline in an absolute layer so it follows the slip's height. */}
      <View style={{ width: 1, marginVertical: NOTCH / 2 + 6 }}>
        <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 1, overflow: "hidden" }}>
          {Array.from({ length: 60 }).map((_, i) => (
            <View key={i} style={{ width: 1, height: 5, marginBottom: 5, backgroundColor: "rgba(255,255,255,0.55)" }} />
          ))}
        </View>
      </View>

      {children}
    </LinearGradient>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-start gap-3 py-1">
      <Text className="text-white/70 text-[11px] font-semibold w-20 pt-px">{label}</Text>
      <Text className="text-white text-[12px] font-semibold flex-1 leading-[16px]">{value}</Text>
    </View>
  );
}

export type TicketAction = { label: string; onPress: () => void };

export function FlipTicket({
  index,
  stub,
  value,
  price,
  title,
  subtitle,
  details,
  actions,
  dim,
  pageColor = colors.background,
}: {
  /** Position in the list; picks the tone. */
  index: number;
  /** Written sideways on the stub ("PAID", "FREE"). */
  stub: string;
  /** The big figure on the front ("$100"). */
  value: string;
  /** Small caps line under it ("FOR $85", "FREE TO CLAIM"). */
  price: string;
  title: string;
  /** Small line under the title (the business, in a list that mixes businesses). */
  subtitle?: string;
  /** Label / value rows on the back. */
  details: [string, string][];
  /** White text buttons at the bottom of the back. */
  actions: TicketAction[];
  /** Faded (a paused voucher). */
  dim?: boolean;
  /**
   * The page the ticket sits on, for the punched notches. The business app's page is
   * `background` (cream, the default); the customer app's is `paper`.
   */
  pageColor?: string;
}) {
  const tone = TILE_TONES[index % TILE_TONES.length];
  const next = TILE_TONES[(index + 1) % TILE_TONES.length];
  const from = toneColors(tone).fg;
  const to = mix(from, toneColors(next).fg, 0.45);

  // Flip: both faces are absolutely stacked. The wrapper's height follows whichever face is
  // showing (animated alongside the turn), so neither face leaves empty space.
  const rot = useRef(new Animated.Value(0)).current;
  const h = useRef(new Animated.Value(MIN_H)).current;
  const [flipped, setFlipped] = useState(false);
  const [frontH, setFrontH] = useState(0);
  const [backH, setBackH] = useState(0);
  const target = Math.max(flipped ? backH : frontH, MIN_H);
  const settled = useRef(false);
  useEffect(() => {
    if (!settled.current) {
      // First measurement: jump straight to size, no grow-in on mount.
      h.setValue(target);
      settled.current = frontH > 0;
      return;
    }
    Animated.timing(h, { toValue: target, duration: 260, useNativeDriver: false }).start();
  }, [target]);
  const flip = () => {
    const toValue = flipped ? 0 : 1;
    setFlipped(!flipped);
    Animated.spring(rot, { toValue, useNativeDriver: true, friction: 8, tension: 12 }).start();
  };
  const frontRotate = rot.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });
  const backRotate = rot.interpolate({ inputRange: [0, 1], outputRange: ["180deg", "360deg"] });
  const face = { position: "absolute" as const, top: 0, left: 0, right: 0, backfaceVisibility: "hidden" as const };

  // The face that's turned away takes no touches, so a tap always lands on the one you see.
  // The flip and the action buttons are siblings (never one button inside another, which the
  // web build rejects and which let a tap on BUY / EDIT flip the ticket as well).
  return (
    <View style={[shadows.card, { borderRadius: radii.card, opacity: dim ? 0.6 : 1 }]}>
      {/* The ghost button would turn its text to ink while pressed; the slip's text stays white. */}
      <TextClassContext.Provider value="text-white group-active:text-white">
        <Animated.View style={{ height: h }}>
          {/* Front: the essentials; tap to turn it over. */}
          <Animated.View
            pointerEvents={flipped ? "none" : "auto"}
            style={[face, { transform: [{ perspective: 1000 }, { rotateY: frontRotate }] }]}
            onLayout={(e) => setFrontH(e.nativeEvent.layout.height)}
          >
            <Button
              variant="ghost"
              className={FLIP}
              // A short delay so a scroll that starts on the ticket never shows it as pressed.
              unstable_pressDelay={120}
              onPress={flip}
              accessibilityLabel={`${title}, tap for details`}
            >
              <Slip from={from} to={to} stub={stub}>
                <View className="flex-1 flex-row items-center pl-4 pr-4 py-4">
                  <View>
                    <Text className="text-white text-[32px] font-extrabold leading-[38px]">{value}</Text>
                    <Text className="text-white/85 text-[11px] font-semibold tracking-wider -mt-0.5">{price}</Text>
                  </View>
                  <View className="flex-1 pl-6">
                    <Text className="text-white text-[14px] font-bold leading-[18px]">{title}</Text>
                    {subtitle ? (
                      <Text className="text-white/80 text-[11px] font-semibold mt-1" numberOfLines={1}>
                        {subtitle}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </Slip>
            </Button>
          </Animated.View>

          {/* Back: details (tap to turn back) and, beside them rather than inside, the actions */}
          <Animated.View
            pointerEvents={flipped ? "auto" : "none"}
            style={[face, { transform: [{ perspective: 1000 }, { rotateY: backRotate }] }]}
            onLayout={(e) => setBackH(e.nativeEvent.layout.height)}
          >
            <Slip from={from} to={to} stub={stub}>
              <View className="flex-1 pb-2">
                <Button variant="ghost" className={cn(FLIP, "rounded-none pl-4 pr-3 pt-3.5")} onPress={flip} accessibilityLabel={`${title}, showing details. Tap to turn back`}>
                  {details.map(([label, v]) => (
                    <DetailRow key={label} label={label} value={v} />
                  ))}
                </Button>
                {/* White text buttons on the coloured slip; the ghost variant's pressed ink text and
                    grey fill are overridden so the label stays white on a faint white wash. */}
                <View className="flex-row items-center justify-end mt-1 pr-3">
                  {actions.map((a) => (
                    <Button key={a.label} variant="ghost" size="sm" className={ACTION} onPress={a.onPress}>
                      <Text className={ACTION_TEXT}>{a.label}</Text>
                    </Button>
                  ))}
                </View>
              </View>
            </Slip>
          </Animated.View>
        </Animated.View>
      </TextClassContext.Provider>

      {/* Notches punched in the edges, in the page colour (each app's own page). */}
      {[-NOTCH / 2, undefined].map((left, i) => (
        <View
          key={i}
          pointerEvents="none"
          style={{
            position: "absolute",
            top: "50%",
            marginTop: -NOTCH / 2,
            left,
            right: left === undefined ? -NOTCH / 2 : undefined,
            width: NOTCH,
            height: NOTCH,
            borderRadius: NOTCH / 2,
            backgroundColor: pageColor,
          }}
        />
      ))}
    </View>
  );
}
