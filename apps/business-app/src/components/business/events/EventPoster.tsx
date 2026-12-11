import React, { useState } from "react";
import { Image, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import type { BusinessEvent } from "@sparkr/shared";
import { colors, radii, shadows } from "@sparkr/ui";
import { Button, ProgressBar, Text, toneColors, type Tone } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { countdown, dateParts, eventPhase, fmtTime, isClosed, salesState, soldPct, timeRange } from "./common";

// Events as posters, after the reference's "Explore events" screen: the photo is the card.
// `PosterCard` is the big carousel card (cover photo, a white date tile in the corner, the
// status and title over a dark scrim at the bottom); `EventTile` is the list card (photo on
// top, title, when and how it's selling below); `HeroPoster` is the full-width photo at the top
// of the event page; `NextUpCard` is the next event floating over the band as a white card.
// An event without a photo (or whose photo fails to load) gets a panel of the brand gradient
// instead, so a card never shows a broken image.

export const coverOf = (e: BusinessEvent) => e.photos?.[0];
/** "Tang Sushie · Grand St" → "Grand St": the branch on its own where the business is implied. */
export const venueShort = (venue: string) => venue.replace("Tang Sushie · ", "");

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

/** The date tile in a poster's corner: month over day. White over a photo; `tint` (teal) on a white card. */
export function DateTile({ e, size = 44, tint }: { e: BusinessEvent; size?: number; tint?: boolean }) {
  const { month, day } = dateParts(e);
  const past = isClosed(e);
  return (
    <View
      className={cn("items-center justify-center rounded-xl", tint ? "bg-primaryTint" : "bg-surface")}
      style={[{ minWidth: size, height: size, paddingHorizontal: 6 }, tint ? null : shadows.card]}
    >
      <Text className={cn("text-[10px] font-bold tracking-[1px]", tint ? "text-primaryDeep" : "text-textMuted")} style={{ lineHeight: 12 }}>
        {month}
      </Text>
      <Text className={cn("text-base font-extrabold", past && "text-textMuted", tint && "text-primaryDeep")} style={{ lineHeight: 20 }}>
        {day}
      </Text>
    </View>
  );
}

/** The photo (or the brand-gradient stand-in) filling whatever sits around it. */
function Cover({ uri, dim }: { uri?: string; dim?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (uri && !failed) {
    return <Image source={{ uri }} onError={() => setFailed(true)} resizeMode="cover" style={[abs, dim ? { opacity: 0.85 } : null]} />;
  }
  return (
    <LinearGradient colors={[colors.cyan, colors.primary, colors.deepBlue]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={abs}>
      <View style={{ position: "absolute", right: -40, top: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.16)" }} />
      <View style={{ position: "absolute", left: 24, bottom: -70, width: 140, height: 140, borderRadius: 70, borderWidth: 22, borderColor: "rgba(255,255,255,0.12)" }} />
    </LinearGradient>
  );
}

const abs = { position: "absolute" as const, left: 0, right: 0, top: 0, bottom: 0 };
const scrim = ["rgba(22,48,74,0)", "rgba(22,48,74,0.55)", "rgba(22,48,74,0.92)"] as [string, string, string];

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
    <View style={[shadows.card, { width, height, borderRadius: 20 }]}>
      <Button
        variant="ghost"
        className="h-auto p-0 items-stretch bg-transparent active:bg-transparent active:opacity-90"
        style={{ width, height, borderRadius: 20, overflow: "hidden" }}
        onPress={onPress}
        accessibilityLabel={`${e.title}, ${e.when}, ${status.label}`}
      >
        <View style={{ width, height }}>
          <Cover uri={coverOf(e)} dim={isClosed(e)} />
          <LinearGradient colors={scrim} style={[abs, { top: height * 0.3 }]} />
          <View style={{ position: "absolute", top: 12, right: 12 }}>
            <DateTile e={e} />
          </View>
          <View style={{ position: "absolute", left: 14, right: 14, bottom: 14 }}>
            <Text className="text-base font-extrabold text-white" numberOfLines={2} style={{ lineHeight: 21 }}>
              {e.title}
            </Text>
            <Text className="text-xs text-white mt-0.5" style={{ opacity: 0.8 }} numberOfLines={1}>
              {sub}
            </Text>
          </View>
        </View>
      </Button>
    </View>
  );
}

/** List card: the photo on top (date tile, status pill), the details below it. */
export function EventTile({ e, onPress }: { e: BusinessEvent; onPress: () => void }) {
  const status = statusOf(e);
  const c = toneColors(status.tone);
  const phase = eventPhase(e);
  const cancelled = phase === "cancelled";
  const past = phase === "past" || cancelled;
  const draft = phase === "draft";
  const left = Math.max(0, e.ticketsTotal - e.ticketsSold);
  const pct = past ? (e.ticketsSold ? (e.checkedIn / e.ticketsSold) * 100 : 0) : soldPct(e);
  return (
    <View style={[shadows.card, { borderRadius: 16 }]}>
      <Button
        variant="ghost"
        className="h-auto p-0 flex-col items-stretch justify-start gap-0 bg-surface active:bg-surface active:opacity-90"
        // Squarer than the kit card and no border rim, so the photo meets the edge cleanly.
        style={{ borderRadius: 16, overflow: "hidden" }}
        onPress={onPress}
        accessibilityLabel={`${e.title}, ${e.when}, ${status.label}`}
      >
      <View style={{ height: 150, alignSelf: "stretch" }}>
        <Cover uri={coverOf(e)} dim={past} />
        <View style={{ position: "absolute", top: 12, right: 12 }}>
          <DateTile e={e} />
        </View>
        <View className="rounded-full px-2.5 h-6 items-center justify-center" style={{ position: "absolute", top: 12, left: 12, backgroundColor: c.bg }}>
          <Text className="text-[11px] font-bold" style={{ color: c.fg }}>
            {status.label}
          </Text>
        </View>
      </View>
      <View className="px-4 pt-3 pb-4">
        <Text className="text-base font-bold" numberOfLines={2}>
          {e.title}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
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
      </Button>
    </View>
  );
}

/** The full-width photo at the top of the event page, date tile in the corner. */
export function HeroPoster({ e, height = 240 }: { e: BusinessEvent; height?: number }) {
  const status = statusOf(e);
  const c = toneColors(status.tone);
  return (
    <View style={[shadows.card, { borderRadius: radii.card }]}>
      <View style={{ height, borderRadius: radii.card, overflow: "hidden" }}>
        <Cover uri={coverOf(e)} dim={isClosed(e)} />
        <View style={{ position: "absolute", top: 14, right: 14 }}>
          <DateTile e={e} size={50} />
        </View>
        <View className="rounded-full px-3 h-7 items-center justify-center" style={{ position: "absolute", top: 14, left: 14, backgroundColor: c.bg }}>
          <Text className="text-xs font-bold" style={{ color: c.fg }}>
            {status.label}
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * The next event, floating over the band as a white card: the countdown, how it's selling,
 * and the door scanner one tap away.
 */
export function NextUpCard({ e, onScan }: { e: BusinessEvent; onScan: () => void }) {
  const soldOut = salesState(e) === "sold_out";
  const left = e.ticketsTotal - e.ticketsSold;
  return (
    <View className="rounded-card bg-surface p-4" style={shadows.card}>
      <View className="flex-row items-center justify-between">
        <Text className="text-[11px] font-bold tracking-[1.5px] text-primaryDeep">NEXT UP · {countdown(e).toUpperCase()}</Text>
        <DateTile e={e} size={42} tint />
      </View>
      <Text className="text-xl font-extrabold mt-2" numberOfLines={2}>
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
        <Ionicons name="qr-code-outline" size={17} color={colors.onPrimary} />
        <Text>Scan tickets</Text>
      </Button>
    </View>
  );
}

