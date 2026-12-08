import React from "react";
import { Switch, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import type { MemberPromotion } from "@sparkr/shared";
import { colors, radii, shadows } from "@sparkr/ui";
import { Button, money, Text, toneColors } from "../kit";
import { TextClassContext } from "../../ui/text";
import { cn } from "../../../lib/utils";
import { describeSchedule, KIND, offerHeadline, offerLine, promoStatus, STATUS_CHIP, whenLabel } from "./common";

// One member offer, in the language of the Vouchers tickets and the Happy Hours deal cards:
// a coloured slip on top (kind, status, the big headline and what members get), a perforation,
// then a white body with the title, the on/off switch, when it runs, when members can use it
// next, and its last-30-days numbers. Tapping the card opens the editor. `preview` drops the
// controls (the editor's live preview).

const NOTCH = 18;

export function PromoCard({
  promo: p,
  onPress,
  onToggle,
  preview,
}: {
  promo: MemberPromotion;
  onPress?: () => void;
  onToggle?: (on: boolean) => void;
  preview?: boolean;
}) {
  const kind = KIND[p.kind];
  const status = promoStatus(p);
  const chip = STATUS_CHIP[status];
  const when = whenLabel(p);
  const dim = status === "paused" || status === "ended";
  const whenTone = toneColors(when.now ? "success" : "primary");

  const card = (
        <View style={{ borderRadius: radii.card, overflow: "hidden", backgroundColor: colors.surface, alignSelf: "stretch" }}>
        {/* Slip */}
        <TextClassContext.Provider value="text-white group-active:text-white">
          <LinearGradient
            colors={dim ? [colors.textMuted, colors.textMuted] : kind.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18, opacity: dim ? 0.55 : 1 }}
          >
            <View pointerEvents="none" style={{ position: "absolute", right: -40, top: -50, width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(255,255,255,0.14)" }} />
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-6" style={{ backgroundColor: "rgba(255,255,255,0.22)" }}>
                <Ionicons name={kind.icon} size={12} color={colors.white} />
                <Text className="text-[10px] font-bold tracking-[1.5px]">{kind.short}</Text>
              </View>
              <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-6 bg-white">
                {status === "live" ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.green }} /> : null}
                <Text className="text-[10px] font-bold tracking-[1px]" style={{ color: toneColors(chip.tone).fg }}>
                  {chip.label}
                </Text>
              </View>
            </View>
            <Text className="text-[34px] leading-[40px] font-extrabold mt-3" numberOfLines={1} adjustsFontSizeToFit>
              {offerHeadline(p.offer)}
            </Text>
            <Text className="text-[13px] font-semibold text-white/90" numberOfLines={1}>
              {offerLine(p.offer)}
              {p.minSpend ? ` · min. spend ${money(p.minSpend)}` : ""}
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
                {p.title || "Untitled offer"}
              </Text>
              <View className="flex-row items-center gap-1.5 mt-1">
                <Ionicons name="calendar-outline" size={13} color={colors.textMuted} />
                <Text className="text-xs text-textMuted flex-1" numberOfLines={1}>
                  {describeSchedule(p) || "Set when it runs"}
                </Text>
              </View>
            </View>
            {!preview && onToggle && status !== "ended" ? (
              <Switch
                value={p.active}
                onValueChange={onToggle}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
                ios_backgroundColor={colors.border}
                accessibilityLabel={`${p.title} switched ${p.active ? "on" : "off"}`}
                style={{ marginTop: -4 }}
              />
            ) : null}
          </View>

          <View className="flex-row items-center justify-between mt-3">
            <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-7" style={{ backgroundColor: dim ? colors.muted : whenTone.bg }}>
              <Ionicons name={when.now ? "flash" : "time-outline"} size={13} color={dim ? colors.textMuted : whenTone.fg} />
              <Text className="text-xs font-bold" style={{ color: dim ? colors.textMuted : whenTone.fg }}>
                {status === "paused" ? "Switched off" : when.text}
              </Text>
            </View>
            {p.notify && !dim ? (
              <View className="flex-row items-center gap-1">
                <Ionicons name="notifications-outline" size={13} color={colors.textMuted} />
                <Text className="text-[11px] text-textMuted">Members notified</Text>
              </View>
            ) : null}
          </View>

          {!preview ? (
            <View className={cn("flex-row items-center mt-3 pt-3 border-t border-border")}>
              <Metric value={String(p.redemptions)} label="used" />
              <Metric value={money(p.revenue)} label="in sales" />
              <Text className="text-[11px] text-textMuted ml-auto">Last 30 days</Text>
            </View>
          ) : null}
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
          accessibilityLabel={`${p.title}, ${kind.label}, ${chip.label.toLowerCase()}, edit`}
        >
          {card}
        </Button>
      ) : (
        // Not tappable (the editor's live preview): a plain view, since a disabled button
        // would draw it at half opacity.
        <TextClassContext.Provider value="text-text">{card}</TextClassContext.Provider>
      )}
    </View>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-row items-baseline mr-4">
      <Text className="text-[15px] font-bold">{value}</Text>
      <Text className="text-xs text-textMuted ml-1">{label}</Text>
    </View>
  );
}
