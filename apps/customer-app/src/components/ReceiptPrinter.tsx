import React, { useEffect, useState } from "react";
import { Modal, useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeIn, ReduceMotion, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import type { OwnedTicket, PlaceEvent } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, Icon, money, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { whenLabel } from "./EventCards";

// Shown once, right after a ticket purchase: a full screen over the new ticket where a printer
// feeds the receipt out of its slot, then "View my tickets" closes it onto the ticket page.
// Drawn from Views (no artwork), sized to the window so the printer and the whole receipt fit
// on any phone. The receipt sits in a clipped well under the slot and slides down out of it.

const PRINT_MS = 2400;
const TEETH = 14;

export function ReceiptPrinter({ visible, onDone, ticket, event }: { visible: boolean; onDone: () => void; ticket: OwnedTicket; event?: PlaceEvent }) {
  const { width, height } = useWindowDimensions();
  const reduce = useReducedMotion();
  const W = Math.min(320, width - 48);
  const paperW = W - 48;
  // Printer (≈110) + receipt + heading and button (≈170) must fit the window.
  const paperH = Math.max(290, Math.min(330, height - 330));
  const feed = useSharedValue(reduce ? 0 : -paperH);
  const light = useSharedValue(1);
  const [done, setDone] = useState(reduce);

  useEffect(() => {
    if (!visible || reduce) return;
    feed.value = -paperH;
    light.value = withRepeat(withSequence(withTiming(0.25, { duration: 260 }), withTiming(1, { duration: 260 })), -1);
    feed.value = withTiming(0, { duration: PRINT_MS, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }, (finished) => {
      if (finished) runOnJS(setDone)(true);
    });
  }, [visible, reduce, paperH, feed, light]);

  useEffect(() => {
    if (done) light.value = withTiming(1, { duration: 200 });
  }, [done, light]);

  const paperStyle = useAnimatedStyle(() => ({ transform: [{ translateY: feed.value }] }));
  const lightStyle = useAnimatedStyle(() => ({ opacity: light.value }));

  const subtotal = ticket.paid + (ticket.discount ?? 0);
  const rows: [string, string, boolean?][] = [
    [`${ticket.qty} × ${money(subtotal / ticket.qty, true)}`, money(subtotal, true)],
    ...(ticket.discount ? [[`Code ${ticket.promoCode}`, `−${money(ticket.discount, true)}`, true] as [string, string, boolean]] : []),
  ];

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={onDone}>
      <View className="flex-1 items-center justify-center bg-paper px-6">
        <Text className="text-[22px] font-extrabold text-center">{done ? "You're all set" : "Printing your receipt…"}</Text>
        <Text className="text-sm text-textMuted text-center mt-1 mb-6">{done ? `A copy went to ${ticket.email}` : "Payment successful"}</Text>

        {/* Printer body: ink casing, a lighter lid, the status light and the paper slot. */}
        <View style={[{ width: W, height: 96, borderRadius: 24, backgroundColor: colors.text, zIndex: 2 }, shadows.card]}>
          <View style={{ position: "absolute", top: 12, left: 16, right: 16, height: 30, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.12)" }} />
          <Animated.View style={[{ position: "absolute", top: 54, right: 22, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.green }, lightStyle]} />
          <View style={{ position: "absolute", top: 56, left: 22, width: 46, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.22)" }} />
          <View style={{ position: "absolute", bottom: 10, left: 16, right: 16, height: 10, borderRadius: 5, backgroundColor: "rgba(0,0,0,0.55)" }} />
        </View>

        {/* The well under the slot: clips the receipt so it appears to come out of the printer. */}
        <View style={{ width: paperW, height: paperH, overflow: "hidden", marginTop: -15, zIndex: 1 }}>
          <Animated.View style={[{ width: paperW, height: paperH }, paperStyle]}>
            <View className="flex-1 bg-surface px-5 pt-6">
              <View className="items-center">
                <Icon name="checkmark-circle" size={28} color={colors.green} />
                <Text className="text-[11px] font-bold tracking-[2px] text-textMuted mt-1">SPARKR · RECEIPT</Text>
              </View>
              <Text className="text-base font-extrabold text-center mt-3" numberOfLines={2}>
                {event?.title ?? "Event tickets"}
              </Text>
              {event ? (
                <Text className="text-xs text-textMuted text-center mt-0.5" numberOfLines={1}>
                  {whenLabel(event)}
                </Text>
              ) : null}
              <Dashes />
              {rows.map(([k, v, green]) => (
                <View key={k} className="flex-row justify-between py-1">
                  <Text className="text-[13px] text-textMuted">{k}</Text>
                  <Text className={cn("text-[13px] font-semibold", green && "text-green")}>{v}</Text>
                </View>
              ))}
              <View className="flex-row justify-between pt-1">
                <Text className="text-sm font-bold">Paid</Text>
                <Text className="text-sm font-extrabold">{money(ticket.paid, true)}</Text>
              </View>
              <Dashes />
              <View className="flex-row justify-between">
                <Text className="text-[11px] text-textMuted">{ticket.bought}</Text>
                <Text className="text-[11px] text-textMuted">{ticket.id.toUpperCase()}</Text>
              </View>
              {/* A barcode-ish strip at the foot of the slip. */}
              <View className="flex-row justify-center mt-3" style={{ height: 26, gap: 2 }}>
                {Array.from({ length: 34 }, (_, i) => (
                  <View key={i} style={{ width: i % 3 === 0 ? 3 : 1.5, backgroundColor: colors.text, opacity: i % 5 === 0 ? 0.5 : 1 }} />
                ))}
              </View>
            </View>
            {/* Torn edge: small squares turned 45° in the page colour bite the bottom. */}
            <View className="flex-row bg-surface" style={{ height: 8, overflow: "hidden" }}>
              {Array.from({ length: TEETH }, (_, i) => (
                <View key={i} style={{ width: paperW / TEETH, alignItems: "center" }}>
                  <View style={{ width: 10, height: 10, marginTop: 3, transform: [{ rotate: "45deg" }], backgroundColor: colors.paper }} />
                </View>
              ))}
            </View>
          </Animated.View>
        </View>

        <View style={{ width: W, height: 56, marginTop: 20 }}>
          {done ? (
            <Animated.View entering={FadeIn.duration(250).reduceMotion(ReduceMotion.System)}>
              <Button size="lg" onPress={onDone}>
                <Text>View my tickets</Text>
              </Button>
            </Animated.View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function Dashes() {
  return (
    <View className="flex-row justify-between my-3" style={{ overflow: "hidden" }}>
      {Array.from({ length: 28 }, (_, i) => (
        <View key={i} style={{ width: 4, height: 1.5, backgroundColor: colors.border }} />
      ))}
    </View>
  );
}
