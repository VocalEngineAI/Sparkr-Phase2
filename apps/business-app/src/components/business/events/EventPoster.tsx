import React from "react";
import { View } from "react-native";
import type { BusinessEvent } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Badge, Button, Card, OptionCard, ProgressBar, Text, toneColors, type Tone } from "@sparkr/ui/components/kit";
import { Photo, ScrimPhoto } from "@sparkr/ui/components/Photo";
import { DateTile } from "@sparkr/ui/components/DateTile";
import { cn } from "@sparkr/ui/lib/utils";
import { countdown, dateParts, eventPhase, fmtTime, isClosed, salesState, soldPct, timeRange } from "./common";
import { Icon } from "@sparkr/ui/components/icons";

// Events as posters, drawn with the same shared pieces as the customer app's event cards
// (`Photo`, `ScrimPhoto`, `DateTile`), so a ticket looks the same to the business selling it
// and the customer buying it. `PosterCard` is the carousel card (cover photo, white date tile,
// title over a scrim); `EventTile` the list card (photo on top, details below); `HeroPoster`
// the full-width photo at the top of the event page with the title over its scrim;
// `NextUpCard` the next event as a white card with the door scanner one tap away. An event
// without a photo gets the brand gradient from `Photo`, never a broken image.

export const coverOf = (e: BusinessEvent) => e.photos?.[0];
/** "Tang Sushie · Grand St" → "Grand St": the branch on its own where the business is implied. */
export const venueShort = (venue: string) => venue.replace("Tang Sushie · ", "");

const RADIUS = 20;

/** One line of status for a card: what the business needs to know at a glance. */
export function statusOf(e: BusinessEvent): { label: string; tone: Tone } {
  const phase = eventPhase(e);
  if (phase === "draft") return { label: "Draft", tone: "neutral" };
  if (phase === "cancelled") return { label: "Cancelled", tone: "warning" };
  if (phase === "past") return { label: "Ended", tone: "neutral" };
  if (phase === "live") return { label: "Happening now", tone: "warning" };
  if (salesState(e) === "sold_out") return { label: "Sold out", tone: "success" };
  if (phase === "today") return { label: `Today · ${fmtTime(e.startTime)}`, tone: "primary" };
  return { label: "On sale", tone: "primary" };
}

/** "Sat, Dec 12" */
export function dateLabel(e: BusinessEvent) {
  const { month, day, weekday } = dateParts(e);
  return `${weekday}, ${month.charAt(0)}${month.slice(1).toLowerCase()} ${day}`;
}

/** The status as a small pill laid on a photo's corner. */
function StatusPill({ e, size = "sm" }: { e: BusinessEvent; size?: "sm" | "md" }) {
  const status = statusOf(e);
  const c = toneColors(status.tone);
  return (
    <View className={cn("rounded-full items-center justify-center", size === "md" ? "px-3 h-7" : "px-2.5 h-6")} style={{ backgroundColor: c.bg }}>
      <Text className={cn("font-bold", size === "md" ? "text-xs" : "text-[11px]")} style={{ color: c.fg }}>
        {status.label}
      </Text>
    </View>
  );
}

/** Big carousel card: the photo with the title and sales line over a scrim at the bottom. */
export function PosterCard({ e, width = 236, height = 180, onPress }: { e: BusinessEvent; width?: number; height?: number; onPress: () => void }) {
  const status = statusOf(e);
  const phase = eventPhase(e);
  const sub =
    phase === "draft"
      ? `${e.ticketsTotal} tickets · not on sale yet`
      : phase === "cancelled"
        ? `Cancelled · ${e.ticketsSold} tickets were sold`
        : phase === "past"
          ? `${e.checkedIn} of ${e.ticketsSold} came`
          : `${e.ticketsSold} of ${e.ticketsTotal} tickets sold`;
  return (
    <View style={[shadows.card, { width, height, borderRadius: RADIUS }]}>
      <Button
        variant="ghost"
        className="h-auto p-0 items-stretch bg-transparent active:bg-transparent active:opacity-90"
        style={{ width, height, borderRadius: RADIUS, overflow: "hidden" }}
        onPress={onPress}
        accessibilityLabel={`${e.title}, ${e.when}, ${status.label}`}
      >
        <ScrimPhoto uri={coverOf(e)} style={{ width, height }} from={0.3}>
          <View style={{ position: "absolute", top: 12, right: 12 }}>
            <DateTile date={e.date} muted={isClosed(e)} />
          </View>
          <View style={{ position: "absolute", left: 14, right: 14, bottom: 14 }}>
            <Text className="text-base font-extrabold text-white" numberOfLines={2} style={{ lineHeight: 21 }}>
              {e.title}
            </Text>
            <Text className="text-xs text-white/80 mt-0.5" numberOfLines={1}>
              {sub}
            </Text>
          </View>
        </ScrimPhoto>
      </Button>
    </View>
  );
}

/** List card, the customer app's `EventRow` shape: the photo on top (date tile, status pill), the details below it. */
export function EventTile({ e, onPress, last }: { e: BusinessEvent; onPress: () => void; last?: boolean }) {
  const status = statusOf(e);
  const phase = eventPhase(e);
  const cancelled = phase === "cancelled";
  const past = phase === "past" || cancelled;
  const draft = phase === "draft";
  const left = Math.max(0, e.ticketsTotal - e.ticketsSold);
  const pct = past ? (e.ticketsSold ? (e.checkedIn / e.ticketsSold) * 100 : 0) : soldPct(e);
  return (
    <OptionCard column pad="p-0" className={cn("overflow-hidden", !last && "mb-3")} onPress={onPress} accessibilityLabel={`${e.title}, ${e.when}, ${status.label}`}>
      <View style={{ height: 150 }}>
        <Photo uri={coverOf(e)} fill icon="ticket-outline" dim={past} />
        <View style={{ position: "absolute", top: 12, right: 12 }}>
          <DateTile date={e.date} muted={past} />
        </View>
        <View style={{ position: "absolute", top: 12, left: 12 }}>
          <StatusPill e={e} />
        </View>
      </View>
      <View className="px-4 pt-3 pb-4">
        <Text className="text-base font-bold" numberOfLines={2}>
          {e.title}
        </Text>
        <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
          {timeRange(e)} · {venueShort(e.venue)}
        </Text>
        {draft ? null : <ProgressBar pct={pct} tone={past ? "neutral" : salesState(e) === "sold_out" ? "success" : "primary"} className="mt-3" />}
        <View className="flex-row items-baseline justify-between mt-1.5">
          <Text className="text-xs text-textMuted">
            {cancelled ? (
              <>{e.ticketsSold} tickets were sold</>
            ) : past ? (
              <>
                <Text className="text-xs font-bold text-text">{e.checkedIn}</Text> of {e.ticketsSold} came
              </>
            ) : draft ? (
              <>{e.ticketsTotal} tickets</>
            ) : (
              <>
                <Text className="text-xs font-bold text-text">{e.ticketsSold}</Text> of {e.ticketsTotal} sold
              </>
            )}
          </Text>
          <Text className="text-xs text-textMuted">
            {draft ? "Not on sale yet" : cancelled ? "Called off" : past ? (e.ticketsSold ? `${Math.round((e.checkedIn / e.ticketsSold) * 100)}% showed up` : "") : left ? `${left} left` : "Sold out"}
          </Text>
        </View>
      </View>
    </OptionCard>
  );
}

/**
 * The full-width photo at the top of the event page: the title over the scrim in the
 * bottom-left corner (as the customer's event page draws it), date tile and status pill in
 * the top corners.
 */
export function HeroPoster({ e, height = 240 }: { e: BusinessEvent; height?: number }) {
  return (
    <View style={[shadows.card, { borderRadius: RADIUS }]}>
      <ScrimPhoto uri={coverOf(e)} style={{ height, borderRadius: RADIUS }} from={0.35}>
        <View style={{ position: "absolute", top: 14, right: 14 }}>
          <DateTile date={e.date} size={50} muted={isClosed(e)} />
        </View>
        <View style={{ position: "absolute", top: 14, left: 14 }}>
          <StatusPill e={e} size="md" />
        </View>
        <View style={{ position: "absolute", left: 16, right: 16, bottom: 16 }}>
          <Text className="text-2xl font-extrabold text-white" numberOfLines={2} style={{ lineHeight: 30 }}>
            {e.title}
          </Text>
          <Text className="text-[13px] font-semibold text-white/85 mt-1" numberOfLines={1}>
            {dateLabel(e)} · {timeRange(e)}
          </Text>
        </View>
      </ScrimPhoto>
    </View>
  );
}

/**
 * The next event, a white card at the top of the Events page: the countdown, how it's
 * selling, and the door scanner one tap away.
 */
export function NextUpCard({ e, onScan }: { e: BusinessEvent; onScan: () => void }) {
  const soldOut = salesState(e) === "sold_out";
  const left = e.ticketsTotal - e.ticketsSold;
  return (
    <Card>
      <View className="flex-row items-center justify-between">
        <Badge label={`Next up · ${countdown(e)}`} tone="primary" />
        <DateTile date={e.date} size={42} tint />
      </View>
      <Text className="text-xl font-extrabold mt-3" numberOfLines={2}>
        {e.title}
      </Text>
      <Text className="text-sm text-textMuted mt-0.5" numberOfLines={1}>
        {timeRange(e)} · {venueShort(e.venue)}
      </Text>
      <ProgressBar pct={soldPct(e)} tone={soldOut ? "success" : "primary"} className="mt-4" />
      <View className="flex-row items-baseline justify-between mt-1.5">
        <Text className="text-xs text-textMuted">
          <Text className="text-xs font-bold text-text">{e.ticketsSold}</Text> of {e.ticketsTotal} tickets sold
        </Text>
        <Text className="text-xs font-semibold" style={{ color: soldOut ? colors.green : colors.textMuted }}>
          {soldOut ? "Sold out" : `${left} left`}
        </Text>
      </View>
      <Button className="mt-4" onPress={onScan}>
        <Icon name="qr-code-outline" size={17} color={colors.onPrimary} />
        <Text>Scan tickets</Text>
      </Button>
    </Card>
  );
}
