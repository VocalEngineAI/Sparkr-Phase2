import React, { useEffect, useRef, useState } from "react";
import { Animated, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { Voucher } from "@sparkr/shared";
import { colors, radii, shadows } from "@sparkr/ui";
import { BottomSheet } from "../BottomSheet";
import { TextClassContext } from "../../ui/text";
import { Button, mix, money, Text, TILE_TONES, toneColors } from "../kit";

// A voucher drawn as a two-sided coupon ticket. The front shows only what matters at a
// glance: the value, what the customer pays (or "free") and the name. Tapping flips it
// over to the details (validity, conditions, sales) and the Edit / Pause actions. Both
// faces share the ticket shape: a coloured slip, the kind written sideways on a left stub,
// a perforation and notches punched in both edges. Colours rotate through the theme tones;
// each slip fades from its tone into the next so neighbouring tickets differ without
// leaving the palette. (No barcode: customers get the scannable one.)

const NOTCH = 22;
const STUB = 44;
const LABEL_W = 80; // rotated label box: becomes its height on screen
const LABEL_H = 20;
const MIN_H = 112;
const ACTION = "h-8 px-2.5 active:bg-white/20";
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

export function VoucherTicket({
  v,
  index,
  onEdit,
  onToggle,
}: {
  v: Voucher;
  /** Position in the list; picks the tone. */
  index: number;
  onEdit: () => void;
  onToggle: () => void;
}) {
  const tone = TILE_TONES[index % TILE_TONES.length];
  const next = TILE_TONES[(index + 1) % TILE_TONES.length];
  const from = toneColors(tone).fg;
  const to = mix(from, toneColors(next).fg, 0.45);
  const paid = v.kind === "paid";
  const active = v.status === "active";
  const stub = paid ? "PAID" : "FREE";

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

  return (
    <View style={[shadows.card, { borderRadius: radii.card, opacity: active ? 1 : 0.6 }]}>
      <Button
        variant="ghost"
        className="h-auto p-0 rounded-card flex-col items-stretch justify-start active:bg-transparent active:opacity-95"
        // A short delay so a scroll that starts on the ticket never shows it as pressed.
        unstable_pressDelay={120}
        onPress={flip}
        accessibilityLabel={`${v.title}, ${flipped ? "showing details" : "tap for details"}`}
      >
        {/* The ghost button would turn its text to ink while pressed; the slip's text stays white. */}
        <TextClassContext.Provider value="text-white group-active:text-white">
        <Animated.View style={{ height: h }}>
        {/* Front: the essentials */}
        <Animated.View style={[face, { transform: [{ perspective: 1000 }, { rotateY: frontRotate }] }]} onLayout={(e) => setFrontH(e.nativeEvent.layout.height)}>
          <Slip from={from} to={to} stub={stub}>
            <View className="flex-1 flex-row items-center pl-4 pr-4 py-4">
              <View>
                <Text className="text-white text-[32px] font-extrabold leading-[38px]">{money(v.value)}</Text>
                <Text className="text-white/85 text-[11px] font-semibold tracking-wider -mt-0.5">{paid ? `FOR ${money(v.price ?? 0)}` : "FREE TO CLAIM"}</Text>
              </View>
              <View className="flex-1 pl-6">
                <Text className="text-white text-[14px] font-bold leading-[18px]">{v.title}</Text>
              </View>
            </View>
          </Slip>
        </Animated.View>

        {/* Back: details and actions */}
        <Animated.View style={[face, { transform: [{ perspective: 1000 }, { rotateY: backRotate }] }]} onLayout={(e) => setBackH(e.nativeEvent.layout.height)}>
          <Slip from={from} to={to} stub={stub}>
            <View className="flex-1 pl-4 pr-3 pt-3.5 pb-2">
              <DetailRow label="Valid" value={v.validity} />
              {v.conditions ? <DetailRow label="Conditions" value={v.conditions} /> : null}
              <DetailRow label={paid ? "Sold" : "Claimed"} value={v.sold ? `${v.sold} · ${v.redeemed} redeemed` : "None yet"} />
              {paid ? <DetailRow label="Revenue" value={money(v.revenue)} /> : null}
              <DetailRow label="Status" value={active ? "On sale" : "Paused"} />
              {/* White text buttons on the coloured slip; the ghost variant's pressed ink text and
                  grey fill are overridden so the label stays white on a faint white wash. */}
              <View className="flex-row items-center justify-end mt-1">
                <Button variant="ghost" size="sm" className={ACTION} onPress={onEdit}>
                  <Text className={ACTION_TEXT}>EDIT</Text>
                </Button>
                <Button variant="ghost" size="sm" className={ACTION} onPress={onToggle}>
                  <Text className={ACTION_TEXT}>{active ? "PAUSE" : "RESUME"}</Text>
                </Button>
              </View>
            </View>
          </Slip>
        </Animated.View>
        </Animated.View>
        </TextClassContext.Provider>
      </Button>

      {/* Notches punched in the edges, in the page colour */}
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
            backgroundColor: colors.background,
          }}
        />
      ))}
    </View>
  );
}

const HELP: { title: string; text: string }[] = [
  { title: "Flip a ticket", text: "Tap a voucher to turn it over for its validity, conditions and sales. Tap again to flip it back." },
  { title: "Edit or pause", text: "Both buttons are on the back of the ticket. A paused voucher fades and stops being offered until you resume it." },
  { title: "Delete", text: "Open Edit on the back of the ticket and use Delete at the bottom of the sheet." },
  { title: "New voucher", text: "Use New in the top-right corner. Paid vouchers are bought upfront; free ones are claimed and redeemed in store." },
];

/** The "i" sheet beside the vouchers: how to flip, edit, pause, delete and add. */
export function VoucherHelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Vouchers" subtitle="How this section works">
      <View className="pb-3">
        {HELP.map((h, i) => (
          <View key={h.title} className={`py-3.5${i > 0 ? " border-t border-border" : ""}`}>
            <Text className="font-bold">{h.title}</Text>
            <Text className="text-sm text-textMuted mt-0.5 leading-5">{h.text}</Text>
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}
