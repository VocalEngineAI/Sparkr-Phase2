import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { Voucher } from "@sparkr/shared";
import { colors, radii, shadows } from "@sparkr/ui";
import { Button, mix, money, Text, TILE_TONES, toneColors } from "../kit";

// A voucher drawn as a coupon ticket: a coloured slip with the kind written sideways on a
// left stub, a perforation, notches punched in both edges, the value big and text actions
// bottom-right. (No barcode or status pill: this is the business's view; customers get the
// scannable one, and a paused ticket simply fades.) Colours rotate through the theme tones;
// each slip fades from its tone into the next so neighbouring tickets differ without leaving
// the palette.

const NOTCH = 22;
const STUB = 44;
const LABEL_W = 80; // rotated label box: becomes its height on screen
const LABEL_H = 20;
const ACTION = "h-8 px-2.5 active:bg-white/20";
const ACTION_TEXT = "text-white group-active:text-white text-[11px] font-bold tracking-[1.5px]";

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

  return (
    <View style={[shadows.card, { borderRadius: radii.card, opacity: active ? 1 : 0.6 }]}>
      <LinearGradient
        colors={[from, to]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: radii.card, overflow: "hidden", flexDirection: "row" }}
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
            <Text className="text-white text-[12px] font-bold tracking-[4px]">{paid ? "PAID" : "FREE"}</Text>
          </View>
        </View>

        {/* Perforation: a dashed hairline. The dashes sit in an absolute layer so they follow
            the ticket's height (set by the body text) instead of dictating it. */}
        <View style={{ width: 1, marginVertical: NOTCH / 2 + 6 }}>
          <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 1, overflow: "hidden" }}>
            {Array.from({ length: 60 }).map((_, i) => (
              <View key={i} style={{ width: 1, height: 5, marginBottom: 5, backgroundColor: "rgba(255,255,255,0.55)" }} />
            ))}
          </View>
        </View>

        {/* Body */}
        <View className="flex-1 pl-4 pr-3 pt-3.5 pb-2.5">
          <View className="flex-row items-start">
            <View>
              <Text className="text-white text-[32px] font-extrabold leading-[38px]">{money(v.value)}</Text>
              <Text className="text-white/85 text-[11px] font-semibold tracking-wider -mt-0.5">
                {paid ? `FOR ${money(v.price ?? 0)}` : "FREE TO CLAIM"}
              </Text>
            </View>
            <View className="flex-1 pl-3 pt-0.5">
              <Text className="text-white text-[13px] font-bold leading-[17px]">
                {v.title}
              </Text>
              <Text className="text-white/80 text-[11px] leading-[15px] mt-1">
                {v.validity}
                {v.conditions ? `. ${v.conditions}` : ""}
              </Text>
            </View>
          </View>

          <View className="flex-row items-end justify-end mt-2">
            {/* White text buttons on the coloured slip; the ghost variant's pressed ink text and
                grey fill are overridden so the label stays white on a faint white wash. */}
            <View className="flex-row items-center">
              <Button variant="ghost" size="sm" className={ACTION} onPress={onEdit}>
                <Text className={ACTION_TEXT}>EDIT</Text>
              </Button>
              <Button variant="ghost" size="sm" className={ACTION} onPress={onToggle}>
                <Text className={ACTION_TEXT}>{active ? "PAUSE" : "RESUME"}</Text>
              </Button>
            </View>
          </View>
        </View>
      </LinearGradient>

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
