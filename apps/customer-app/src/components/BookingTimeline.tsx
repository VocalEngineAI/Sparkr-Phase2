import React, { useEffect, useState } from "react";
import { Image, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import type { Booking } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, Card, Text } from "@sparkr/ui/components/kit";
import { useCustomer } from "../context/CustomerContext";
import { clock, dateParts, parseDay } from "../lib/format";

// Bookings as a vertical timeline on one softly shadowed panel (Activity's "Coming up"): the date
// down the left with a thin line joining one date to the next, then the business, the time,
// the status and a round photo. One panel for the lot, not a card per row, by request.

const DATE_W = 44;
const ROW_GAP = 28;
const LINE_W = 2;
const PHOTO = 72;
const DOT = 8;

type Status = { label: string; color: string; live?: boolean };

function statusOf(b: Booking): Status {
  if (b.status === "cancelled") return { label: "Cancelled", color: colors.textMuted };
  if (b.status === "completed") return { label: "Done", color: colors.textMuted };
  return b.pending ? { label: "Pending", color: colors.warning, live: true } : { label: "Confirmed", color: colors.success };
}

/** The ring that spreads from a pending booking's dot. Not mounted when Reduce Motion is on. */
function PulseRing({ color }: { color: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(t);
  }, [t]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - t.value), transform: [{ scale: 1 + 1.8 * t.value }] }));
  return <Animated.View style={[{ position: "absolute", width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 1.5, borderColor: color }, ring]} />;
}

export function BookingTimelineRow({
  b,
  onOpen,
  showDate = true,
  line = false,
}: {
  b: Booking;
  onOpen: () => void;
  /** False on a day's second and later bookings: the date is written once. */
  showDate?: boolean;
  /** Runs the line on to the next row; only while a later date follows. */
  line?: boolean;
}) {
  const { placeOf } = useCustomer();
  const reduceMotion = useReducedMotion();
  const place = placeOf(b.placeId);
  const photo = place.cover || place.photos[0];
  const [failed, setFailed] = useState(false);
  const { weekday, day, month } = dateParts(b.date);
  const date = parseDay(b.date);
  const guests = `${b.party} ${b.party === 1 ? "guest" : "guests"}`;
  const status = statusOf(b);
  const spoken = `${date.toLocaleDateString("en-US", { weekday: "long" })} ${day} ${date.toLocaleDateString("en-US", { month: "long" })}`;
  const small = "text-[11px] leading-[14px] font-bold tracking-[0.88px] text-textMuted";

  return (
    <Button
      variant="ghost"
      className="h-auto w-full p-0 gap-4 rounded-none items-stretch justify-start active:bg-transparent hover:bg-transparent active:opacity-70"
      onPress={onOpen}
      accessibilityLabel={`${place.name}, ${spoken}, ${clock(b.time)}, ${guests}, ${status.label}`}
    >
      <View style={{ width: DATE_W }}>
        {/* Behind the date, whose panel-coloured background covers it, and on through the gap below. */}
        {line ? <View style={{ position: "absolute", top: 0, bottom: -ROW_GAP, left: (DATE_W - LINE_W) / 2, width: LINE_W, backgroundColor: colors.primaryTint }} /> : null}
        {showDate ? (
          // Capped scaling, so a two-digit day still fits the column at large text sizes.
          <View className="items-center bg-surface pt-1 pb-2" style={{ gap: 1 }}>
            <Text className={small} maxFontSizeMultiplier={1.2}>
              {weekday.toUpperCase()}
            </Text>
            <Text className="text-[26px] leading-[30px] font-extrabold text-primaryDeep" maxFontSizeMultiplier={1.2}>
              {day}
            </Text>
            <Text className={small} maxFontSizeMultiplier={1.2}>
              {month}
            </Text>
          </View>
        ) : null}
      </View>

      <View className="flex-1 justify-center" style={{ gap: 3 }}>
        <Text className="text-[17px] leading-[22px] font-bold text-text" numberOfLines={1}>
          {place.name}
        </Text>
        <Text className="text-[14px] leading-[20px] font-normal text-textMuted" numberOfLines={1}>
          {clock(b.time)}
        </Text>
        <View className="flex-row items-center gap-2">
          <View style={{ width: DOT, height: DOT }}>
            {status.live && !reduceMotion ? <PulseRing color={status.color} /> : null}
            <View style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: status.color }} />
          </View>
          <Text className="text-[13px] leading-[18px] font-semibold text-text">{status.label}</Text>
        </View>
      </View>

      {/* The space stays when there's no photo (or it won't load), so every row lines up. */}
      <View className="self-center" style={{ width: PHOTO, height: PHOTO }}>
        {photo && !failed ? <Image source={{ uri: photo }} onError={() => setFailed(true)} resizeMode="cover" style={{ width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2 }} /> : null}
      </View>
    </Button>
  );
}

/** The rows, already in date order: each date once, the line running until the last date. */
export function BookingTimeline({ bookings, onOpen }: { bookings: Booking[]; onOpen: (b: Booking) => void }) {
  const lastDate = bookings[bookings.length - 1]?.date;
  return (
    <Card className="p-4" style={{ gap: ROW_GAP }}>
      {bookings.map((b, i) => (
        <BookingTimelineRow key={b.id} b={b} showDate={b.date !== bookings[i - 1]?.date} line={b.date !== lastDate} onOpen={() => onOpen(b)} />
      ))}
    </Card>
  );
}
