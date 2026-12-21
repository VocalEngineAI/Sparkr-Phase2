import React from "react";
import { View } from "react-native";
import type { Booking } from "@sparkr/shared";
import { shadows } from "@sparkr/ui";
import { Button, Text, toneColors } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { Photo } from "./Photo";
import { useCustomer } from "../context/CustomerContext";
import { clock, dateParts, parseDay } from "../lib/format";
import { CATEGORY } from "../lib/places";

// A reservation as a slip: a big date block on the left (weekday, day, month on the brand
// tint), then what matters at a glance — the business with its round logo, the time and party
// size, and its state (Pending / Confirmed / Special, or Done / Cancelled, greyed).
// Used in the Bookings list (Activity draws its next few as a `BookingTimeline`). A tap opens the booking.

const RADIUS = 20;
const DATE_W = 76;

export function BookingCard({ b, onOpen, width, className }: { b: Booking; onOpen: () => void; width?: number; className?: string }) {
  const { placeOf } = useCustomer();
  const place = placeOf(b.placeId);
  const live = b.status === "upcoming";
  const { month, day } = dateParts(b.date);
  const weekday = parseDay(b.date).toLocaleDateString("en-US", { weekday: "short" });
  const status = !live ? (b.status === "completed" ? "Done" : "Cancelled") : b.pending ? "Pending" : b.special ? "Special" : "Confirmed";
  const tone = !live ? "neutral" : b.pending ? "warning" : b.special ? "accent" : "success";
  return (
    <Button
      variant="ghost"
      className={cn("h-auto p-0 flex-row items-stretch bg-surface active:bg-surface active:opacity-90", className)}
      style={[shadows.card, { width, alignSelf: width ? undefined : "stretch", borderRadius: RADIUS, overflow: "hidden" }]}
      onPress={onOpen}
      accessibilityLabel={`${place.name}, ${weekday} ${day} ${month}, ${clock(b.time)}, ${b.party} ${b.party === 1 ? "guest" : "guests"}, ${status}`}
      accessibilityHint="Opens the booking"
    >
      {/* The date, big, on the brand tint (grey once the booking is over). */}
      <View className={cn("items-center justify-center py-4", live ? "bg-primaryTint" : "bg-muted")} style={{ width: DATE_W }}>
        <Text className={cn("text-[10px] font-bold tracking-[1.5px]", live ? "text-primaryDeep" : "text-textMuted")}>{weekday.toUpperCase()}</Text>
        <Text className={cn("text-[30px] font-extrabold", live ? "text-primaryDeep" : "text-textMuted")} style={{ lineHeight: 36 }}>
          {day}
        </Text>
        <Text className={cn("text-[10px] font-bold tracking-[1.5px]", live ? "text-primaryDeep" : "text-textMuted")}>{month}</Text>
      </View>

      <View className="flex-1 px-4 py-3.5 justify-between">
        <View className="flex-row items-center">
          <View className="flex-1 mr-3">
            <Text className={cn("text-[15px] font-bold leading-[20px]", !live && "text-textMuted")} numberOfLines={1}>
              {place.name}
            </Text>
            <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
              {clock(b.time)} · {b.party} {b.party === 1 ? "guest" : "guests"}
            </Text>
          </View>
          <Photo uri={place.logo} icon={CATEGORY[place.category].icon} style={{ width: 36, height: 36, borderRadius: 18 }} />
        </View>
        <View className="flex-row items-center mt-3">
          <Text className="text-xs font-bold" style={{ color: toneColors(tone).fg }}>
            {status}
          </Text>
        </View>
      </View>
    </Button>
  );
}
