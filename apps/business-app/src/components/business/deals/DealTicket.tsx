import React from "react";
import { Switch, View } from "react-native";
import type { Deal } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, compact, Metric, money, Text, toneColors, type Tone } from "@sparkr/ui/components/kit";
import { ABS, ScrimPhoto } from "@sparkr/ui/components/Photo";
import { TextClassContext } from "@sparkr/ui/components/ui/text";
import { dealPhase, formatCountdown, useNow } from "../../../lib/dealTime";
import { KIND, remainingRedemptions } from "./common";
import { Icon } from "@sparkr/ui/components/icons";

// One deal the way the customer app draws it (its `DealPoster`): the deal's photo across the
// top, the kind and status over it, the big headline and what the customer gets sitting on the
// scrim; then a white body with the title, the on/off switch, when it runs, the live countdown
// and its numbers. A deal with no photo gets the brand gradient. Tapping the card opens its
// menu (edit, sponsor, delete).

const RADIUS = 20;
const PHOTO_H = 150;

export function DealTicket({ deal: d, onPress, onToggle }: { deal: Deal; onPress?: () => void; onToggle?: (on: boolean) => void }) {
  const now = useNow(1000);
  const phase = dealPhase(d, now);
  const kind = KIND[d.kind];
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
    <View style={{ borderRadius: RADIUS, overflow: "hidden", backgroundColor: colors.surface, alignSelf: "stretch" }}>
      {/* Photo with the headline on its scrim */}
      <TextClassContext.Provider value="text-white group-active:text-white">
        <ScrimPhoto uri={d.image} style={{ height: PHOTO_H }} from={0.2}>
          {/* A switched-off or ended deal fades back behind a wash of the page colour. */}
          {dim ? <View pointerEvents="none" style={[ABS, { backgroundColor: "rgba(253,252,250,0.55)" }]} /> : null}
          <View style={[ABS, { padding: 14, justifyContent: "space-between" }]}>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-6" style={{ backgroundColor: "rgba(22,48,74,0.45)" }}>
                <Icon name={kind.icon} size={12} color={colors.white} />
                <Text className="text-[10px] font-bold tracking-[1.5px]">{kind.label.toUpperCase()}</Text>
              </View>
              <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-6 bg-white">
                {chip.tone === "success" ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.green }} /> : null}
                <Text className="text-[10px] font-bold tracking-[1px]" style={{ color: toneColors(chip.tone).fg }}>
                  {chip.label}
                </Text>
              </View>
            </View>
            <View>
              <Text className="text-[30px] leading-[36px] font-extrabold" numberOfLines={1} adjustsFontSizeToFit>
                {d.highlight ?? d.title}
              </Text>
              <Text className="text-[13px] font-semibold text-white/90" numberOfLines={1}>
                {d.offer ?? d.description ?? kind.label}
                {d.minSpend ? ` · min. spend ${money(d.minSpend)}` : ""}
              </Text>
            </View>
          </View>
        </ScrimPhoto>
      </TextClassContext.Provider>

      {/* Body */}
      <View className="px-4 pt-3.5 pb-4">
        <View className="flex-row items-start">
          <View className="flex-1 pr-2">
            <Text className="text-base font-bold" numberOfLines={2}>
              {d.title}
            </Text>
            <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
              {d.schedule}
            </Text>
          </View>
          {onToggle && !ended ? (
            <Switch
              value={d.active}
              onValueChange={onToggle}
              trackColor={{ false: colors.line, true: colors.primary }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.line}
              accessibilityLabel={`${d.title} switched ${d.active ? "on" : "off"}`}
              style={{ marginTop: -4 }}
            />
          ) : null}
        </View>

        <View className="flex-row items-center justify-between mt-3">
          <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-7" style={{ backgroundColor: dim ? colors.muted : whenTone.bg }}>
            <Icon name={phase.redeemableNow ? "flash" : "time-outline"} size={13} color={dim ? colors.textMuted : whenTone.fg} />
            <Text className="text-xs font-bold" style={[{ color: dim ? colors.textMuted : whenTone.fg }, { fontVariant: ["tabular-nums"] }]}>
              {paused ? "Switched off" : whenText}
            </Text>
          </View>
          {d.sponsoredDaysLeft && !dim ? (
            <Text className="text-[11px] text-textMuted">Top spot · {d.sponsoredDaysLeft}d left</Text>
          ) : left !== undefined && !dim ? (
            <Text className="text-[11px] text-textMuted">{left} left</Text>
          ) : null}
        </View>

        <View className="flex-row items-center mt-3 pt-3 border-t border-border">
          <Metric value={String(d.redemptions)} label="used" />
          <Metric value={money(d.revenue)} label="in sales" />
          <Metric value={compact(d.views)} label="views" />
        </View>
      </View>
    </View>
  );

  return (
    <View style={[shadows.card, { borderRadius: RADIUS }]}>
      {onPress ? (
        <Button
          variant="ghost"
          className="h-auto p-0 flex-col items-stretch justify-start gap-0 bg-transparent hover:bg-transparent active:bg-transparent active:opacity-95"
          // The card's own shape is clipped on the inner view; the button's pill rounding
          // would otherwise cut it into an oval.
          style={{ borderRadius: RADIUS }}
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
