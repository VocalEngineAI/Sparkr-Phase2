import React from "react";
import { Switch, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { MemberPromotion } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, Metric, mix, money, Text, toneColors } from "@sparkr/ui/components/kit";
import { ABS, Photo } from "@sparkr/ui/components/Photo";
import { TextClassContext } from "@sparkr/ui/components/ui/text";
import { describeSchedule, KIND, offerHeadline, offerLine, promoStatus, STATUS_CHIP, whenLabel } from "./common";
import { Icon } from "@sparkr/ui/components/icons";

// One member offer, drawn like the customer app's promotion tile (`PromoGrid`): the offer's
// photo fading into its kind-coloured slip where the words sit (with no photo the slip is the
// plain colour), the kind and status over it and the big headline at its foot; then a white
// body with the title, the on/off switch, when it runs, when members can use it next, and its
// usage numbers. Tapping the card opens its menu (edit / delete). `preview` drops the
// controls (the editor's live preview, which follows the form as it is filled in).

const RADIUS = 20;
const SLIP_H = 150;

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
  // The photo fades into the slip's end colour, deepened where the headline sits.
  const [from, end] = dim ? [colors.textMuted, colors.textMuted] : kind.gradient;
  const deep = mix(end, colors.ink, 0.35);

  const card = (
    <View style={{ borderRadius: RADIUS, overflow: "hidden", backgroundColor: colors.surface, alignSelf: "stretch" }}>
      {/* Slip */}
      <TextClassContext.Provider value="text-white group-active:text-white">
        <View style={{ minHeight: SLIP_H, opacity: dim ? 0.55 : 1 }}>
          <LinearGradient colors={[from, end]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={ABS} />
          {p.image ? (
            <>
              <Photo uri={p.image} fill />
              <LinearGradient colors={[`${end}00`, `${end}B3`, deep]} locations={[0.15, 0.55, 1]} style={ABS} />
            </>
          ) : (
            <View pointerEvents="none" style={{ position: "absolute", right: -40, top: -50, width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(255,255,255,0.14)" }} />
          )}
          <View style={{ flex: 1, justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16 }}>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-6" style={{ backgroundColor: "rgba(22,48,74,0.35)" }}>
                <Icon name={kind.icon} size={12} color={colors.white} />
                <Text className="text-[10px] font-bold tracking-[1.5px]">{kind.short}</Text>
              </View>
              <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-6 bg-white">
                {status === "live" ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.green }} /> : null}
                <Text className="text-[10px] font-bold tracking-[1px]" style={{ color: toneColors(chip.tone).fg }}>
                  {chip.label}
                </Text>
              </View>
            </View>
            <View className="mt-3">
              <Text className="text-[30px] leading-[36px] font-extrabold" numberOfLines={1} adjustsFontSizeToFit>
                {offerHeadline(p.offer)}
              </Text>
              <Text className="text-[13px] font-semibold text-white/90" numberOfLines={1}>
                {offerLine(p.offer)}
                {p.minSpend ? ` · min. spend ${money(p.minSpend)}` : ""}
              </Text>
            </View>
          </View>
        </View>
      </TextClassContext.Provider>

      {/* Body */}
      <View className="px-4 pt-3.5 pb-4">
        <View className="flex-row items-start">
          <View className="flex-1 pr-2">
            <Text className="text-base font-bold" numberOfLines={2}>
              {p.title || "Untitled offer"}
            </Text>
            <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
              {describeSchedule(p) || "Set when it runs"}
            </Text>
          </View>
          {!preview && onToggle && status !== "ended" ? (
            <Switch
              value={p.active}
              onValueChange={onToggle}
              trackColor={{ false: colors.line, true: colors.primary }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.line}
              accessibilityLabel={`${p.title} switched ${p.active ? "on" : "off"}`}
              style={{ marginTop: -4 }}
            />
          ) : null}
        </View>

        <View className="flex-row items-center justify-between mt-3">
          <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-7" style={{ backgroundColor: dim ? colors.muted : whenTone.bg }}>
            <Icon name={when.now ? "flash" : "time-outline"} size={13} color={dim ? colors.textMuted : whenTone.fg} />
            <Text className="text-xs font-bold" style={{ color: dim ? colors.textMuted : whenTone.fg }}>
              {status === "paused" ? "Switched off" : when.text}
            </Text>
          </View>
          {p.notify && !dim ? <Text className="text-[11px] text-textMuted">Members notified</Text> : null}
        </View>

        {!preview ? (
          <View className="flex-row items-center mt-3 pt-3 border-t border-border">
            <Metric value={String(p.redemptions)} label="used" />
            <Metric value={money(p.revenue)} label="in sales" />
          </View>
        ) : null}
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
          accessibilityLabel={`${p.title}, ${kind.label}, ${chip.label.toLowerCase()}`}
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
