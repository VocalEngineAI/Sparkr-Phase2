import React from "react";
import { Switch, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import type { Deal, DealKind } from "@sparkr/shared";
import { colors, radii, shadows } from "@sparkr/ui";
import { Button, compact, Metric, mix, money, Text, toneColors, type Tone } from "@sparkr/ui/components/kit";
import { TextClassContext } from "@sparkr/ui/components/ui/text";
import { cn } from "@sparkr/ui/lib/utils";
import { dealPhase, formatCountdown, useNow } from "../../../lib/dealTime";
import { KIND, remainingRedemptions } from "./common";

// One deal, in the language of the Member Promotions cards: a coloured slip on top (kind,
// status, the big headline and what the customer gets), a perforation, then a white body with
// the title, the on/off switch, when it runs, the live countdown, and its numbers. Tapping the
// card opens its menu (edit, stats, sponsor). Colour follows the kind, all from the theme.

const NOTCH = 18;

const SLIP: Record<DealKind, { gradient: [string, string]; short: string }> = {
  happy_hour: { gradient: [colors.primary, colors.deepBlue], short: "HAPPY HOUR" },
  flash: { gradient: [colors.coral, mix(colors.coral, colors.ink, 0.3)], short: "FLASH DEAL" },
  secret_menu: { gradient: [colors.slate, colors.ink], short: "SECRET MENU" },
  limited_time: { gradient: [colors.peach, colors.coral], short: "LIMITED TIME" },
};

export function DealTicket({ deal: d, onPress, onToggle }: { deal: Deal; onPress?: () => void; onToggle?: (on: boolean) => void }) {
  const now = useNow(1000);
  const phase = dealPhase(d, now);
  const kind = KIND[d.kind];
  const slip = SLIP[d.kind];
  const ended = phase.status === "ended";
  const paused = !ended && !d.active;
  const dim = ended || paused;
  const chip: { label: string; tone: Tone } = ended
    ? { label: "ENDED", tone: "neutral" }
    : paused
      ? { label: "OFF", tone: "neutral" }
      : phase.status === "scheduled"
        ? { label: "SCHEDULED", tone: "accent" }
        : { label: "LIVE", tone: "success" };
  const whenTone = toneColors(phase.redeemableNow ? "success" : "primary");
  const whenText = phase.until !== undefined ? `${phase.label} ${formatCountdown(phase.until - now)}` : phase.label;
  const left = remainingRedemptions(d);

  const card = (
    <View style={{ borderRadius: radii.card, overflow: "hidden", backgroundColor: colors.surface, alignSelf: "stretch" }}>
      {/* Slip */}
      <TextClassContext.Provider value="text-white group-active:text-white">
        <LinearGradient
          colors={dim ? [colors.textMuted, colors.textMuted] : slip.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18, opacity: dim ? 0.55 : 1 }}
        >
          <View pointerEvents="none" style={{ position: "absolute", right: -40, top: -50, width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(255,255,255,0.14)" }} />
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-6" style={{ backgroundColor: "rgba(255,255,255,0.22)" }}>
              <Ionicons name={kind.icon} size={12} color={colors.white} />
              <Text className="text-[10px] font-bold tracking-[1.5px]">{slip.short}</Text>
            </View>
            <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-6 bg-white">
              {chip.tone === "success" ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.green }} /> : null}
              <Text className="text-[10px] font-bold tracking-[1px]" style={{ color: toneColors(chip.tone).fg }}>
                {chip.label}
              </Text>
            </View>
          </View>
          <Text className="text-[34px] leading-[40px] font-extrabold mt-3" numberOfLines={1} adjustsFontSizeToFit>
            {d.highlight ?? d.title}
          </Text>
          <Text className="text-[13px] font-semibold text-white/90" numberOfLines={1}>
            {d.offer ?? d.description ?? kind.label}
            {d.minSpend ? ` · min. spend ${money(d.minSpend)}` : ""}
          </Text>
        </LinearGradient>
      </TextClassContext.Provider>

      {/* Perforation with a notch punched in each edge */}
      <View className="h-0 justify-center">
        <View className="flex-row mx-5 overflow-hidden">
          {Array.from({ length: 40 }).map((_, i) => (
            <View key={i} style={{ width: 6, height: 1.5, marginRight: 5, backgroundColor: colors.border }} />
          ))}
        </View>
        <View style={{ position: "absolute", left: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: colors.background }} />
        <View style={{ position: "absolute", right: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: colors.background }} />
      </View>

      {/* Body */}
      <View className="px-[18px] pt-4 pb-4">
        <View className="flex-row items-start">
          <View className="flex-1 pr-2">
            <Text className="text-base font-bold" numberOfLines={2}>
              {d.title}
            </Text>
            <View className="flex-row items-center gap-1.5 mt-1">
              <Ionicons name="calendar-outline" size={13} color={colors.textMuted} />
              <Text className="text-xs text-textMuted flex-1" numberOfLines={1}>
                {d.schedule}
              </Text>
            </View>
          </View>
          {onToggle && !ended ? (
            <Switch
              value={d.active}
              onValueChange={onToggle}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.border}
              accessibilityLabel={`${d.title} switched ${d.active ? "on" : "off"}`}
              style={{ marginTop: -4 }}
            />
          ) : null}
        </View>

        <View className="flex-row items-center justify-between mt-3">
          <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-7" style={{ backgroundColor: dim ? colors.muted : whenTone.bg }}>
            <Ionicons name={phase.redeemableNow ? "flash" : "time-outline"} size={13} color={dim ? colors.textMuted : whenTone.fg} />
            <Text className="text-xs font-bold" style={[{ color: dim ? colors.textMuted : whenTone.fg }, { fontVariant: ["tabular-nums"] }]}>
              {paused ? "Switched off" : whenText}
            </Text>
          </View>
          {d.sponsoredDaysLeft && !dim ? (
            <View className="flex-row items-center gap-1">
              <Ionicons name="rocket-outline" size={13} color={colors.textMuted} />
              <Text className="text-[11px] text-textMuted">Top spot · {d.sponsoredDaysLeft}d left</Text>
            </View>
          ) : left !== undefined && !dim ? (
            <Text className="text-[11px] text-textMuted">{left} left</Text>
          ) : null}
        </View>

        <View className={cn("flex-row items-center mt-3 pt-3 border-t border-border")}>
          <Metric value={String(d.redemptions)} label="used" />
          <Metric value={money(d.revenue)} label="in sales" />
          <Metric value={compact(d.views)} label="views" />
        </View>
      </View>
    </View>
  );

  return (
    <View style={[shadows.card, { borderRadius: radii.card }]}>
      {onPress ? (
        <Button
          variant="ghost"
          className="h-auto p-0 flex-col items-stretch justify-start gap-0 bg-transparent hover:bg-transparent active:bg-transparent active:opacity-95"
          // The card's own shape is clipped on the inner view; the button's pill rounding
          // would otherwise cut it into an oval.
          style={{ borderRadius: radii.card }}
          // A short delay so a scroll that starts on the card never shows it as pressed.
          unstable_pressDelay={120}
          onPress={onPress}
          accessibilityLabel={`${d.title}, ${kind.label}, ${chip.label.toLowerCase()}`}
        >
          {card}
        </Button>
      ) : (
        <TextClassContext.Provider value="text-text">{card}</TextClassContext.Provider>
      )}
    </View>
  );
}
