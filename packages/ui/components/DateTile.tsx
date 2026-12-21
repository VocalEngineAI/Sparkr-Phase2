import React from "react";
import { View } from "react-native";
import { colors, shadows } from "../theme";
import { Text } from "./ui/text";
import { cn } from "../lib/utils";

// The calendar tile in a poster's corner: month over day. White on a photo, `tint` (brand
// tint) on a white card. Both apps draw events with it, so a ticket looks the same to the
// business selling it and the customer buying it. Dates are "YYYY-MM-DD" strings.

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "2026-12-12" → { month: "DEC", day: "12", weekday: "Sat" }. */
export function dateParts(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return { month: MONTHS[dt.getMonth()], day: String(dt.getDate()), weekday: WEEKDAYS[dt.getDay()] };
}

export function DateTile({
  date,
  size = 44,
  tint,
  muted,
}: {
  date: string;
  size?: number;
  tint?: boolean;
  /** A past or cancelled event: the day in grey. */
  muted?: boolean;
}) {
  const { month, day } = dateParts(date);
  return (
    <View
      className={cn("items-center justify-center rounded-xl", tint ? "bg-primaryTint" : "bg-surface")}
      style={[{ minWidth: size, height: size, paddingHorizontal: 6 }, tint ? null : shadows.card]}
    >
      <Text className={cn("text-[10px] font-bold tracking-[1px]", tint ? "text-primaryDeep" : "text-textMuted")} style={{ lineHeight: 12 }}>
        {month}
      </Text>
      <Text className={cn("text-base font-extrabold", tint && "text-primaryDeep")} style={{ lineHeight: 20, color: muted ? colors.textMuted : undefined }}>
        {day}
      </Text>
    </View>
  );
}
