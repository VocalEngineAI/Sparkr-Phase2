import React from "react";
import { View } from "react-native";
import type { PlaceEvent } from "@sparkr/shared";
import { shadows } from "@sparkr/ui";
import { Badge, Button, OptionCard, Text, money, type Tone } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { Photo, ScrimPhoto } from "./Photo";
import { clock, dateParts, daysUntil, relDay } from "../lib/format";
import { EVENT_KIND } from "../lib/places";
import { useCustomer } from "../context/CustomerContext";

// Events as customers browse them (docs/07): `EventPoster` for carousels (cover, date tile,
// title over a scrim), `EventRow` for lists, `DateTile` the month-over-day badge they share.

export function whenLabel(e: PlaceEvent) {
  return `${relDay(e.date)} · ${clock(e.startTime)}${e.endTime ? ` – ${clock(e.endTime)}` : ""}`;
}

/** Selling status for a badge, or null when there's nothing to flag. */
export function eventStatus(e: PlaceEvent): { label: string; tone: Tone } | null {
  if (daysUntil(e.date) < 0) return { label: "Ended", tone: "neutral" };
  if (e.ticketsLeft === 0) return { label: "Sold out", tone: "neutral" };
  if (daysUntil(e.date) === 0) return { label: "Tonight", tone: "warning" };
  if (e.ticketsLeft <= Math.max(6, e.ticketsTotal * 0.2)) return { label: `${e.ticketsLeft} left`, tone: "warning" };
  return null;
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

export function EventPoster({ e, onPress, width = 250, height = 190 }: { e: PlaceEvent; onPress: () => void; width?: number; height?: number }) {
  const status = eventStatus(e);
  return (
    <View style={[shadows.card, { width, height, borderRadius: 20 }]}>
      <Button variant="ghost" className="h-auto p-0 items-stretch bg-transparent active:bg-transparent active:opacity-90" style={{ width, height, borderRadius: 20, overflow: "hidden" }} onPress={onPress} accessibilityLabel={`${e.title}, ${whenLabel(e)}`}>
        <ScrimPhoto uri={e.cover} style={{ width, height }} from={0.3}>
          <View style={{ position: "absolute", top: 12, right: 12 }}>
            <DateTile date={e.date} />
          </View>
          {status ? (
            <View style={{ position: "absolute", top: 12, left: 12 }}>
              <Badge label={status.label} tone={status.tone} />
            </View>
          ) : null}
          <View style={{ position: "absolute", left: 14, right: 14, bottom: 14 }}>
            <Text className="text-base font-extrabold text-white" numberOfLines={2} style={{ lineHeight: 21 }}>
              {e.title}
            </Text>
            <Text className="text-xs text-white/80 mt-0.5" numberOfLines={1}>
              {e.venue} · {money(e.price)}
            </Text>
          </View>
        </ScrimPhoto>
      </Button>
    </View>
  );
}

export function EventRow({ e, onPress, last }: { e: PlaceEvent; onPress: () => void; last?: boolean }) {
  const { placeOf } = useCustomer();
  const status = eventStatus(e);
  return (
    <OptionCard column pad="p-0" className={cn("overflow-hidden", !last && "mb-3")} onPress={onPress} accessibilityLabel={`${e.title}, ${whenLabel(e)}`}>
      <View style={{ height: 140 }}>
        <Photo uri={e.cover} fill icon={EVENT_KIND[e.kind].icon} />
        <View style={{ position: "absolute", top: 12, right: 12 }}>
          <DateTile date={e.date} />
        </View>
        {status ? (
          <View style={{ position: "absolute", top: 12, left: 12 }}>
            <Badge label={status.label} tone={status.tone} />
          </View>
        ) : null}
      </View>
      <View className="p-4">
        <Text className="font-bold text-base" numberOfLines={1}>
          {e.title}
        </Text>
        <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
          {whenLabel(e)}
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
