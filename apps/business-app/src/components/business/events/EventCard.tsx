import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import type { BusinessEvent } from "@sparkr/shared";
import { colors, radii, shadows } from "@sparkr/ui";
import { Button, money, ProgressBar, Text, toneColors, type Tone } from "../kit";
import { TextClassContext } from "../../ui/text";
import { countdown, dateParts, eventPhase, moneyOf, salesState, soldPct, timeRange } from "./common";

// One event in the list: a calendar tile on the left (brand gradient while it's on sale, grey
// for drafts and past events), then the title, time and venue, a status chip and the
// countdown, how many tickets have sold, and what the business takes home. A past event
// shows how many people came instead. The whole card opens the event.

export function eventChip(e: BusinessEvent): { label: string; tone: Tone; icon?: React.ComponentProps<typeof Ionicons>["name"] } {
  const phase = eventPhase(e);
  if (phase === "draft") return { label: "Draft", tone: "neutral", icon: "create-outline" };
  if (phase === "past") return { label: "Ended", tone: "neutral" };
  if (phase === "live") return { label: "Happening now", tone: "success", icon: "radio-button-on" };
  const sales = salesState(e);
  if (sales === "sold_out") return { label: "Sold out", tone: "success", icon: "checkmark-circle" };
  return { label: "On sale", tone: "primary", icon: "ticket-outline" };
}

export function DateTile({ e, size = 72 }: { e: BusinessEvent; size?: number }) {
  const { month, day, weekday } = dateParts(e);
  const phase = eventPhase(e);
  const grey = phase === "draft" || phase === "past";
  return (
    <LinearGradient
      colors={grey ? [colors.muted, colors.muted] : [colors.primary, colors.deepBlue]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ width: size, alignSelf: "stretch", alignItems: "center", justifyContent: "center", paddingVertical: 12 }}
    >
      <Text className="text-[11px] font-bold tracking-[1.5px]" style={{ color: grey ? colors.textMuted : colors.white }}>
        {month}
      </Text>
      <Text className="text-[28px] leading-[32px] font-extrabold" style={{ color: grey ? colors.text : colors.white }}>
        {day}
      </Text>
      <Text className="text-[11px] font-semibold" style={{ color: grey ? colors.textMuted : "rgba(255,255,255,0.85)" }}>
        {weekday}
      </Text>
    </LinearGradient>
  );
}

export function StatusChip({ e }: { e: BusinessEvent }) {
  const chip = eventChip(e);
  const c = toneColors(chip.tone);
  return (
    <View className="flex-row items-center gap-1 rounded-full px-2 h-6 self-start" style={{ backgroundColor: c.bg }}>
      {chip.icon ? <Ionicons name={chip.icon} size={12} color={c.fg} /> : null}
      <Text className="text-[11px] font-bold" style={{ color: c.fg }}>
        {chip.label}
      </Text>
    </View>
  );
}

export function EventCard({ e, commission = 0, onPress }: { e: BusinessEvent; commission?: number; onPress: () => void }) {
  const phase = eventPhase(e);
  const past = phase === "past";
  const { net } = moneyOf(e, commission);
  const left = Math.max(0, e.ticketsTotal - e.ticketsSold);

  return (
    <View style={[shadows.card, { borderRadius: radii.card }]}>
      <Button
        variant="ghost"
        className="h-auto p-0 flex-col items-stretch justify-start gap-0 bg-transparent hover:bg-transparent active:bg-transparent active:opacity-95"
        // Clipped on the inner view: the button's pill rounding would cut the card into an oval.
        style={{ borderRadius: radii.card }}
        unstable_pressDelay={120}
        onPress={onPress}
        accessibilityLabel={`${e.title}, ${e.when}, ${eventChip(e).label}`}
      >
        <TextClassContext.Provider value="text-text">
          <View style={{ borderRadius: radii.card, overflow: "hidden", backgroundColor: colors.surface, flexDirection: "row", alignSelf: "stretch" }}>
            <DateTile e={e} />
            <View className="flex-1 px-4 pt-3.5 pb-4">
              <View className="flex-row items-center justify-between gap-2">
                <StatusChip e={e} />
                <Text className="text-[11px] font-semibold text-textMuted" numberOfLines={1}>
                  {countdown(e)}
                </Text>
              </View>
              <Text className="text-base font-bold mt-2" numberOfLines={2}>
                {e.title}
              </Text>
              <View className="flex-row items-center gap-1.5 mt-1">
                <Ionicons name="time-outline" size={13} color={colors.textMuted} />
                <Text className="text-xs text-textMuted" numberOfLines={1}>
                  {timeRange(e)}
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5 mt-0.5">
                <Ionicons name="location-outline" size={13} color={colors.textMuted} />
                <Text className="text-xs text-textMuted flex-1" numberOfLines={1}>
                  {e.venue}
                </Text>
              </View>

              <ProgressBar
                pct={past ? (e.ticketsSold ? (e.checkedIn / e.ticketsSold) * 100 : 0) : soldPct(e)}
                tone={past ? "neutral" : salesState(e) === "sold_out" ? "success" : "primary"}
                className="mt-3"
              />
              <View className="flex-row items-baseline justify-between mt-1.5">
                <Text className="text-xs text-textMuted">
                  {past ? (
                    <>
                      <Text className="text-xs font-bold text-text">{e.checkedIn}</Text> of {e.ticketsSold} came
                    </>
                  ) : phase === "draft" ? (
                    <>
                      {e.ticketsTotal} tickets · {money(e.ticketPrice)} each
                    </>
                  ) : (
                    <>
                      <Text className="text-xs font-bold text-text">{e.ticketsSold}</Text> of {e.ticketsTotal} sold
                      {left > 0 ? ` · ${left} left` : ""}
                    </>
                  )}
                </Text>
                {phase === "draft" ? (
                  <Text className="text-xs text-textMuted">Not on sale yet</Text>
                ) : (
                  <Text className="text-xs text-textMuted">
                    <Text className="text-[13px] font-bold text-text">{money(net)}</Text> yours
                  </Text>
                )}
              </View>
            </View>
          </View>
        </TextClassContext.Provider>
      </Button>
    </View>
  );
}
