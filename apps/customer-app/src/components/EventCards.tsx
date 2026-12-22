import React from "react";
import { View } from "react-native";
import type { PlaceEvent } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, Icon, OptionCard, Text, money } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { Photo, ScrimPhoto } from "./Photo";
import { clock, dateParts, daysUntil, relDay } from "../lib/format";
import { EVENT_KIND } from "../lib/places";
import { useCustomer } from "../context/CustomerContext";

// Events as customers browse them (docs/07): `EventPoster` for carousels (cover, date tile,
// title over a scrim), `EventRow` for lists, `DateTile` the month-over-day badge they share.
// `EventPoster` also carries a "X left" flame badge once an event is genuinely close to selling
// out, wherever it's shown (not just the Events hub's "Almost sold out" row).

export function whenLabel(e: PlaceEvent) {
  return `${relDay(e.date)} · ${timeLabel(e)}`;
}

/** "7:00 PM – 10:00 PM": the hours alone, for where the date already shows (the date tile). */
export function timeLabel(e: PlaceEvent) {
  return `${clock(e.startTime)}${e.endTime ? ` – ${clock(e.endTime)}` : ""}`;
}

/** Under a date tile: the hours, with "Today" / "Tomorrow" in front when that's the case (the tile can't say so). */
function tileWhen(e: PlaceEvent) {
  const n = daysUntil(e.date);
  return n === 0 || n === 1 ? `${relDay(e.date)} · ${timeLabel(e)}` : timeLabel(e);
}

export function DateTile({ date, size = 44, tint }: { date: string; size?: number; tint?: boolean }) {
  const { month, day } = dateParts(date);
  return (
    <View className={cn("items-center justify-center rounded-xl", tint ? "bg-primaryTint" : "bg-surface")} style={[{ minWidth: size, height: size, paddingHorizontal: 6 }, tint ? null : shadows.card]}>
      <Text className={cn("text-[10px] font-bold tracking-[1px]", tint ? "text-primaryDeep" : "text-textMuted")} style={{ lineHeight: 12 }}>
        {month}
      </Text>
      <Text className={cn("text-base font-extrabold", tint && "text-primaryDeep")} style={{ lineHeight: 20 }}>
        {day}
      </Text>
    </View>
  );
}

/** Carousel card: the photo, its date tile, and over the scrim the event's name with the
 * business behind it underneath, nothing more. */
export function EventPoster({ e, onPress, width = 250, height = 150 }: { e: PlaceEvent; onPress: () => void; width?: number; height?: number }) {
  const { placeOf } = useCustomer();
  // Genuinely close to selling out, not just "popular": fewer than 20 tickets left.
  const low = e.ticketsLeft > 0 && e.ticketsLeft < 20;
  return (
    <View style={[shadows.card, { width, height, borderRadius: 20 }]}>
      <Button variant="ghost" className="h-auto p-0 items-stretch bg-transparent active:bg-transparent active:opacity-90" style={{ width, height, borderRadius: 20, overflow: "hidden" }} onPress={onPress} accessibilityLabel={`${e.title}, ${placeOf(e.placeId).name}${low ? `, only ${e.ticketsLeft} tickets left` : ""}`}>
        <ScrimPhoto uri={e.cover} style={{ width, height }} from={0.3}>
          <View style={{ position: "absolute", top: 12, right: 12 }}>
            <DateTile date={e.date} />
          </View>
          {low ? (
            <View className="flex-row items-center gap-1 bg-coral rounded-full pl-2 pr-2.5 py-1" style={{ position: "absolute", top: 12, left: 12 }}>
              <Icon name="flame" size={13} color={colors.white} />
              <Text className="text-[11px] font-extrabold text-white">{e.ticketsLeft} left</Text>
            </View>
          ) : null}
          <View style={{ position: "absolute", left: 14, right: 14, bottom: 14 }}>
            <Text className="text-base font-extrabold text-white" numberOfLines={2} style={{ lineHeight: 21 }}>
              {e.title}
            </Text>
            <Text className="text-xs text-white/80 mt-0.5" numberOfLines={1}>
              {placeOf(e.placeId).name}
            </Text>
          </View>
        </ScrimPhoto>
      </Button>
    </View>
  );
}

/** List card: the photo with only its date tile on it (no Tonight / "5 left" badge), then the details. */
export function EventRow({ e, onPress, last }: { e: PlaceEvent; onPress: () => void; last?: boolean }) {
  const { placeOf } = useCustomer();
  return (
    <OptionCard column pad="p-0" className={cn("overflow-hidden", !last && "mb-3")} onPress={onPress} accessibilityLabel={`${e.title}, ${whenLabel(e)}`}>
      <View style={{ height: 140 }}>
        <Photo uri={e.cover} fill icon={EVENT_KIND[e.kind].icon} />
        <View style={{ position: "absolute", top: 12, right: 12 }}>
          <DateTile date={e.date} />
        </View>
      </View>
      <View className="p-4">
        <Text className="font-bold text-base" numberOfLines={1}>
          {e.title}
        </Text>
        {/* The hours only: the date is on the tile above. */}
        <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
          {tileWhen(e)}
        </Text>
        <View className="flex-row items-center justify-between mt-2">
          <Text className="text-[13px] text-textMuted flex-1" numberOfLines={1}>
            {placeOf(e.placeId).name}
          </Text>
          <Text className="font-bold text-primaryDeep">{money(e.price)}</Text>
        </View>
      </View>
    </OptionCard>
  );
}

