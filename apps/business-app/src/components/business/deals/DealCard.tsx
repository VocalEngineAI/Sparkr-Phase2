import React from "react";
import { colors } from "@sparkr/ui";
import { Switch, View, type LayoutChangeEvent } from "react-native";
import type { Deal, DealStatus } from "@sparkr/shared";
import { Button, ProgressBar, Text } from "@sparkr/ui/components/kit";
import { ABS, ScrimPhoto } from "@sparkr/ui/components/Photo";
import { TextClassContext } from "@sparkr/ui/components/ui/text";
import { Expand, Reveal } from "@sparkr/ui/components/motion";
import { dealPhase, useNow } from "../../../lib/dealTime";
import { Countdown } from "./Countdown";
import { Sparkline } from "./charts";
import { CARD_SHADOW, D, fmtMetric, KIND, remainingRedemptions, ruleLines, STATUS } from "./common";
import { Icon, type IconName } from "@sparkr/ui/components/icons";

const PHOTO_H = 150;

/**
 * The deal reviewed before it goes out (the editor's last step), drawn the way the customer
 * meets it: its photo across the top (the brand gradient until one is picked) with the status
 * and countdown chips and the big headline over the scrim; then the title, schedule and the
 * metric row with the switch; Quick Stats expands the card. `readOnly` drops the controls.
 */
export function DealCard({
  deal: d,
  status,
  expanded,
  onToggleExpand,
  onToggleActive,
  onAnalytics,
  onEdit,
  onSponsor,
  readOnly,
  flash,
  onLayout,
}: {
  deal: Deal;
  status: DealStatus;
  expanded: boolean;
  onToggleExpand?: () => void;
  onToggleActive?: (v: boolean) => void;
  onAnalytics?: () => void;
  onEdit?: () => void;
  onSponsor?: () => void;
  readOnly?: boolean;
  flash?: boolean;
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  const now = useNow(1000);
  const phase = dealPhase(d, now);
  const meta = STATUS[status];
  const ended = status === "ended";
  const paused = !ended && !d.active;
  const remaining = remainingRedemptions(d);
  const rules = ruleLines(d);
  const views14 = d.history.slice(-14).map((h) => h.views);

  // Countdown chip colour: coral while running out, blue when counting down to a start.
  const countdownTone = phase.redeemableNow ? { fg: D.red, bg: D.redTint } : ended ? { fg: D.muted, bg: D.chip } : { fg: D.blue, bg: D.blueTint };
  const chip = paused ? { chip: "PAUSED", fg: D.muted, bg: D.chip } : meta;

  return (
    <Reveal onLayout={onLayout}>
      <View
        className="rounded-card overflow-hidden"
        style={[
          { backgroundColor: D.card, opacity: ended ? 0.9 : 1, borderWidth: 2, borderColor: flash ? D.green : expanded ? D.blue : "transparent" },
          CARD_SHADOW,
        ]}
      >
        <Button
          variant="ghost"
          className="h-auto flex-col items-stretch justify-start gap-0 rounded-none p-0 active:bg-transparent"
          onPress={onToggleExpand}
          disabled={!onToggleExpand}
          accessibilityState={{ expanded }}
          accessibilityLabel={`${d.title}, ${KIND[d.kind].label}, ${meta.label}${onToggleExpand ? `, ${expanded ? "collapse" : "expand"}` : ""}`}
        >
          {/* Photo, chips and the headline on its scrim */}
          <TextClassContext.Provider value="text-white group-active:text-white">
            <ScrimPhoto uri={d.image} style={{ height: PHOTO_H }} from={0.2}>
              <View style={[ABS, { padding: 14, justifyContent: "space-between" }]}>
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center rounded-full px-3 h-7 gap-1.5" style={{ backgroundColor: chip.bg }}>
                    {status === "live" && !paused ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: D.greenBright }} /> : null}
                    <Text className="text-xs font-bold" style={{ color: chip.fg }}>
                      {chip.chip}
                    </Text>
                  </View>
                  <View className="flex-row items-center rounded-full px-3 h-7 gap-1.5" style={{ backgroundColor: countdownTone.bg }}>
                    <Icon name="time-outline" size={14} color={countdownTone.fg} />
                    <Countdown deal={d} className="text-xs font-bold" style={{ color: countdownTone.fg }} />
                  </View>
                </View>
                <View>
                  <Text className="text-[30px] leading-[36px] font-extrabold" numberOfLines={1} adjustsFontSizeToFit>
                    {d.highlight ?? d.title}
                  </Text>
                  {d.offer ? (
                    <Text className="text-[13px] font-semibold text-white/90" numberOfLines={1}>
                      {d.offer}
                    </Text>
                  ) : null}
                </View>
              </View>
            </ScrimPhoto>
          </TextClassContext.Provider>

          {/* Body */}
          <View className="px-4 pt-3.5 pb-3">
            <View className="flex-row items-start">
              <Text className="text-base font-bold flex-1" numberOfLines={expanded ? undefined : 2}>
                {d.title}
              </Text>
              {!readOnly && !ended && onToggleActive ? (
                <Switch
                  value={d.active}
                  onValueChange={onToggleActive}
                  trackColor={{ false: D.line, true: colors.primary }}
                  thumbColor={colors.white}
                  ios_backgroundColor={D.line}
                  accessibilityLabel={`${d.title} switched ${d.active ? "on" : "off"}`}
                  style={{ marginLeft: 6, marginTop: -4 }}
                />
              ) : null}
            </View>
            <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
              {d.schedule}
            </Text>
            <View className="flex-row items-center mt-2.5">
              <View className="flex-row items-center gap-3 flex-1 flex-wrap">
                <Stat icon="eye-outline" value={fmtMetric("views", d.views)} />
                <Stat icon="bookmark-outline" value={fmtMetric("saves", d.saves)} />
                <Stat icon="ticket-outline" value={fmtMetric("redemptions", d.redemptions)} />
                <Stat icon="cash-outline" value={fmtMetric("revenue", d.revenue)} />
              </View>
              {onToggleExpand ? <Icon name={expanded ? "chevron-up" : "chevron-down"} size={20} color={D.ink} /> : null}
            </View>
          </View>
        </Button>

        {/* Expanded details ("Quick Stats") */}
        {expanded ? (
          <Expand style={{ paddingHorizontal: 16, paddingBottom: 14, gap: 14 }}>
            <View style={{ height: 1, backgroundColor: D.line }} />
            {d.description ? <Text className="text-sm text-textMuted leading-5">{d.description}</Text> : null}

            <View>
              <Text className="text-xs font-semibold text-textMuted mb-1">RULES</Text>
              {rules.length ? (
                rules.map((r) => (
                  <Text key={r} className="text-sm leading-[22px]">
                    • {r}
                  </Text>
                ))
              ) : (
                <Text className="text-sm text-textMuted">No restrictions</Text>
              )}
            </View>

            {remaining !== undefined && d.redemptionLimit ? (
              <View>
                <View className="flex-row justify-between mb-1.5">
                  <Text className="text-xs font-semibold text-textMuted">REDEMPTIONS</Text>
                  <Text className="text-xs text-textMuted" style={{ fontVariant: ["tabular-nums"] }}>
                    {remaining} of {d.redemptionLimit} left
                  </Text>
                </View>
                <ProgressBar pct={(d.redemptions / d.redemptionLimit) * 100} />
              </View>
            ) : null}

            <View className="flex-row items-center justify-between rounded-2xl px-4 py-3 bg-muted">
              <View>
                <Text className="text-base font-extrabold" style={{ fontVariant: ["tabular-nums"] }}>
                  {fmtMetric("views", views14.reduce((a, b) => a + b, 0))} views
                </Text>
                <Text className="text-xs text-textMuted">{d.views > 0 ? `${Math.round((d.redemptions / d.views) * 1000) / 10}% of views redeemed` : "No views yet"}</Text>
              </View>
              <Sparkline data={views14} width={96} height={34} color={D.blue} />
            </View>

            {!readOnly ? (
              <View className="flex-row gap-2">
                <Button variant="secondary" size="sm" onPress={onAnalytics}>
                  <Icon name="stats-chart-outline" size={15} color={D.blue} />
                  <Text>Full analytics</Text>
                </Button>
                {!ended ? (
                  <Button variant="secondary" size="sm" onPress={onSponsor}>
                    <Icon name="rocket-outline" size={15} color={D.blue} />
                    <Text>Sponsor</Text>
                  </Button>
                ) : null}
              </View>
            ) : null}
          </Expand>
        ) : null}

        {/* Footer bar */}
        {!readOnly ? (
          <View className="flex-row items-center justify-between px-3 py-2.5 overflow-hidden bg-muted">
            <Button variant="ghost" size="sm" className="h-9 px-2 gap-1.5 active:bg-transparent" onPress={onToggleExpand} accessibilityLabel={expanded ? "Hide quick stats" : "Show quick stats"}>
              <Icon name="bar-chart-outline" size={16} color={D.blue} />
              <Text className="text-sm font-semibold text-primaryDeep">Quick Stats</Text>
              <Icon name={expanded ? "chevron-up" : "chevron-down"} size={14} color={D.blue} />
            </Button>
            {!ended ? (
              <Button size="sm" className="h-10 px-4" onPress={onEdit}>
                <Icon name="pencil-outline" size={15} color={colors.onPrimary} />
                <Text>Edit</Text>
              </Button>
            ) : null}
          </View>
        ) : null}
      </View>
    </Reveal>
  );
}

function Stat({ icon, value }: { icon: IconName; value: string }) {
  return (
    <View className="flex-row items-center gap-1">
      <Icon name={icon} size={14} color={D.ink} />
      <Text className="text-[13px]" style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
    </View>
  );
}
