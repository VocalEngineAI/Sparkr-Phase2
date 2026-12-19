import React, { useEffect, useState } from "react";
import { ActivityIndicator, Modal, ScrollView, useWindowDimensions, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, FadeIn, ReduceMotion, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import type { OwnedTicket, PlaceEvent } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, Dots, Icon, money, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { whenLabel } from "./EventCards";
import { downloadReceiptPdf } from "../lib/receipt";

// Shown once, right after a ticket purchase: a full screen over the new ticket where a printer
// feeds the receipt out of its slot, then Download saves it as a PDF and View ticket closes it
// onto the ticket page.
// Drawn from Views (no artwork), sized to the window so the printer and the whole receipt fit
// on any phone. The receipt sits in a clipped well under the slot and slides down out of it.

const PRINT_MS = 2400;
const TEETH = 14;

/** Download-as-PDF state for a receipt. The result shows inline under the button (toasts sit under the printer's Modal). */
export function useReceiptDownload(ticket: OwnedTicket, event?: PlaceEvent, host?: string) {
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const download = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await downloadReceiptPdf(ticket, event, host);
      if (res.kind === "saved") setStatus({ ok: true, text: `Saved as "${res.name}"` });
    } catch (err) {
      console.warn("Receipt download failed", err);
      setStatus({ ok: false, text: "Couldn't save the receipt. Try again." });
    } finally {
      setSaving(false);
    }
  };
  return { saving, status, download };
}

function SaveStatus({ status }: { status: { ok: boolean; text: string } | null }) {
  if (!status) return null;
  return <Text className={cn("text-xs text-center mt-2", status.ok ? "text-green" : "text-coral")}>{status.text}</Text>;
}

/** The outlined Download button, with its spinner and inline error line. */
export function DownloadReceiptButton({ ticket, event, host, className }: { ticket: OwnedTicket; event?: PlaceEvent; host?: string; className?: string }) {
  const { saving, status, download } = useReceiptDownload(ticket, event, host);
  return (
    <View className={className}>
      <Button size="lg" variant="outline" onPress={() => void download()} disabled={saving}>
        {saving ? <ActivityIndicator color={colors.primaryDeep} /> : <Icon name="download-outline" size={18} color={colors.primaryDeep} />}
        <Text>{saving ? "Saving…" : "Download receipt"}</Text>
      </Button>
      <SaveStatus status={status} />
    </View>
  );
}

export function ReceiptPrinter({ visible, onDone, ticket, event, host }: { visible: boolean; onDone: () => void; ticket: OwnedTicket; event?: PlaceEvent; host?: string }) {
  const { saving, status, download } = useReceiptDownload(ticket, event, host);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const W = Math.min(320, width - 48);
  const paperW = W - 48;
  // Printer (≈96) + receipt (with its QR) + heading and buttons (≈190) must fit the window.
  const paperH = Math.max(370, Math.min(410, height - 290));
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

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={onDone}>
      <View className="flex-1 items-center justify-center bg-paper px-6">
        {/* Back, top-left, as on any stack screen: closes the printer onto the ticket. */}
        <View style={{ position: "absolute", top: insets.top + 4, left: 8 }}>
          <Button variant="ghost" size="icon" className="w-11 h-11 rounded-full active:bg-muted" onPress={onDone} accessibilityLabel="Back">
            <Icon name="chevron-back" size={26} color={colors.text} />
          </Button>
        </View>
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
            <ReceiptSlip ticket={ticket} event={event} width={paperW} fill qrSize={104} />
          </Animated.View>
        </View>

        <View style={{ width: W, height: 80, marginTop: 20 }}>
          {done ? (
            <Animated.View entering={FadeIn.duration(250).reduceMotion(ReduceMotion.System)}>
              <View className="flex-row gap-3">
                <Button size="lg" variant="outline" className="flex-1" onPress={() => void download()} disabled={saving}>
                  {saving ? <ActivityIndicator color={colors.primaryDeep} /> : <Icon name="download-outline" size={18} color={colors.primaryDeep} />}
                  <Text>{saving ? "Saving…" : "Download"}</Text>
                </Button>
                <Button size="lg" className="flex-1" onPress={onDone}>
                  <Icon name="eye-outline" size={18} color={colors.white} />
                  <Text>View ticket</Text>
                </Button>
              </View>
              <SaveStatus status={status} />
            </Animated.View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

/** The printed slip: tick, event, the money lines, date and order number, the tickets' QRs (the
 *  ones staff scan at the door; one page per ticket, swipe between them, dots underneath when
 *  there are several) and a torn bottom edge. `fill` stretches it to a fixed height (inside the
 *  printer); otherwise it takes its natural height (the ticket page). */
export function ReceiptSlip({
  ticket,
  event,
  width,
  fill,
  used,
  qrSize = 160,
}: {
  ticket: OwnedTicket;
  event?: PlaceEvent;
  width: number;
  fill?: boolean;
  used?: boolean;
  qrSize?: number;
}) {
  const [page, setPage] = useState(0);
  const innerW = width - 40;
  const codes = ticket.codes;
  const many = codes.length > 1;
  const subtotal = ticket.paid + (ticket.discount ?? 0);
  const rows: [string, string, boolean?][] = [
    [`${ticket.qty} × ${money(subtotal / ticket.qty, true)}`, money(subtotal, true)],
    ...(ticket.discount ? [[`Code ${ticket.promoCode}`, `−${money(ticket.discount, true)}`, true] as [string, string, boolean]] : []),
  ];
  return (
    <View style={{ width, flex: fill ? 1 : undefined }}>
      <View className={cn("bg-surface px-5 pt-6", fill ? "flex-1" : "pb-5 border border-b-0 border-border rounded-t-xl")}>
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
        <Dashes />
        {/* The QR staff scan at the door, one page per ticket. */}
        <ScrollView
          horizontal
          pagingEnabled
          scrollEnabled={codes.length > 1}
          overScrollMode="never"
          alwaysBounceHorizontal={false}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(ev) => setPage(Math.round(ev.nativeEvent.contentOffset.x / innerW))}
          style={{ width: innerW }}
        >
          {codes.map((code, i) => (
            <View key={code} className="items-center" style={{ width: innerW }}>
              {many ? <Text className="text-[11px] font-semibold text-textMuted mb-2">{`TICKET ${i + 1} OF ${ticket.codes.length}`}</Text> : null}
              <View style={{ opacity: used ? 0.25 : 1 }}>
                <QRCode value={code} size={qrSize} color={colors.text} backgroundColor={colors.surface} />
              </View>
              <Text className={cn("text-sm font-extrabold tracking-[2px] mt-2", used && "text-textMuted")}>{code}</Text>
              {!fill ? <Text className="text-xs text-textMuted mt-0.5">{used ? "Used" : "Show this at the door"}</Text> : null}
            </View>
          ))}
        </ScrollView>
        {many ? (
          <View className="items-center mt-3">
            <Dots count={codes.length} index={page} />
          </View>
        ) : null}
      </View>
      {/* Torn edge: small squares turned 45° in the page colour bite the bottom. */}
      <View className="flex-row bg-surface" style={{ height: 8, overflow: "hidden" }}>
        {Array.from({ length: TEETH }, (_, i) => (
          <View key={i} style={{ width: width / TEETH, alignItems: "center" }}>
            <View style={{ width: 10, height: 10, marginTop: 3, transform: [{ rotate: "45deg" }], backgroundColor: colors.paper }} />
          </View>
        ))}
      </View>
    </View>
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
